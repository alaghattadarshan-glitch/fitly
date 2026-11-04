import crypto from "crypto";
import {
  PartnerApiKey,
  PartnerApiKeyEnvironment,
  PartnerApiKeyScope,
  CreatedPartnerApiKeyResult,
} from "@/types";
import { createClient } from "@/lib/supabase/server";

export interface PartnerAuthContext {
  keyId: string;
  brandAccountId: string;
  brandId: string;
  accountName: string;
  environment: PartnerApiKeyEnvironment;
  scopes: PartnerApiKeyScope[];
  rateLimitRpm: number;
}

// In-memory registry for local development / testing fallback
const IN_MEMORY_KEYS = new Map<string, { apiKey: PartnerApiKey; brandId: string; accountName: string }>();

/**
 * Computes a secure SHA-256 hash of a raw API key secret.
 */
export function hashApiKey(rawKey: string): string {
  return crypto.createHash("sha256").update(rawKey.trim()).digest("hex");
}

/**
 * Generates a new cryptographically random partner API key.
 * Format: fitly_<env>_<48 hex chars>
 * Key prefix: fitly_<env>_<first 8 chars>... (first 16 chars)
 */
export function generatePartnerApiKey(
  environment: PartnerApiKeyEnvironment = "production"
): { rawKey: string; keyPrefix: string; keyHash: string } {
  const envSegment = environment === "production" ? "live" : environment;
  const entropy = crypto.randomBytes(24).toString("hex"); // 48 chars
  const rawKey = `fitly_${envSegment}_${entropy}`;
  const keyPrefix = rawKey.substring(0, 16);
  const keyHash = hashApiKey(rawKey);

  return { rawKey, keyPrefix, keyHash };
}

/**
 * Checks if the granted scopes satisfy the required permission scope.
 */
export function hasRequiredScope(
  grantedScopes: (string | PartnerApiKeyScope)[],
  requiredScope: PartnerApiKeyScope
): boolean {
  if (!grantedScopes || grantedScopes.length === 0) return false;
  // Admin wildcard or exact match
  if (grantedScopes.includes("*" as PartnerApiKeyScope)) return true;
  return grantedScopes.includes(requiredScope);
}

/**
 * Creates and registers a new Partner API key in the database (or in-memory fallback).
 */
export async function createPartnerApiKey(params: {
  brandAccountId: string;
  brandId?: string;
  accountName?: string;
  name: string;
  environment?: PartnerApiKeyEnvironment;
  scopes?: PartnerApiKeyScope[];
  rateLimitRpm?: number;
  expiresInDays?: number | null;
  createdByUserId?: string | null;
}): Promise<CreatedPartnerApiKeyResult> {
  const env = params.environment || "production";
  const { rawKey, keyPrefix, keyHash } = generatePartnerApiKey(env);
  const scopes = params.scopes || ["recommend:read", "catalog:read", "events:write"];
  const rateLimitRpm = params.rateLimitRpm || 600;

  const now = new Date();
  const expiresAt = params.expiresInDays
    ? new Date(now.getTime() + params.expiresInDays * 24 * 60 * 60 * 1000).toISOString()
    : null;

  const id = crypto.randomUUID();

  const apiKeyRecord: PartnerApiKey = {
    id,
    brandAccountId: params.brandAccountId,
    name: params.name,
    keyPrefix,
    environment: env,
    scopes,
    isActive: true,
    rateLimitRpm,
    lastUsedAt: null,
    expiresAt,
    createdAt: now.toISOString(),
    revokedAt: null,
  };

  try {
    const supabase = await createClient();
    const { data, error } = await supabase
      .from("partner_api_keys")
      .insert({
        id,
        brand_account_id: params.brandAccountId,
        name: params.name,
        key_prefix: keyPrefix,
        key_hash: keyHash,
        environment: env,
        scopes,
        is_active: true,
        rate_limit_rpm: rateLimitRpm,
        expires_at: expiresAt,
        created_by: params.createdByUserId || null,
      })
      .select()
      .single();

    if (!error && data) {
      // Also register in local cache
      IN_MEMORY_KEYS.set(keyHash, {
        apiKey: apiKeyRecord,
        brandId: params.brandId || "mock-brand-id",
        accountName: params.accountName || "Retail Partner",
      });
      return {
        apiKey: apiKeyRecord,
        secretKey: rawKey,
      };
    }
  } catch {
    // Database connection not available; use in-memory fallback
  }

  // Fallback to in-memory store
  IN_MEMORY_KEYS.set(keyHash, {
    apiKey: apiKeyRecord,
    brandId: params.brandId || "mock-brand-id",
    accountName: params.accountName || "Retail Partner",
  });

  return {
    apiKey: apiKeyRecord,
    secretKey: rawKey,
  };
}

/**
 * Verifies a raw API key secret, checks its validity and scopes.
 */
export async function authenticatePartnerKey(
  rawKey: string,
  requiredScope?: PartnerApiKeyScope
): Promise<{ auth: PartnerAuthContext | null; error?: string }> {
  if (!rawKey || typeof rawKey !== "string" || !rawKey.startsWith("fitly_")) {
    return { auth: null, error: "Invalid API key format. Expected 'fitly_<env>_<key>'." };
  }

  const keyHash = hashApiKey(rawKey);

  // 1. Check in-memory store (e.g. for unit tests or dev mode)
  const memoryEntry = IN_MEMORY_KEYS.get(keyHash);
  if (memoryEntry) {
    const { apiKey, brandId, accountName } = memoryEntry;
    if (!apiKey.isActive || apiKey.revokedAt) {
      return { auth: null, error: "API key has been revoked or deactivated." };
    }
    if (apiKey.expiresAt && new Date(apiKey.expiresAt).getTime() < Date.now()) {
      return { auth: null, error: "API key has expired." };
    }
    if (requiredScope && !hasRequiredScope(apiKey.scopes, requiredScope)) {
      return {
        auth: null,
        error: `Insufficient permissions. Key lacks required scope '${requiredScope}'.`,
      };
    }
    apiKey.lastUsedAt = new Date().toISOString();
    return {
      auth: {
        keyId: apiKey.id,
        brandAccountId: apiKey.brandAccountId,
        brandId,
        accountName,
        environment: apiKey.environment,
        scopes: apiKey.scopes,
        rateLimitRpm: apiKey.rateLimitRpm,
      },
    };
  }

  // 2. Query Supabase via RPC or table
  try {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("verify_partner_api_key", {
      p_key_hash: keyHash,
    });

    if (error || !data || data.length === 0) {
      return { auth: null, error: "Invalid or inactive partner API key." };
    }

    const row = data[0];
    const scopes = (row.scopes || []) as PartnerApiKeyScope[];

    if (requiredScope && !hasRequiredScope(scopes, requiredScope)) {
      return {
        auth: null,
        error: `Insufficient permissions. Key lacks required scope '${requiredScope}'.`,
      };
    }

    return {
      auth: {
        keyId: row.key_id,
        brandAccountId: row.brand_account_id,
        brandId: row.brand_id,
        accountName: row.account_name,
        environment: row.environment as PartnerApiKeyEnvironment,
        scopes,
        rateLimitRpm: row.rate_limit_rpm,
      },
    };
  } catch {
    return { auth: null, error: "API authentication service temporarily unavailable." };
  }
}

/**
 * Revokes a partner API key.
 */
export async function revokePartnerApiKey(
  keyId: string,
  brandAccountId: string
): Promise<boolean> {
  for (const [, entry] of IN_MEMORY_KEYS.entries()) {
    if (entry.apiKey.id === keyId && entry.apiKey.brandAccountId === brandAccountId) {
      entry.apiKey.isActive = false;
      entry.apiKey.revokedAt = new Date().toISOString();
      return true;
    }
  }

  try {
    const supabase = await createClient();
    const { error } = await supabase
      .from("partner_api_keys")
      .update({
        is_active: false,
        revoked_at: new Date().toISOString(),
      })
      .eq("id", keyId)
      .eq("brand_account_id", brandAccountId);

    return !error;
  } catch {
    return false;
  }
}
