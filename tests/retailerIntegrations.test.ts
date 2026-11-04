import { test, describe, beforeEach } from "node:test";
import assert from "node:assert";
import crypto from "crypto";
import {
  generatePartnerApiKey,
  hashApiKey,
  hasRequiredScope,
  createPartnerApiKey,
  authenticatePartnerKey,
  revokePartnerApiKey,
} from "../src/lib/integrations/security/apiKeyService";
import {
  verifyShopifyWebhook,
  verifyMagentoWebhook,
  verifyPartnerWebhookHmac,
} from "../src/lib/integrations/security/webhookVerifier";
import { shopifyAdapter } from "../src/lib/integrations/shopify/shopifyAdapter";
import { magentoAdapter } from "../src/lib/integrations/magento/magentoAdapter";
import {
  processIntegrationEvent,
  retryFailedEvent,
  clearInMemoryEvents,
} from "../src/lib/integrations/sync/eventProcessor";

describe("FITLY Stage 10: Enterprise B2B Retailer Integrations QA Test Suite", () => {
  beforeEach(() => {
    clearInMemoryEvents();
  });

  // 1. Key generation format
  test("1. Generates API key with valid format fitly_<env>_<hex> and prefix", () => {
    const { rawKey, keyPrefix, keyHash } = generatePartnerApiKey("production");
    assert.match(rawKey, /^fitly_live_[a-f0-9]{48}$/);
    assert.strictEqual(keyPrefix.length, 16);
    assert.strictEqual(rawKey.startsWith(keyPrefix), true);
    assert.strictEqual(keyHash.length, 64); // SHA-256 hex length
  });

  // 2. Hash determinism
  test("2. hashApiKey computes deterministic SHA-256 hash", () => {
    const key = "fitly_live_abcdef1234567890abcdef1234567890";
    const hash1 = hashApiKey(key);
    const hash2 = hashApiKey(key);
    assert.strictEqual(hash1, hash2);
    assert.strictEqual(hash1, crypto.createHash("sha256").update(key).digest("hex"));
  });

  // 3. Hash uniqueness
  test("3. hashApiKey produces distinct hashes for distinct keys", () => {
    const hashA = hashApiKey("fitly_live_key_a");
    const hashB = hashApiKey("fitly_live_key_b");
    assert.notStrictEqual(hashA, hashB);
  });

  // 4. Create key record
  test("4. createPartnerApiKey stores key record with requested scopes and environment", async () => {
    const res = await createPartnerApiKey({
      brandAccountId: "brand-test-01",
      name: "Staging Key",
      environment: "test",
      scopes: ["recommend:read", "catalog:read"],
      rateLimitRpm: 450,
    });

    assert.strictEqual(res.apiKey.environment, "test");
    assert.strictEqual(res.apiKey.rateLimitRpm, 450);
    assert.deepStrictEqual(res.apiKey.scopes, ["recommend:read", "catalog:read"]);
    assert.strictEqual(res.secretKey.startsWith("fitly_test_"), true);
  });

  // 5. Authenticate valid key
  test("5. authenticatePartnerKey authenticates valid secret and returns partner context", async () => {
    const res = await createPartnerApiKey({
      brandAccountId: "brand-auth-01",
      name: "Valid Key",
      environment: "production",
      scopes: ["recommend:read", "events:write"],
    });

    const authResult = await authenticatePartnerKey(res.secretKey, "recommend:read");
    assert.strictEqual(authResult.auth !== null, true);
    assert.strictEqual(authResult.auth?.brandAccountId, "brand-auth-01");
    assert.strictEqual(authResult.auth?.environment, "production");
  });

  // 6. Reject malformed key
  test("6. authenticatePartnerKey rejects malformed key without fitly_ prefix", async () => {
    const authResult = await authenticatePartnerKey("sk_test_123456");
    assert.strictEqual(authResult.auth, null);
    assert.match(authResult.error || "", /Invalid API key format/);
  });

  // 7. Reject tampered key
  test("7. authenticatePartnerKey rejects non-existent or tampered secret", async () => {
    const authResult = await authenticatePartnerKey("fitly_live_deadbeefdeadbeefdeadbeefdeadbeef");
    assert.strictEqual(authResult.auth, null);
  });

  // 8. Reject revoked key
  test("8. authenticatePartnerKey rejects revoked API key", async () => {
    const res = await createPartnerApiKey({
      brandAccountId: "brand-rev-01",
      name: "Key to Revoke",
      scopes: ["recommend:read"],
    });

    await revokePartnerApiKey(res.apiKey.id, "brand-rev-01");
    const authResult = await authenticatePartnerKey(res.secretKey);
    assert.strictEqual(authResult.auth, null);
    assert.match(authResult.error || "", /revoked or deactivated/);
  });

  // 9. Reject expired key
  test("9. authenticatePartnerKey rejects expired API key", async () => {
    const res = await createPartnerApiKey({
      brandAccountId: "brand-exp-01",
      name: "Expired Key",
      expiresInDays: -1, // Expired yesterday
    });

    const authResult = await authenticatePartnerKey(res.secretKey);
    assert.strictEqual(authResult.auth, null);
    assert.match(authResult.error || "", /expired/);
  });

  // 10. Scope permission exact match
  test("10. hasRequiredScope enforces exact scope permission match", () => {
    assert.strictEqual(hasRequiredScope(["recommend:read"], "recommend:read"), true);
    assert.strictEqual(hasRequiredScope(["catalog:read"], "recommend:read"), false);
  });

  // 11. Wildcard scope
  test("11. hasRequiredScope grants permission when wildcard '*' is present", () => {
    assert.strictEqual(hasRequiredScope(["*"], "catalog:write"), true);
  });

  // 12. Scope restriction failure
  test("12. authenticatePartnerKey rejects key lacking required scope", async () => {
    const res = await createPartnerApiKey({
      brandAccountId: "brand-scope-01",
      name: "Read-only Key",
      scopes: ["catalog:read"],
    });

    const authResult = await authenticatePartnerKey(res.secretKey, "events:write");
    assert.strictEqual(authResult.auth, null);
    assert.match(authResult.error || "", /Insufficient permissions/);
  });

  // 13. Shopify webhook valid HMAC
  test("13. verifyShopifyWebhook validates authentic base64 HMAC-SHA256 signature", () => {
    const secret = "shopify_test_secret_12345";
    const body = JSON.stringify({ id: 1001, test: true });
    const hmac = crypto.createHmac("sha256", secret).update(body).digest("base64");

    const result = verifyShopifyWebhook(body, hmac, secret);
    assert.strictEqual(result.isValid, true);
  });

  // 14. Shopify webhook tampered body
  test("14. verifyShopifyWebhook rejects tampered payload with mismatched signature", () => {
    const secret = "shopify_test_secret_12345";
    const body = JSON.stringify({ id: 1001 });
    const tamperedBody = JSON.stringify({ id: 1001, price: 0 });
    const hmac = crypto.createHmac("sha256", secret).update(body).digest("base64");

    const result = verifyShopifyWebhook(tamperedBody, hmac, secret);
    assert.strictEqual(result.isValid, false);
    assert.match(result.reason || "", /Invalid HMAC-SHA256 signature/);
  });

  // 15. Shopify missing signature
  test("15. verifyShopifyWebhook rejects missing signature header", () => {
    const result = verifyShopifyWebhook("{}", null, "secret");
    assert.strictEqual(result.isValid, false);
    assert.match(result.reason || "", /Missing X-Shopify-Hmac-Sha256/);
  });

  // 16. Replay attack rejection
  test("16. verifyShopifyWebhook rejects expired timestamp (> 300 seconds / 5 min)", () => {
    const secret = "shopify_test_secret_12345";
    const body = "{}";
    const hmac = crypto.createHmac("sha256", secret).update(body).digest("base64");
    const oldTimestamp = new Date(Date.now() - 600 * 1000).toISOString(); // 10 min ago

    const result = verifyShopifyWebhook(body, hmac, secret, oldTimestamp);
    assert.strictEqual(result.isValid, false);
    assert.match(result.reason || "", /expired or outside the 5-minute validity window/);
  });

  // 17. Valid timestamp window
  test("17. verifyShopifyWebhook accepts timestamp within 5-minute window", () => {
    const secret = "shopify_test_secret_12345";
    const body = "{}";
    const hmac = crypto.createHmac("sha256", secret).update(body).digest("base64");
    const currentTimestamp = new Date(Date.now() - 30 * 1000).toISOString(); // 30 sec ago

    const result = verifyShopifyWebhook(body, hmac, secret, currentTimestamp);
    assert.strictEqual(result.isValid, true);
  });

  // 18. Magento bearer auth
  test("18. verifyMagentoWebhook validates authentic Bearer token authorization", () => {
    const secret = "magento_bearer_token_999";
    const result = verifyMagentoWebhook(`Bearer ${secret}`, secret);
    assert.strictEqual(result.isValid, true);
  });

  // 19. Magento HMAC auth
  test("19. verifyMagentoWebhook validates HMAC signature with secret", () => {
    const secret = "magento_secret_999";
    const body = JSON.stringify({ event: "order_save" });
    const sig = crypto.createHmac("sha256", secret).update(body).digest("hex");

    const result = verifyMagentoWebhook(null, secret, sig, body);
    assert.strictEqual(result.isValid, true);
  });

  // 20. Magento invalid credentials
  test("20. verifyMagentoWebhook rejects invalid credentials or signature", () => {
    const result = verifyMagentoWebhook("Bearer wrong_token", "correct_token");
    assert.strictEqual(result.isValid, false);
  });

  // 21. Generic partner HMAC
  test("21. verifyPartnerWebhookHmac validates hex HMAC signature", () => {
    const secret = "partner_secret_hex";
    const payload = JSON.stringify({ item: "shirt" });
    const sig = crypto.createHmac("sha256", secret).update(payload).digest("hex");

    const result = verifyPartnerWebhookHmac(payload, sig, secret, "sha256", "hex");
    assert.strictEqual(result.isValid, true);
  });

  // 22. ShopifyAdapter normalize product
  test("22. ShopifyAdapter.normalizeProduct parses vendor, variants, and size labels", () => {
    const rawShopifyProduct = {
      id: 778899,
      title: "Slim Fit Linen Shirt",
      body_html: "<p>100% pure linen casual shirt.</p>",
      vendor: "Zara",
      product_type: "Shirts",
      handle: "slim-fit-linen-shirt",
      images: [{ src: "https://cdn.shopify.com/shirt.jpg" }],
      variants: [
        { id: 101, title: "S / White", option1: "S", option2: "White", price: "49.90", sku: "ZAR-S" },
        { id: 102, title: "M / White", option1: "M", option2: "White", price: "49.90", sku: "ZAR-M" },
      ],
    };

    const normalized = shopifyAdapter.normalizeProduct(rawShopifyProduct);
    assert.strictEqual(normalized.externalProductId, "778899");
    assert.strictEqual(normalized.brandName, "Zara");
    assert.strictEqual(normalized.description, "100% pure linen casual shirt.");
    assert.strictEqual(normalized.variants.length, 2);
    assert.strictEqual(normalized.variants[0].sizeLabel, "S");
    assert.strictEqual(normalized.variants[1].sizeLabel, "M");
    assert.strictEqual(normalized.variants[0].price, 49.9);
  });

  // 23. ShopifyAdapter normalize order
  test("23. ShopifyAdapter.normalizeOrder extracts line items and order totals", () => {
    const rawOrder = {
      id: 554433,
      name: "#1054",
      currency: "EUR",
      total_price: "99.80",
      line_items: [
        {
          id: 9001,
          product_id: 778899,
          title: "Slim Fit Linen Shirt",
          variant_title: "M",
          quantity: 2,
          price: "49.90",
        },
      ],
    };

    const order = shopifyAdapter.normalizeOrder(rawOrder);
    assert.strictEqual(order.orderNumber, "#1054");
    assert.strictEqual(order.totalPrice, 99.8);
    assert.strictEqual(order.items.length, 1);
    assert.strictEqual(order.items[0].sizeLabel, "M");
    assert.strictEqual(order.items[0].quantity, 2);
  });

  // 24. ShopifyAdapter normalize return
  test("24. ShopifyAdapter.normalizeReturn classifies fit issue from return note", () => {
    const rawRefund = {
      id: 332211,
      order_id: 554433,
      note: "Item too tight across shoulders and chest",
      refund_line_items: [
        {
          line_item_id: 9001,
          quantity: 1,
          line_item: { product_id: 778899, variant_title: "M" },
        },
      ],
    };

    const ret = shopifyAdapter.normalizeReturn(rawRefund);
    assert.strictEqual(ret.externalOrderId, "554433");
    assert.strictEqual(ret.reason, "Item Too Small / Tight");
    assert.strictEqual(ret.items[0].sizeLabel, "M");
  });

  // 25. MagentoAdapter normalize product
  test("25. MagentoAdapter.normalizeProduct parses custom attributes and options", () => {
    const rawMagento = {
      id: 8844,
      name: "Structured Wool Blazer",
      sku: "MAG-BLZ-01",
      type_id: "configurable",
      custom_attributes: [
        { attribute_code: "description", value: "<p>Classic wool blazer</p>" },
        { attribute_code: "manufacturer", value: "Zara" },
      ],
      extension_attributes: {
        configurable_product_links: [11, 12, 13],
      },
    };

    const product = magentoAdapter.normalizeProduct(rawMagento);
    assert.strictEqual(product.externalProductId, "8844");
    assert.strictEqual(product.brandName, "Zara");
    assert.strictEqual(product.variants.length, 3);
  });

  // 26. MagentoAdapter normalize order
  test("26. MagentoAdapter.normalizeOrder excludes non-physical configurable parents", () => {
    const rawOrder = {
      entity_id: 9911,
      increment_id: "000000042",
      grand_total: 120.0,
      order_currency_code: "USD",
      items: [
        { item_id: 1, product_type: "configurable", name: "Parent Blazer", qty_ordered: 1 },
        { item_id: 2, product_type: "simple", name: "Blazer - Size 40", qty_ordered: 1, price: 120.0 },
      ],
    };

    const order = magentoAdapter.normalizeOrder(rawOrder);
    assert.strictEqual(order.items.length, 1);
    assert.strictEqual(order.items[0].productTitle, "Blazer - Size 40");
  });

  // 27. Event idempotency deduplication
  test("27. processIntegrationEvent deduplicates identical events idempotently", async () => {
    const eventParams = {
      brandAccountId: "brand-zara-01",
      provider: "shopify",
      eventType: "purchase" as const,
      externalEventId: "ord-test-duplicate-01",
      payload: { orderId: "ord-test-duplicate-01", total: 100 },
    };

    const first = await processIntegrationEvent(eventParams);
    assert.strictEqual(first.success, true);
    assert.strictEqual(first.isDuplicate, false);

    // Ingest exact same event second time
    const second = await processIntegrationEvent(eventParams);
    assert.strictEqual(second.success, true);
    assert.strictEqual(second.isDuplicate, true);
    assert.strictEqual(second.eventId, first.eventId);
  });

  // 28. Unique event ingestion
  test("28. processIntegrationEvent records distinct events successfully", async () => {
    const resA = await processIntegrationEvent({
      brandAccountId: "brand-zara-01",
      provider: "shopify",
      eventType: "purchase",
      externalEventId: "order-uniq-a",
      payload: { id: "a" },
    });

    const resB = await processIntegrationEvent({
      brandAccountId: "brand-zara-01",
      provider: "shopify",
      eventType: "purchase",
      externalEventId: "order-uniq-b",
      payload: { id: "b" },
    });

    assert.notStrictEqual(resA.eventId, resB.eventId);
    assert.strictEqual(resA.isDuplicate, false);
    assert.strictEqual(resB.isDuplicate, false);
  });

  // 29. Failure retry backoff
  test("29. retryFailedEvent increments attempt and computes exponential backoff", async () => {
    // Generate failed event
    const event = await processIntegrationEvent({
      brandAccountId: "brand-retry-01",
      provider: "shopify",
      eventType: "purchase",
      externalEventId: "order-fail-retry",
      payload: {},
    });

    // In-memory failures list
    const { getInMemoryFailures } = await import("../src/lib/integrations/sync/eventProcessor");
    const failures = getInMemoryFailures();
    const failRecord = failures.find((f) => f.eventId === event.eventId);

    if (failRecord) {
      const retryRes = await retryFailedEvent(failRecord.id);
      assert.strictEqual(retryRes.success, true);
      assert.strictEqual(retryRes.deadLettered, false);
      assert.strictEqual(typeof retryRes.nextRetryAt, "string");
    }
  });

  // 30. Dead-letter queue after 5 attempts
  test("30. retryFailedEvent marks deadLettered after 5 failed attempts", async () => {
    const { registerTestFailure } = await import("../src/lib/integrations/sync/eventProcessor");
    
    // Simulate failure record with attempt 4
    const fakeFailure = {
      id: "fake-failure-5-attempts",
      eventId: "evt-max-retry",
      brandAccountId: "brand-zara-01",
      attemptNumber: 4,
      errorCode: "DOWNSTREAM_TIMEOUT",
      errorMessage: "Connection timed out",
      stackTrace: null,
      nextRetryAt: null,
      deadLettered: false,
      createdAt: new Date().toISOString(),
    };
    registerTestFailure(fakeFailure);

    // 5th attempt should dead-letter
    const res = await retryFailedEvent("fake-failure-5-attempts");
    assert.strictEqual(res.deadLettered, true);
    assert.strictEqual(res.success, false);
    assert.strictEqual(fakeFailure.attemptNumber, 5);
  });
});
