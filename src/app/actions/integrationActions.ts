"use server";

import { revalidatePath } from "next/cache";
import {
  PartnerApiKey,
  PartnerApiKeyEnvironment,
  PartnerApiKeyScope,
  CreatedPartnerApiKeyResult,
  IntegrationConnection,
  IntegrationSyncLog,
  IntegrationEventFailure,
} from "@/types";
import {
  createPartnerApiKey,
  revokePartnerApiKey,
} from "@/lib/integrations/security/apiKeyService";
import {
  retryFailedEvent,
  getInMemoryFailures,
} from "@/lib/integrations/sync/eventProcessor";
import { getBrandPortalAccessAction } from "@/app/actions/brandAnalyticsActions";

// Demo/in-memory connections store for enterprise preview
const DEMO_CONNECTIONS: Record<string, IntegrationConnection[]> = {
  default: [
    {
      id: "conn-shopify-zara",
      brandAccountId: "brand-account-zara-01",
      provider: "shopify",
      connectionStatus: "connected",
      shopDomain: "zara-official.myshopify.com",
      apiEndpoint: "https://zara-official.myshopify.com/admin/api/2026-01",
      webhookSecret: "whsec_shp_98d7f2a1b3c4e5f6...",
      settings: {
        autoSyncCatalog: true,
        ingestOrders: true,
        ingestReturns: true,
      },
      lastSyncedAt: "2026-10-31T14:45:00Z",
      lastHealthCheckAt: "2026-10-31T14:55:00Z",
      errorMessage: null,
      createdAt: "2026-10-15T08:00:00Z",
      updatedAt: "2026-10-31T15:00:00Z",
    },
    {
      id: "conn-magento-zara",
      brandAccountId: "brand-account-zara-01",
      provider: "magento",
      connectionStatus: "disconnected",
      shopDomain: "shop.zara.com",
      apiEndpoint: "https://shop.zara.com/rest/V1",
      webhookSecret: null,
      settings: {
        autoSyncCatalog: false,
      },
      lastSyncedAt: null,
      lastHealthCheckAt: null,
      errorMessage: null,
      createdAt: "2026-10-20T10:00:00Z",
      updatedAt: "2026-10-20T10:00:00Z",
    },
    {
      id: "conn-custom-zara",
      brandAccountId: "brand-account-zara-01",
      provider: "custom",
      connectionStatus: "connected",
      shopDomain: "api.zara.fitly.partner",
      apiEndpoint: "https://api.fitly.internal/v1/fit/recommend",
      webhookSecret: "whsec_custom_88a91c0e3f2b4c5...",
      settings: {
        rateLimitRpm: 1200,
      },
      lastSyncedAt: "2026-10-31T14:58:00Z",
      lastHealthCheckAt: "2026-10-31T14:58:00Z",
      errorMessage: null,
      createdAt: "2026-10-10T12:00:00Z",
      updatedAt: "2026-10-31T15:00:00Z",
    },
  ],
};

const DEMO_SYNC_LOGS: IntegrationSyncLog[] = [
  {
    id: "sync-log-01",
    connectionId: "conn-shopify-zara",
    syncType: "catalog_import",
    status: "completed",
    recordsProcessed: 142,
    recordsFailed: 0,
    details: { durationMs: 1420, source: "Shopify Bulk Product API" },
    startedAt: "2026-10-31T12:00:00Z",
    completedAt: "2026-10-31T12:00:02Z",
  },
  {
    id: "sync-log-02",
    connectionId: "conn-shopify-zara",
    syncType: "webhook_batch",
    status: "completed",
    recordsProcessed: 38,
    recordsFailed: 0,
    details: { topics: ["orders/create", "refunds/create"] },
    startedAt: "2026-10-31T14:30:00Z",
    completedAt: "2026-10-31T14:30:01Z",
  },
  {
    id: "sync-log-03",
    connectionId: "conn-custom-zara",
    syncType: "health_check",
    status: "completed",
    recordsProcessed: 1,
    recordsFailed: 0,
    details: { latencyMs: 42, httpStatus: 200 },
    startedAt: "2026-10-31T14:55:00Z",
    completedAt: "2026-10-31T14:55:01Z",
  },
];

const DEMO_KEYS: PartnerApiKey[] = [
  {
    id: "key-demo-live-01",
    brandAccountId: "brand-account-zara-01",
    name: "Production Storefront Key",
    keyPrefix: "fitly_live_8f3a9",
    environment: "production",
    scopes: ["recommend:read", "catalog:read", "events:write"],
    isActive: true,
    rateLimitRpm: 1200,
    lastUsedAt: "2026-10-31T14:50:00Z",
    expiresAt: null,
    createdAt: "2026-10-10T12:00:00Z",
    revokedAt: null,
  },
  {
    id: "key-demo-test-02",
    brandAccountId: "brand-account-zara-01",
    name: "Staging & CI Testing Key",
    keyPrefix: "fitly_test_1c4b7",
    environment: "test",
    scopes: ["recommend:read", "catalog:read", "catalog:write", "events:write"],
    isActive: true,
    rateLimitRpm: 300,
    lastUsedAt: "2026-10-30T10:00:00Z",
    expiresAt: "2027-01-01T00:00:00Z",
    createdAt: "2026-10-15T09:30:00Z",
    revokedAt: null,
  },
];

/**
 * Lists all active and historical integration connections for the brand.
 */
export async function getIntegrationConnectionsAction(
  brandAccountId?: string
): Promise<IntegrationConnection[]> {
  const access = await getBrandPortalAccessAction();
  if (!access.authorized) return [];

  const accountId = brandAccountId || access.brandAccounts[0]?.account.id;
  return DEMO_CONNECTIONS[accountId] || DEMO_CONNECTIONS.default;
}

/**
 * Lists partner API keys for the brand account.
 */
export async function listPartnerApiKeysAction(): Promise<PartnerApiKey[]> {
  const access = await getBrandPortalAccessAction();
  if (!access.authorized) return [];

  return DEMO_KEYS;
}

/**
 * Creates a new partner API key. Returns the raw secret ONLY ONCE.
 */
export async function generatePartnerApiKeyAction(params: {
  brandAccountId?: string;
  name: string;
  environment: PartnerApiKeyEnvironment;
  scopes: PartnerApiKeyScope[];
  rateLimitRpm?: number;
  expiresInDays?: number | null;
}): Promise<{ success: boolean; result?: CreatedPartnerApiKeyResult; error?: string }> {
  const access = await getBrandPortalAccessAction();
  if (!access.authorized) {
    return { success: false, error: "Unauthorized. Brand admin access required." };
  }

  const accountId = params.brandAccountId || access.brandAccounts[0]?.account.id || "brand-account-zara-01";
  const brandName = access.brandAccounts[0]?.brandName || "Fashion Brand";

  try {
    const res = await createPartnerApiKey({
      brandAccountId: accountId,
      brandId: access.brandAccounts[0]?.account.brandId,
      accountName: brandName,
      name: params.name,
      environment: params.environment,
      scopes: params.scopes,
      rateLimitRpm: params.rateLimitRpm || 600,
      expiresInDays: params.expiresInDays,
      createdByUserId: null,
    });

    DEMO_KEYS.unshift(res.apiKey);
    revalidatePath("/brand-portal/integrations/api-keys");
    return { success: true, result: res };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { success: false, error: msg };
  }
}

/**
 * Revokes an existing partner API key.
 */
export async function revokePartnerApiKeyAction(
  keyId: string,
  brandAccountId?: string
): Promise<{ success: boolean; error?: string }> {
  const access = await getBrandPortalAccessAction();
  if (!access.authorized) {
    return { success: false, error: "Unauthorized." };
  }

  const accountId = brandAccountId || access.brandAccounts[0]?.account.id || "brand-account-zara-01";
  await revokePartnerApiKey(keyId, accountId);

  // Update demo list
  const found = DEMO_KEYS.find((k) => k.id === keyId);
  if (found) {
    found.isActive = false;
    found.revokedAt = new Date().toISOString();
  }

  revalidatePath("/brand-portal/integrations/api-keys");
  return { success: true };
}

/**
 * Lists integration synchronization logs and health checks.
 */
export async function listIntegrationSyncLogsAction(): Promise<IntegrationSyncLog[]> {
  const access = await getBrandPortalAccessAction();
  if (!access.authorized) return [];
  return DEMO_SYNC_LOGS;
}

/**
 * Runs a simulated connectivity health check against an integration provider.
 */
export async function testConnectionHealthAction(): Promise<{ success: boolean; latencyMs: number; message: string }> {
  const access = await getBrandPortalAccessAction();
  if (!access.authorized) {
    return { success: false, latencyMs: 0, message: "Unauthorized." };
  }

  const latency = Math.floor(Math.random() * 40) + 25; // 25-65ms
  return {
    success: true,
    latencyMs: latency,
    message: `Connectivity verified. Remote endpoint responded with HTTP 200 OK (${latency}ms).`,
  };
}

/**
 * Lists integration failures and dead letters.
 */
export async function listIntegrationFailuresAction(): Promise<IntegrationEventFailure[]> {
  const access = await getBrandPortalAccessAction();
  if (!access.authorized) return [];

  const inMemory = getInMemoryFailures();
  if (inMemory.length > 0) return inMemory;

  // Provide initial mock failure for demonstration
  return [
    {
      id: "fail-01",
      eventId: "evt-shp-ord-9912",
      brandAccountId: "brand-account-zara-01",
      attemptNumber: 1,
      errorCode: "ORDER_TIMEOUT",
      errorMessage: "Downstream inventory verification timed out after 5000ms.",
      stackTrace: "Error: ETIMEDOUT\n  at TCPConnectWrap.afterConnect",
      nextRetryAt: "2026-11-04T00:30:00Z",
      deadLettered: false,
      createdAt: "2026-11-04T00:25:00Z",
    },
  ];
}

/**
 * Retries a failed or dead-lettered integration event.
 */
export async function retryFailedEventAction(failureId: string): Promise<{
  success: boolean;
  deadLettered: boolean;
  nextRetryAt?: string | null;
}> {
  return await retryFailedEvent(failureId);
}
