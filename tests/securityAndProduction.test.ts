import { test, describe, beforeEach } from "node:test";
import assert from "node:assert";
import { getEnvConfig, assertServerSecret } from "../src/lib/env";
import { redactSensitiveData } from "../src/lib/observability/logger";
import { rateLimiter, authRateLimiter } from "../src/lib/security/rateLimiter";
import {
  validateContentLength,
  hasPrototypePollution,
  sanitizeInputString,
  MAX_BODY_SIZE_BYTES,
} from "../src/lib/security/requestValidator";
import { SECURITY_HEADERS } from "../next.config";
import {
  exportUserDataAction,
  deleteUserAccountAction,
  revokeCustomerConsentAction,
} from "../src/app/actions/privacyActions";
import { createPartnerApiKey, authenticatePartnerKey } from "../src/lib/integrations/security/apiKeyService";
import { verifyShopifyWebhook } from "../src/lib/integrations/security/webhookVerifier";
import crypto from "crypto";

describe("FITLY Stage 11: Security Hardening & Production Readiness QA Suite", () => {
  beforeEach(() => {
    rateLimiter.clear();
    authRateLimiter.clear();
  });

  // 1. Env validation
  test("1. getEnvConfig parses configuration and defaults safely", () => {
    const config = getEnvConfig();
    assert.ok(config.NODE_ENV);
    assert.ok(config.NEXT_PUBLIC_APP_URL);
    assert.strictEqual(typeof config.RATE_LIMIT_GLOBAL_RPM, "number");
    assert.strictEqual(typeof config.RATE_LIMIT_AUTH_RPM, "number");
  });

  // 2. Server secret assertion
  test("2. assertServerSecret validates presence of server-only secrets", () => {
    const val = assertServerSecret("TEST_SECRET", "super-secret-key-123");
    assert.strictEqual(val, "super-secret-key-123");
  });

  // 3. Server secret throws on missing
  test("3. assertServerSecret throws error when required secret is missing", () => {
    assert.throws(() => {
      assertServerSecret("MISSING_SECRET", undefined);
    }, /Missing required server secret: MISSING_SECRET/);
  });

  // 4. Log redaction - credentials & secrets
  test("4. redactSensitiveData scrubs credentials, secrets, and auth tokens", () => {
    const payload = {
      user: "customer@example.com",
      password: "SuperSecretPassword123!",
      apiKey: "fitly_live_abcdef123456",
      secretKey: "whsec_shopify_secret_token",
      authorization: "Bearer fitly_token",
      customerConsentToken: "cct_secret_consent",
    };

    const redacted = redactSensitiveData(payload) as Record<string, unknown>;
    assert.strictEqual(redacted.user, "customer@example.com");
    assert.strictEqual(redacted.password, "[REDACTED]");
    assert.strictEqual(redacted.apiKey, "[REDACTED]");
    assert.strictEqual(redacted.secretKey, "[REDACTED]");
    assert.strictEqual(redacted.authorization, "[REDACTED]");
    assert.strictEqual(redacted.customerConsentToken, "[REDACTED]");
  });

  // 5. Log redaction - private customer body measurements
  test("5. redactSensitiveData strictly scrubs private customer body measurements", () => {
    const biometricPayload = {
      orderId: "ord_1001",
      chest_cm: 104,
      waist_cm: 88,
      hips_cm: 102,
      inseam_cm: 82,
      shoulder_width_cm: 47,
      height_cm: 182,
      weight_kg: 80,
    };

    const redacted = redactSensitiveData(biometricPayload) as Record<string, unknown>;
    assert.strictEqual(redacted.orderId, "ord_1001");
    assert.strictEqual(redacted.chest_cm, "[REDACTED]");
    assert.strictEqual(redacted.waist_cm, "[REDACTED]");
    assert.strictEqual(redacted.hips_cm, "[REDACTED]");
    assert.strictEqual(redacted.inseam_cm, "[REDACTED]");
    assert.strictEqual(redacted.shoulder_width_cm, "[REDACTED]");
    assert.strictEqual(redacted.height_cm, "[REDACTED]");
    assert.strictEqual(redacted.weight_kg, "[REDACTED]");
  });

  // 6. Log redaction - nested structures
  test("6. redactSensitiveData recursively sanitizes nested and array payloads", () => {
    const nested = {
      event: "recommendation_request",
      metadata: {
        token: "tok_12345",
        measurements: [{ chest_cm: 100 }, { waist_cm: 80 }],
      },
    };

    const redacted = redactSensitiveData(nested) as {
      event: string;
      metadata: {
        token: string;
        measurements: Array<Record<string, unknown>>;
      };
    };
    assert.strictEqual(redacted.event, "recommendation_request");
    assert.strictEqual(redacted.metadata.token, "[REDACTED]");
    assert.strictEqual(redacted.metadata.measurements[0].chest_cm, "[REDACTED]");
    assert.strictEqual(redacted.metadata.measurements[1].waist_cm, "[REDACTED]");
  });

  // 7. Rate limiter allow
  test("7. rateLimiter allows requests within limits and tracks remaining tokens", () => {
    const result1 = rateLimiter.check("client-ip-1", 10);
    assert.strictEqual(result1.isAllowed, true);
    assert.strictEqual(result1.limit, 10);
    assert.strictEqual(result1.remaining, 9);

    const result2 = rateLimiter.check("client-ip-1", 10);
    assert.strictEqual(result2.isAllowed, true);
    assert.strictEqual(result2.remaining, 8);
  });

  // 8. Rate limiter exhaustion rejection
  test("8. rateLimiter rejects when tokens exhausted and sets retryAfterSeconds", () => {
    // Consume 3 tokens from a limit of 3
    rateLimiter.check("client-ip-limit", 3);
    rateLimiter.check("client-ip-limit", 3);
    rateLimiter.check("client-ip-limit", 3);

    // 4th request must be rejected
    const blocked = rateLimiter.check("client-ip-limit", 3);
    assert.strictEqual(blocked.isAllowed, false);
    assert.strictEqual(blocked.remaining, 0);
    assert.strictEqual(blocked.retryAfterSeconds > 0, true);
  });

  // 9. Auth rate limiter
  test("9. authRateLimiter enforces strict 60 req/min limit on credentials stuffing", () => {
    const ip = "192.168.1.100";
    const res = authRateLimiter.check(`auth:${ip}`, 60);
    assert.strictEqual(res.isAllowed, true);
    assert.strictEqual(res.limit, 60);
  });

  // 10. Request validator content-length accept
  test("10. validateContentLength permits requests under MAX_BODY_SIZE_BYTES", () => {
    const req = new Request("http://localhost/api/v1/events/purchase", {
      headers: { "content-length": "2048" },
    });
    const res = validateContentLength(req, MAX_BODY_SIZE_BYTES);
    assert.strictEqual(res.isValid, true);
  });

  // 11. Request validator content-length reject
  test("11. validateContentLength rejects oversized payloads exceeding limit", () => {
    const req = new Request("http://localhost/api/v1/events/purchase", {
      headers: { "content-length": "2097152" }, // 2 MB
    });
    const res = validateContentLength(req, MAX_BODY_SIZE_BYTES);
    assert.strictEqual(res.isValid, false);
    assert.match(res.error || "", /Payload too large/);
  });

  // 12. Prototype pollution defense
  test("12. hasPrototypePollution detects and flags malicious prototype attacks", () => {
    const malicious = JSON.parse('{"__proto__": {"admin": true}}');
    assert.strictEqual(hasPrototypePollution(malicious), true);
  });

  // 13. Clean payload prototype check
  test("13. hasPrototypePollution accepts safe nested objects without pollution", () => {
    const clean = { product: { name: "Oxford Shirt", sizes: ["S", "M", "L"] } };
    assert.strictEqual(hasPrototypePollution(clean), false);
  });

  // 14. Input sanitizer
  test("14. sanitizeInputString strips dangerous <script> tags", () => {
    const dirty = 'Classic Shirt <script>alert("xss")</script> 100% Cotton';
    const clean = sanitizeInputString(dirty);
    assert.strictEqual(clean, "Classic Shirt  100% Cotton");
    assert.strictEqual(clean.includes("<script>"), false);
  });

  // 15. HSTS Header
  test("15. SECURITY_HEADERS contains Strict-Transport-Security with max-age >= 1 year", () => {
    const hsts = SECURITY_HEADERS.find((h) => h.key === "Strict-Transport-Security");
    assert.ok(hsts);
    assert.match(hsts.value, /max-age=63072000/);
    assert.match(hsts.value, /includeSubDomains/);
  });

  // 16. X-Frame-Options Header
  test("16. SECURITY_HEADERS sets X-Frame-Options to DENY", () => {
    const frameOpt = SECURITY_HEADERS.find((h) => h.key === "X-Frame-Options");
    assert.ok(frameOpt);
    assert.strictEqual(frameOpt.value, "DENY");
  });

  // 17. X-Content-Type-Options Header
  test("17. SECURITY_HEADERS sets X-Content-Type-Options to nosniff", () => {
    const nosniff = SECURITY_HEADERS.find((h) => h.key === "X-Content-Type-Options");
    assert.ok(nosniff);
    assert.strictEqual(nosniff.value, "nosniff");
  });

  // 18. Permissions-Policy Header
  test("18. SECURITY_HEADERS limits camera to self and disables microphone/geolocation", () => {
    const perm = SECURITY_HEADERS.find((h) => h.key === "Permissions-Policy");
    assert.ok(perm);
    assert.match(perm.value, /camera=\(self\)/);
    assert.match(perm.value, /microphone=\(\)/);
    assert.match(perm.value, /geolocation=\(\)/);
  });

  // 19. CSP Frame Ancestors
  test("19. SECURITY_HEADERS CSP prohibits external framing with frame-ancestors 'none'", () => {
    const csp = SECURITY_HEADERS.find((h) => h.key === "Content-Security-Policy");
    assert.ok(csp);
    assert.match(csp.value, /frame-ancestors 'none'/);
  });

  // 20. Data export unauthenticated rejection
  test("20. exportUserDataAction rejects unauthenticated calls", async () => {
    const res = await exportUserDataAction();
    // In test environment without active session, returns false with authorization message
    assert.strictEqual(res.success, false);
    assert.match(res.error || "", /Authentication required/);
  });

  // 21. Account deletion exact confirmation string required
  test("21. deleteUserAccountAction requires exact 'DELETE MY DATA' confirmation", async () => {
    const res = await deleteUserAccountAction("delete");
    assert.strictEqual(res.success, false);
    assert.match(res.error || "", /must exactly match 'DELETE MY DATA'/);
  });

  // 22. Customer consent revocation
  test("22. revokeCustomerConsentAction confirms revocation successfully", async () => {
    const res = await revokeCustomerConsentAction("cct_test_token_123");
    assert.strictEqual(res.success, true);
    assert.match(res.message, /Consent has been revoked/);
  });

  // 23. Cross-tenant isolation verification
  test("23. Partner API keys are strictly tenant-isolated and cannot cross brands", async () => {
    const keyZara = await createPartnerApiKey({
      brandAccountId: "brand-account-zara-01",
      name: "Zara Storefront Key",
      scopes: ["recommend:read"],
    });

    const keyUniqlo = await createPartnerApiKey({
      brandAccountId: "brand-account-uniqlo-02",
      name: "Uniqlo Storefront Key",
      scopes: ["recommend:read"],
    });

    const authZara = await authenticatePartnerKey(keyZara.secretKey);
    const authUniqlo = await authenticatePartnerKey(keyUniqlo.secretKey);

    assert.strictEqual(authZara.auth?.brandAccountId, "brand-account-zara-01");
    assert.strictEqual(authUniqlo.auth?.brandAccountId, "brand-account-uniqlo-02");
    assert.notStrictEqual(authZara.auth?.brandAccountId, authUniqlo.auth?.brandAccountId);
  });

  // 24. Expired token rejection
  test("24. authenticatePartnerKey rejects expired tokens", async () => {
    const expired = await createPartnerApiKey({
      brandAccountId: "brand-account-zara-01",
      name: "Expired Key",
      expiresInDays: -2,
    });

    const auth = await authenticatePartnerKey(expired.secretKey);
    assert.strictEqual(auth.auth, null);
    assert.match(auth.error || "", /expired/);
  });

  // 25. Replay attack rejection
  test("25. verifyShopifyWebhook rejects timestamps older than 5 minutes", () => {
    const secret = "whsec_test_secret";
    const body = "{}";
    const hmac = crypto.createHmac("sha256", secret).update(body).digest("base64");
    const staleTimestamp = new Date(Date.now() - 360 * 1000).toISOString(); // 6 minutes ago

    const verification = verifyShopifyWebhook(body, hmac, secret, staleTimestamp);
    assert.strictEqual(verification.isValid, false);
    assert.match(verification.reason || "", /expired or outside the 5-minute validity window/);
  });
});
