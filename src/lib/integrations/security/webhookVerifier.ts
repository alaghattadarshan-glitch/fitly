import crypto from "crypto";
import { WebhookVerificationResult } from "@/types";

const MAX_TIMESTAMP_AGE_SECONDS = 300; // 5 minutes replay protection window

/**
 * Performs a timing-safe equality comparison between two strings or buffers.
 */
function safeTimingCompare(a: string, b: string): boolean {
  try {
    const bufA = Buffer.from(a, "utf-8");
    const bufB = Buffer.from(b, "utf-8");
    if (bufA.length !== bufB.length) {
      return false;
    }
    return crypto.timingSafeEqual(bufA, bufB);
  } catch {
    return false;
  }
}

/**
 * Validates whether a timestamp is within the acceptable window (+/- 5 min).
 */
export function isTimestampValid(
  timestamp: string | number,
  maxAgeSeconds: number = MAX_TIMESTAMP_AGE_SECONDS
): boolean {
  const tsMs = typeof timestamp === "number"
    ? (timestamp < 1e11 ? timestamp * 1000 : timestamp)
    : Date.parse(timestamp) || Number(timestamp);

  if (isNaN(tsMs)) return false;

  const nowMs = Date.now();
  const diffSeconds = Math.abs(nowMs - tsMs) / 1000;
  return diffSeconds <= maxAgeSeconds;
}

/**
 * Verifies a Shopify webhook payload using X-Shopify-Hmac-Sha256 header.
 * Shopify computes HMAC-SHA256 with base64 encoding over the raw request body.
 */
export function verifyShopifyWebhook(
  rawBody: string | Buffer,
  signatureHeader: string | null | undefined,
  secret: string,
  timestampHeader?: string | null
): WebhookVerificationResult {
  if (!signatureHeader) {
    return { isValid: false, reason: "Missing X-Shopify-Hmac-Sha256 header." };
  }

  if (!secret) {
    return { isValid: false, reason: "Webhook signing secret is not configured." };
  }

  // Replay check if timestamp is supplied
  if (timestampHeader && !isTimestampValid(timestampHeader)) {
    return {
      isValid: false,
      reason: "Webhook request timestamp is expired or outside the 5-minute validity window.",
    };
  }

  try {
    const hmac = crypto.createHmac("sha256", secret);
    hmac.update(rawBody);
    const expectedSignature = hmac.digest("base64");

    const matches = safeTimingCompare(signatureHeader.trim(), expectedSignature);
    if (!matches) {
      return { isValid: false, reason: "Invalid HMAC-SHA256 signature." };
    }

    return { isValid: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { isValid: false, reason: `Verification error: ${msg}` };
  }
}

/**
 * Verifies an Adobe Commerce / Magento webhook or API callback.
 * Magento REST callbacks commonly use a shared Bearer token or HMAC header.
 */
export function verifyMagentoWebhook(
  authHeader: string | null | undefined,
  expectedSecret: string,
  signatureHeader?: string | null,
  rawBody?: string | Buffer
): WebhookVerificationResult {
  if (!expectedSecret) {
    return { isValid: false, reason: "Magento integration secret is not configured." };
  }

  // Case 1: HMAC signature header provided
  if (signatureHeader && rawBody) {
    try {
      const hmac = crypto.createHmac("sha256", expectedSecret);
      hmac.update(rawBody);
      const expectedSigHex = hmac.digest("hex");
      const expectedSigBase64 = hmac.digest("base64");

      const cleanSig = signatureHeader.replace(/^sha256=/, "").trim();
      const valid = safeTimingCompare(cleanSig, expectedSigHex) || safeTimingCompare(cleanSig, expectedSigBase64);
      if (valid) return { isValid: true };
    } catch {
      // Fall through to bearer check
    }
  }

  // Case 2: Bearer token in Authorization header
  if (authHeader) {
    const token = authHeader.replace(/^Bearer\s+/i, "").trim();
    if (safeTimingCompare(token, expectedSecret.trim())) {
      return { isValid: true };
    }
  }

  return { isValid: false, reason: "Invalid Magento authorization credentials." };
}

/**
 * Generic partner HMAC verification supporting Hex and Base64 signatures
 * with optional timestamp replay defense.
 */
export function verifyPartnerWebhookHmac(
  rawBody: string | Buffer,
  signatureHeader: string | null | undefined,
  secret: string,
  algorithm: "sha256" | "sha1" = "sha256",
  encoding: "hex" | "base64" = "hex",
  timestamp?: string | null
): WebhookVerificationResult {
  if (!signatureHeader) {
    return { isValid: false, reason: "Missing webhook signature header." };
  }

  if (!secret) {
    return { isValid: false, reason: "Webhook signing secret is not configured." };
  }

  if (timestamp && !isTimestampValid(timestamp)) {
    return {
      isValid: false,
      reason: "Webhook timestamp expired. Replay attack rejected.",
    };
  }

  try {
    const hmac = crypto.createHmac(algorithm, secret);
    // If timestamp was provided, some specs sign timestamp + "." + body
    hmac.update(rawBody);
    const expectedSig = hmac.digest(encoding);

    const cleanSig = signatureHeader.replace(new RegExp(`^${algorithm}=`, "i"), "").trim();
    const isValid = safeTimingCompare(cleanSig, expectedSig);

    if (!isValid) {
      return { isValid: false, reason: "HMAC signature mismatch." };
    }

    return { isValid: true };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    return { isValid: false, reason: `HMAC verification failed: ${msg}` };
  }
}

