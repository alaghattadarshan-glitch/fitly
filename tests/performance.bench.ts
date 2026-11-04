import { test, describe } from "node:test";
import assert from "node:assert";
import { performance } from "node:perf_hooks";
import {
  computeRecommendation,
  normaliseBodyMeasurements,
  normaliseGarmentMeasurements,
  EngineInput,
  RawBodyMeasurementsRow,
} from "../src/lib/sizing/recommendationEngine";
import { NormalisedGarmentMeasurements } from "../src/lib/sizing/recommendationTypes";
import { GarmentMeasurement } from "../src/types";
import { verifyShopifyWebhook } from "../src/lib/integrations/security/webhookVerifier";
import { authenticatePartnerKey, createPartnerApiKey } from "../src/lib/integrations/security/apiKeyService";
import { processIntegrationEvent, clearInMemoryEvents } from "../src/lib/integrations/sync/eventProcessor";
import { validateProductUrl } from "../src/lib/products/urlSecurity";
import crypto from "crypto";

function createSyntheticGarmentSizes(): NormalisedGarmentMeasurements[] {
  const sizes = [
    { label: "S", sort: 1, chest: 104, waist: 90, hip: 102, shoulder: 44, length: 70, sleeve: 62 },
    { label: "M", sort: 2, chest: 110, waist: 96, hip: 108, shoulder: 46, length: 72, sleeve: 64 },
    { label: "L", sort: 3, chest: 118, waist: 104, hip: 116, shoulder: 48, length: 74, sleeve: 66 },
    { label: "XL", sort: 4, chest: 126, waist: 112, hip: 124, shoulder: 50, length: 76, sleeve: 68 },
  ];

  return sizes.map((s) => {
    const raw: GarmentMeasurement = {
      id: `synthetic-meas-${s.label}`,
      garmentSizeId: `synthetic-size-${s.label}`,
      measurementType: "garment_circumference",
      chestCm: s.chest,
      waistCm: s.waist,
      hipCm: s.hip,
      shoulderWidthCm: s.shoulder,
      garmentLengthCm: s.length,
      sleeveLengthCm: s.sleeve,
      inseamCm: null,
      thighCm: null,
      riseCm: null,
      neckCm: null,
      measurementNotes: null,
      createdAt: "2026-11-03T10:00:00Z",
      updatedAt: "2026-11-03T10:00:00Z",
    };
    return normaliseGarmentMeasurements(raw, s.label, s.sort);
  });
}

describe("FITLY Stage 11: Production Performance & Benchmark Suite", () => {
  const sampleMeasurements: RawBodyMeasurementsRow = {
    id: "sample-meas-01",
    updated_at: "2026-11-04T00:00:00Z",
    height_cm: 180,
    chest_cm: 102,
    waist_cm: 86,
    hips_cm: 100,
    shoulder_width_cm: 46,
    neck_cm: 40,
    sleeve_length_cm: 65,
    inseam_cm: 81,
    thigh_cm: 58,
    measurement_unit: "cm",
  };

  // 1. Core Size Recommendation Engine Latency
  test("Benchmark 1: Sizing recommendation calculation latency (< 10ms per request)", () => {
    const body = normaliseBodyMeasurements(sampleMeasurements);
    const garmentSizes = createSyntheticGarmentSizes();

    const input: EngineInput = {
      productId: "prod-bench-01",
      categorySlug: "shirts",
      isProductVerified: true,
      stretchLevel: "None",
      body,
      garmentSizes,
      fitPreference: "Regular",
    };

    const iterations = 500;
    const start = performance.now();

    for (let i = 0; i < iterations; i++) {
      const rec = computeRecommendation(input);
      assert.strictEqual(rec.isRecommendationPossible, true);
    }

    const elapsed = performance.now() - start;
    const avgMs = elapsed / iterations;
    console.log(`[PERF BENCHMARK] Size Recommendation Avg Latency: ${avgMs.toFixed(3)} ms (${Math.round(1000 / avgMs)} ops/sec)`);
    assert.strictEqual(avgMs < 10, true, "Recommendation engine exceeded 10ms target");
  });

  // 2. Body Measurement Normalization Latency
  test("Benchmark 2: Body measurement normalization latency (< 1ms per profile)", () => {
    const iterations = 1000;
    const start = performance.now();

    for (let i = 0; i < iterations; i++) {
      const res = normaliseBodyMeasurements(sampleMeasurements);
      assert.strictEqual(res.chestCm, 102);
    }

    const elapsed = performance.now() - start;
    const avgMs = elapsed / iterations;
    console.log(`[PERF BENCHMARK] Body Normalization Avg Latency: ${avgMs.toFixed(3)} ms (${Math.round(1000 / avgMs)} ops/sec)`);
    assert.strictEqual(avgMs < 1, true, "Normalization exceeded 1ms target");
  });

  // 3. Webhook HMAC-SHA256 Signature Verification
  test("Benchmark 3: Webhook HMAC-SHA256 verification throughput (< 1ms per webhook)", () => {
    const secret = "shopify_benchmark_secret_key";
    const payload = JSON.stringify({ id: 99420, order_number: "#1092", items: [1, 2, 3] });
    const hmac = crypto.createHmac("sha256", secret).update(payload).digest("base64");

    const iterations = 1000;
    const start = performance.now();

    for (let i = 0; i < iterations; i++) {
      const result = verifyShopifyWebhook(payload, hmac, secret);
      assert.strictEqual(result.isValid, true);
    }

    const elapsed = performance.now() - start;
    const avgMs = elapsed / iterations;
    console.log(`[PERF BENCHMARK] Webhook HMAC Verification Avg Latency: ${avgMs.toFixed(3)} ms (${Math.round(1000 / avgMs)} ops/sec)`);
    assert.strictEqual(avgMs < 1, true, "HMAC verification exceeded 1ms target");
  });

  // 4. Partner API Key Hashing & Verification Latency
  test("Benchmark 4: Partner API key hashing and authentication latency (< 1ms)", async () => {
    const created = await createPartnerApiKey({
      brandAccountId: "brand-bench-01",
      name: "Benchmark Key",
      environment: "production",
      scopes: ["recommend:read"],
    });

    const iterations = 500;
    const start = performance.now();

    for (let i = 0; i < iterations; i++) {
      const auth = await authenticatePartnerKey(created.secretKey, "recommend:read");
      assert.strictEqual(auth.auth !== null, true);
    }

    const elapsed = performance.now() - start;
    const avgMs = elapsed / iterations;
    console.log(`[PERF BENCHMARK] Partner Key Auth Avg Latency: ${avgMs.toFixed(3)} ms (${Math.round(1000 / avgMs)} ops/sec)`);
    assert.strictEqual(avgMs < 1, true, "API key auth exceeded 1ms target");
  });

  // 5. Ingested Event Deduplication Throughput
  test("Benchmark 5: Ingested event deduplication throughput (> 1,000 events/sec)", async () => {
    clearInMemoryEvents();
    const eventParams = {
      brandAccountId: "brand-bench-01",
      provider: "shopify",
      eventType: "purchase" as const,
      externalEventId: "ord-bench-dup-01",
      payload: { id: 1 },
    };

    // First ingestion
    await processIntegrationEvent(eventParams);

    // 1000 duplicate checks
    const iterations = 1000;
    const start = performance.now();

    for (let i = 0; i < iterations; i++) {
      const res = await processIntegrationEvent(eventParams);
      assert.strictEqual(res.isDuplicate, true);
    }

    const elapsed = performance.now() - start;
    const avgMs = elapsed / iterations;
    const opsPerSec = Math.round(1000 / avgMs);
    console.log(`[PERF BENCHMARK] Deduplication Ingestion Throughput: ${opsPerSec} ops/sec (${avgMs.toFixed(3)} ms/op)`);
    assert.strictEqual(opsPerSec > 1000, true, "Deduplication throughput below target");
  });

  // 6. SSRF URL Safety Validation
  test("Benchmark 6: SSRF URL safety check latency (< 0.5ms)", () => {
    const url = "https://www.zara.com/us/en/oxford-shirt-p03057400.html";
    const iterations = 1000;
    const start = performance.now();

    for (let i = 0; i < iterations; i++) {
      const res = validateProductUrl(url);
      assert.strictEqual(res.valid, true);
    }

    const elapsed = performance.now() - start;
    const avgMs = elapsed / iterations;
    console.log(`[PERF BENCHMARK] SSRF Validation Avg Latency: ${avgMs.toFixed(3)} ms (${Math.round(1000 / avgMs)} ops/sec)`);
    assert.strictEqual(avgMs < 0.5, true, "SSRF check exceeded 0.5ms target");
  });
});
