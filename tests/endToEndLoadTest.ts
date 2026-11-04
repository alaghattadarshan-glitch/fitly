import crypto from "node:crypto";
import {
  computeRecommendation,
  normaliseBodyMeasurements,
  normaliseGarmentMeasurements,
  EngineInput,
  RawBodyMeasurementsRow,
} from "../src/lib/sizing/recommendationEngine";
import { NormalisedGarmentMeasurements } from "../src/lib/sizing/recommendationTypes";
import { GarmentMeasurement } from "../src/types";
import { computeBrandKPIs, RecommendationSummaryItem } from "../src/lib/analytics/brandAnalyticsEngine";
import { FitFeedback } from "../src/types";
import { verifyShopifyWebhook } from "../src/lib/integrations/security/webhookVerifier";
import { validateProductUrl } from "../src/lib/products/urlSecurity";
import { DistributedRateLimiter, SharedClusterStore } from "../src/lib/security/rateLimiter";

interface LoadTestMetrics {
  environment: string;
  concurrentUsers: number;
  totalRequests: number;
  durationMs: number;
  requestsPerSecond: number;
  p50Ms: number;
  p95Ms: number;
  p99Ms: number;
  errorRatePercent: number;
  memoryHeapUsedMb: number;
  memoryRssMb: number;
}

function percentile(sortedArray: number[], p: number): number {
  if (sortedArray.length === 0) return 0;
  const index = Math.ceil((p / 100) * sortedArray.length) - 1;
  return sortedArray[Math.max(0, Math.min(index, sortedArray.length - 1))];
}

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

export async function runEndToEndLoadTest(concurrentUsers = 25, iterationsPerUser = 40): Promise<LoadTestMetrics> {
  const sharedStore = new SharedClusterStore();
  const rateLimiter = new DistributedRateLimiter(600, { store: sharedStore });
  const webhookSecret = "test_shopify_webhook_secret_key_prod_sim";

  const garmentSizes = createSyntheticGarmentSizes();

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

  const sampleFeedback: FitFeedback[] = Array.from({ length: 40 }).map((_, idx) => ({
    id: `fb-${idx}`,
    userId: `user-${idx % 25}`,
    recommendationId: `rec-${idx}`,
    productId: "prod-001",
    purchasedSize: idx % 2 === 0 ? "M" : "L",
    purchaseConfirmed: true,
    returned: idx % 4 === 0,
    exchanged: false,
    overallFit: idx % 4 === 0 ? "Too tight" : "Perfect",
    chestFit: idx % 4 === 0 ? "Too tight" : "Perfect",
    waistFit: "Perfect",
    hipFit: "Perfect",
    shoulderFit: "Perfect",
    sleeveFit: "Perfect",
    lengthFit: "Perfect",
    inseamFit: "Not applicable",
    fabricComfort: "Comfortable",
    feedbackNotes: "Simulated load test feedback",
    feedbackSource: "web_dashboard",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
  }));

  const sampleRecs: RecommendationSummaryItem[] = Array.from({ length: 50 }).map((_, idx) => ({
    id: `rec-${idx}`,
    userId: `user-${idx % 25}`,
    productId: "prod-001",
    recommendedSize: "M",
    createdAt: new Date().toISOString(),
  }));

  const latencies: number[] = [];
  let errorCount = 0;
  const startTime = Date.now();

  // Worker task representing a single user session
  async function simulateUserSession(userId: string) {
    for (let i = 0; i < iterationsPerUser; i++) {
      const stepStart = performance.now();
      try {
        // Step 1: Auth check & Rate Limiting (shared distributed store)
        const rl = await rateLimiter.checkDistributed(`user:${userId}`, 600);
        if (!rl.isAllowed) {
          throw new Error("Rate limit exceeded in load simulation");
        }

        // Step 2: Body Profile access and normalization
        const normalizedBody = normaliseBodyMeasurements(sampleMeasurements);

        // Step 3: Find My Size URL inspection & SSRF safety
        const urlValidation = validateProductUrl("https://www.zara.com/us/en/heavyweight-t-shirt-p0069.html");
        if (!urlValidation.valid) throw new Error("URL validation failed");

        // Step 4: Sizing Recommendation Calculation
        const engineInput: EngineInput = {
          productId: "prod-bench-01",
          categorySlug: "shirts",
          isProductVerified: true,
          stretchLevel: "None",
          body: normalizedBody,
          garmentSizes,
          fitPreference: "Regular",
        };
        const recommendation = computeRecommendation(engineInput);
        if (!recommendation.primaryRecommendation?.sizeLabel) throw new Error("No size recommended");

        // Step 5: Webhook Ingestion & HMAC Verification
        const payload = JSON.stringify({ event: "order/create", id: 1000 + i, order_number: `ORD-${i}` });
        const hmac = crypto.createHmac("sha256", webhookSecret).update(payload, "utf8").digest("base64");
        const webhookResult = verifyShopifyWebhook(payload, hmac, webhookSecret, String(Math.floor(Date.now() / 1000)));
        if (!webhookResult.isValid) throw new Error("Webhook verification rejected");

        // Step 6: Brand Analytics Rollup (periodic)
        if (i % 10 === 0) {
          computeBrandKPIs(sampleRecs, sampleFeedback, { minCohortThreshold: 20 });
        }

        const stepDuration = performance.now() - stepStart;
        latencies.push(stepDuration);
      } catch {
        errorCount++;
      }
    }
  }

  // Execute concurrent user workers
  const userWorkers = Array.from({ length: concurrentUsers }).map((_, idx) =>
    simulateUserSession(`virtual-shopper-${idx}`)
  );
  await Promise.all(userWorkers);

  const durationMs = Date.now() - startTime;
  const totalRequests = latencies.length + errorCount;
  latencies.sort((a, b) => a - b);

  const endMemory = process.memoryUsage();

  return {
    environment: `Node.js ${process.version} (${process.platform} ${process.arch})`,
    concurrentUsers,
    totalRequests,
    durationMs,
    requestsPerSecond: Math.round((totalRequests / (durationMs / 1000)) * 10) / 10,
    p50Ms: Math.round(percentile(latencies, 50) * 1000) / 1000,
    p95Ms: Math.round(percentile(latencies, 95) * 1000) / 1000,
    p99Ms: Math.round(percentile(latencies, 99) * 1000) / 1000,
    errorRatePercent: Math.round((errorCount / totalRequests) * 10000) / 100,
    memoryHeapUsedMb: Math.round((endMemory.heapUsed / 1024 / 1024) * 10) / 10,
    memoryRssMb: Math.round((endMemory.rss / 1024 / 1024) * 10) / 10,
  };
}

// Standalone execution entrypoint
if (process.argv[1]?.endsWith("endToEndLoadTest.ts")) {
  runEndToEndLoadTest(30, 50).then((report) => {
    console.log("=== FITLY END-TO-END LOAD BENCHMARK REPORT ===");
    console.log(JSON.stringify(report, null, 2));
  });
}
