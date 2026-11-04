import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  computeBrandKPIs,
  computeReturnsAnalytics,
  computeProductFitAnalytics,
  computeCategoryFitAnalytics,
  computeSizeFitAnalytics,
  classifyReturnReason,
  deduplicateFeedback,
  filterByDateRange,
  RecommendationSummaryItem,
} from "../src/lib/analytics/brandAnalyticsEngine";

import { generateBrandInsights } from "../src/lib/analytics/brandInsightsEngine";

import {
  FitFeedback,
  Product,
  ClothingCategory,
  BrandAnalyticsKPIs,
} from "../src/types";

// ====================================================================
// SYNTHETIC FIXTURE GENERATORS (FOR CONTROLLED UNIT TESTING ONLY)
// ====================================================================

function createSyntheticFeedback(
  overrides: Partial<FitFeedback> = {}
): FitFeedback {
  return {
    id: `fb-${Math.random().toString(36).substring(2, 9)}`,
    userId: `user-${Math.random().toString(36).substring(2, 9)}`,
    recommendationId: `rec-${Math.random().toString(36).substring(2, 9)}`,
    productId: "prod-001",
    purchasedSize: "M",
    purchaseConfirmed: true,
    returned: false,
    exchanged: false,
    overallFit: "Perfect",
    chestFit: "Perfect",
    waistFit: "Perfect",
    hipFit: "Perfect",
    shoulderFit: "Perfect",
    sleeveFit: "Perfect",
    lengthFit: "Perfect",
    inseamFit: "Not applicable",
    fabricComfort: "Comfortable",
    feedbackNotes: "True to size",
    feedbackSource: "web_dashboard",
    createdAt: "2026-11-01T10:00:00Z",
    updatedAt: "2026-11-01T10:00:00Z",
    ...overrides,
  };
}

function createSyntheticProduct(
  overrides: Partial<Product> = {}
): Product {
  return {
    id: "prod-001",
    brandId: "brand-zara",
    categoryId: "cat-tops",
    productName: "Signature Crewneck Tee",
    productSlug: "signature-crewneck-tee",
    productUrl: "https://www.zara.com/sample-tee",
    productImageUrl: null,
    productCode: "ZR-TEE-01",
    genderCategory: "menswear",
    fitType: "Regular",
    fabricComposition: { cotton: 100 },
    stretchLevel: "Low",
    productDescription: "Standard jersey tee",
    dataSource: "Official",
    verificationStatus: "verified",
    isActive: true,
    createdAt: "2026-11-01T00:00:00Z",
    updatedAt: "2026-11-01T00:00:00Z",
    ...overrides,
  };
}

function createSyntheticCategory(
  overrides: Partial<ClothingCategory> = {}
): ClothingCategory {
  return {
    id: "cat-tops",
    name: "T-Shirts",
    slug: "t-shirts",
    parentCategoryId: null,
    description: "Knit tops",
    createdAt: "2026-11-01T00:00:00Z",
    ...overrides,
  };
}

// ====================================================================
// TEST SUITE: STAGE 9 BRAND ANALYTICS & RETURNS INTELLIGENCE
// ====================================================================

describe("FITLY Stage 9: Brand Analytics & Returns Reduction Intelligence QA Test Suite", () => {
  it("1. Correctly calculates overall fit satisfaction rate", () => {
    // 25 distinct users (above privacy threshold of 20)
    // 20 positive fits (15 Perfect, 3 Slightly tight, 2 Slightly loose), 5 negative (Too tight)
    const feedbackList = [
      ...Array.from({ length: 15 }, (_, i) =>
        createSyntheticFeedback({ userId: `user-${i}`, overallFit: "Perfect" })
      ),
      ...Array.from({ length: 3 }, (_, i) =>
        createSyntheticFeedback({ userId: `user-${i + 15}`, overallFit: "Slightly tight" })
      ),
      ...Array.from({ length: 2 }, (_, i) =>
        createSyntheticFeedback({ userId: `user-${i + 18}`, overallFit: "Slightly loose" })
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        createSyntheticFeedback({ userId: `user-${i + 20}`, overallFit: "Too tight" })
      ),
    ];

    const kpis = computeBrandKPIs([], feedbackList, { minCohortThreshold: 20 });
    // 20 positive out of 25 = 80.0%
    assert.equal(kpis.overallSatisfactionRate, 80.0);
    assert.equal(kpis.distinctShopperCohortSize, 25);
    assert.equal(kpis.isPrivacySuppressed, false);
  });

  it("2. Accurately calculates fit-related return rate using confirmed purchases as denominator (never total recommendations)", () => {
    // 1000 recommendations generated
    const recs: RecommendationSummaryItem[] = Array.from({ length: 1000 }, (_, i) => ({
      id: `rec-${i}`,
      userId: `user-rec-${i}`,
      productId: "prod-001",
      recommendedSize: "M",
      createdAt: "2026-11-01T10:00:00Z",
    }));

    // 25 confirmed deliveries with known outcomes, of which 5 are fit-related returns
    const feedbackList = [
      ...Array.from({ length: 20 }, (_, i) =>
        createSyntheticFeedback({
          userId: `shopper-${i}`,
          purchaseConfirmed: true,
          returned: false,
          overallFit: "Perfect",
        })
      ),
      ...Array.from({ length: 5 }, (_, i) =>
        createSyntheticFeedback({
          userId: `shopper-${i + 20}`,
          purchaseConfirmed: true,
          returned: true,
          overallFit: "Too tight",
        })
      ),
    ];

    const kpis = computeBrandKPIs(recs, feedbackList, { minCohortThreshold: 20 });

    // 5 returns out of 25 confirmed outcomes = 20.0%
    // MUST NOT divide 5 by 1000 (which would falsely report 0.5%)
    assert.equal(kpis.totalRecommendations, 1000);
    assert.equal(kpis.confirmedPurchases, 25);
    assert.equal(kpis.reportedReturns, 5);
    assert.equal(kpis.fitRelatedReturnRate, 20.0);
  });

  it("3. Classifies returns taxonomy and handles unknown or non-fit return reasons correctly", () => {
    const itemPerfectReturned = createSyntheticFeedback({
      returned: true,
      overallFit: "Perfect",
    });
    const itemShoulderReturned = createSyntheticFeedback({
      returned: true,
      overallFit: "Too tight",
      shoulderFit: "Too tight",
    });
    const itemLengthReturned = createSyntheticFeedback({
      returned: true,
      overallFit: "Too loose",
      lengthFit: "Too loose",
    });
    const itemUnsureReturned = createSyntheticFeedback({
      returned: true,
      overallFit: "Unsure",
      chestFit: "Unsure",
    });

    assert.equal(classifyReturnReason(itemPerfectReturned), "non_fit_related");
    assert.equal(classifyReturnReason(itemShoulderReturned), "shoulder_mismatch");
    assert.equal(classifyReturnReason(itemLengthReturned), "incorrect_length");
    assert.equal(classifyReturnReason(itemUnsureReturned), "unknown_reason");
  });

  it("4. Deduplicates multiple feedback submissions from the same user for the same recommendation", () => {
    const olderFeedback = createSyntheticFeedback({
      userId: "user-alpha",
      recommendationId: "rec-common-1",
      overallFit: "Too tight",
      createdAt: "2026-11-01T08:00:00Z",
    });
    const newerFeedback = createSyntheticFeedback({
      userId: "user-alpha",
      recommendationId: "rec-common-1",
      overallFit: "Perfect",
      createdAt: "2026-11-02T10:00:00Z",
    });

    const deduped = deduplicateFeedback([olderFeedback, newerFeedback]);
    assert.equal(deduped.length, 1);
    assert.equal(deduped[0].overallFit, "Perfect");
  });

  it("5. Strictly filters unconfirmed purchases from delivery outcome metrics", () => {
    const feedbackList = [
      createSyntheticFeedback({
        userId: "user-1",
        purchaseConfirmed: false,
        returned: true,
        overallFit: "Too tight",
      }),
      createSyntheticFeedback({
        userId: "user-2",
        purchaseConfirmed: true,
        returned: false,
        overallFit: "Perfect",
      }),
    ];

    const kpis = computeBrandKPIs([], feedbackList, { minCohortThreshold: 1 });
    assert.equal(kpis.confirmedPurchases, 1);
  });

  it("6. Size-level aggregation tallies complaint distribution accurately across size grades", () => {
    const feedbackList = [
      createSyntheticFeedback({ userId: "u1", purchasedSize: "S", overallFit: "Too tight" }),
      createSyntheticFeedback({ userId: "u2", purchasedSize: "S", overallFit: "Too tight" }),
      createSyntheticFeedback({ userId: "u3", purchasedSize: "M", overallFit: "Perfect" }),
      createSyntheticFeedback({ userId: "u4", purchasedSize: "L", overallFit: "Too loose" }),
    ];

    const sizeData = computeSizeFitAnalytics(feedbackList, { minCohortThreshold: 1 });
    const sizeS = sizeData.find((s) => s.sizeLabel === "S");
    const sizeM = sizeData.find((s) => s.sizeLabel === "M");
    const sizeL = sizeData.find((s) => s.sizeLabel === "L");

    assert.equal(sizeS?.tightCount, 2);
    assert.equal(sizeM?.perfectCount, 1);
    assert.equal(sizeL?.looseCount, 1);
  });

  it("7. Product-level aggregation computes individual product returns and top complaint signals", () => {
    const prodA = createSyntheticProduct({ id: "prod-A", productName: "Woven Blazer" });
    const prodB = createSyntheticProduct({ id: "prod-B", productName: "Slim Jeans" });

    const feedbackList = [
      createSyntheticFeedback({
        userId: "u1",
        productId: "prod-A",
        purchaseConfirmed: true,
        returned: true,
        shoulderFit: "Too tight",
        overallFit: "Too tight",
      }),
      createSyntheticFeedback({
        userId: "u2",
        productId: "prod-A",
        purchaseConfirmed: true,
        returned: true,
        shoulderFit: "Too tight",
        overallFit: "Too tight",
      }),
      createSyntheticFeedback({
        userId: "u3",
        productId: "prod-A",
        purchaseConfirmed: true,
        returned: false,
        shoulderFit: "Slightly tight",
        overallFit: "Perfect",
      }),
    ];

    const items = computeProductFitAnalytics([prodA, prodB], [], feedbackList, {
      minCohortThreshold: 1,
    });
    const analyticsA = items.find((i) => i.productId === "prod-A");

    assert.equal(analyticsA?.feedbackCount, 3);
    assert.equal(analyticsA?.topTightDimension, "Shoulders");
    assert.equal(analyticsA?.returnRate, 66.7);
  });

  it("8. Category-level aggregation groups product performance under correct category", () => {
    const cat = createSyntheticCategory({ id: "cat-1", name: "Shirts" });
    const prod = createSyntheticProduct({ id: "p1", categoryId: "cat-1" });

    const feedbackList = [
      createSyntheticFeedback({ userId: "u1", productId: "p1", overallFit: "Perfect" }),
      createSyntheticFeedback({ userId: "u2", productId: "p1", overallFit: "Perfect" }),
    ];

    const catAnalytics = computeCategoryFitAnalytics([cat], [prod], [], feedbackList, {
      minCohortThreshold: 1,
    });

    assert.equal(catAnalytics[0].feedbackCount, 2);
    assert.equal(catAnalytics[0].satisfactionRate, 100);
  });

  it("9. Accurately applies time-period date filtering", () => {
    const items = [
      { id: "1", createdAt: "2026-10-01T00:00:00Z" },
      { id: "2", createdAt: "2026-10-15T00:00:00Z" },
      { id: "3", createdAt: "2026-11-01T00:00:00Z" },
    ];

    const filtered = filterByDateRange(items, "2026-10-10", "2026-10-20");
    assert.equal(filtered.length, 1);
    assert.equal(filtered[0].id, "2");
  });

  it("10. Suppresses rates when cohort is smaller than minimum threshold (< 20 customers)", () => {
    // Only 3 distinct customers
    const feedbackList = [
      createSyntheticFeedback({ userId: "u1", overallFit: "Perfect" }),
      createSyntheticFeedback({ userId: "u2", overallFit: "Too tight" }),
      createSyntheticFeedback({ userId: "u3", overallFit: "Too loose" }),
    ];

    const kpis = computeBrandKPIs([], feedbackList, { minCohortThreshold: 20 });
    assert.equal(kpis.distinctShopperCohortSize, 3);
    assert.equal(kpis.isPrivacySuppressed, true);
    assert.equal(kpis.overallSatisfactionRate, null);
    assert.equal(kpis.fitRelatedReturnRate, null);
    assert.ok(kpis.dataLimitationsNotice?.includes("below the minimum privacy threshold"));
  });

  it("11. Filter combination privacy protection: ensures small filtered subgroups suppress sensitive rates", () => {
    const prod = createSyntheticProduct({ id: "prod-narrow" });
    // Single customer feedback for this narrow product filter
    const feedbackList = [
      createSyntheticFeedback({ userId: "u-isolated", productId: "prod-narrow", overallFit: "Too tight" }),
    ];

    const items = computeProductFitAnalytics([prod], [], feedbackList, { minCohortThreshold: 20 });
    assert.equal(items[0].isPrivacySuppressed, true);
    assert.equal(items[0].satisfactionRate, null);
    assert.equal(items[0].returnRate, null);
  });

  it("12. Dimension complaint distribution aggregates anatomical tightness and looseness counts", () => {
    const feedbackList = [
      createSyntheticFeedback({ userId: "u1", chestFit: "Too tight", lengthFit: "Too loose" }),
      createSyntheticFeedback({ userId: "u2", chestFit: "Slightly tight", lengthFit: "Perfect" }),
      createSyntheticFeedback({ userId: "u3", chestFit: "Perfect", lengthFit: "Too loose" }),
    ];

    const returnsAnalysis = computeReturnsAnalytics(feedbackList, { minCohortThreshold: 1 });
    const chest = returnsAnalysis.dimensionDiscrepancies.find((d) => d.dimension === "Chest");
    const length = returnsAnalysis.dimensionDiscrepancies.find((d) => d.dimension === "Garment Length");

    assert.equal(chest?.tightCount, 2);
    assert.equal(chest?.looseCount, 0);
    assert.equal(length?.tightCount, 0);
    assert.equal(length?.looseCount, 2);
  });

  it("13. Generates high-return alert insight when return rate exceeds 15% with adequate sample", () => {
    const mockKpis: BrandAnalyticsKPIs = {
      totalRecommendations: 500,
      totalFeedbackSubmissions: 40,
      confirmedPurchases: 30,
      reportedReturns: 6,
      reportedExchanges: 0,
      overallSatisfactionRate: 75.0,
      fitRelatedReturnRate: 20.0,
      fitRelatedExchangeRate: 0,
      feedbackResponseRate: 8.0,
      distinctShopperCohortSize: 30,
      isPrivacySuppressed: false,
    };

    const insights = generateBrandInsights(
      mockKpis,
      [],
      [],
      {
        totalReturns: 6,
        fitRelatedReturns: 6,
        nonFitRelatedReturns: 0,
        unknownReasonReturns: 0,
        fitRelatedExchanges: 0,
        reasonDistribution: {
          too_small: 6,
          too_large: 0,
          too_tight: 0,
          too_loose: 0,
          incorrect_length: 0,
          shoulder_mismatch: 0,
          unexpected_garment_fit: 0,
          fabric_comfort: 0,
          non_fit_related: 0,
          unknown_reason: 0,
        },
        dimensionDiscrepancies: [],
        isPrivacySuppressed: false,
      }
    );

    const alert = insights.find((i) => i.id === "insight-high-return-rate");
    assert.ok(alert);
    assert.equal(alert.confidenceLevel, "high");
    assert.ok(alert.suggestedAction.includes("Audit sizing charts"));
  });

  it("14. Generates shoulder mismatch pattern alert when shoulder complaints dominate", () => {
    const mockKpis: BrandAnalyticsKPIs = {
      totalRecommendations: 100,
      totalFeedbackSubmissions: 25,
      confirmedPurchases: 20,
      reportedReturns: 8,
      reportedExchanges: 0,
      overallSatisfactionRate: 70.0,
      fitRelatedReturnRate: 10.0,
      fitRelatedExchangeRate: 0,
      feedbackResponseRate: 25.0,
      distinctShopperCohortSize: 22,
      isPrivacySuppressed: false,
    };

    const returnsData = {
      totalReturns: 8,
      fitRelatedReturns: 8,
      nonFitRelatedReturns: 0,
      unknownReasonReturns: 0,
      fitRelatedExchanges: 0,
      reasonDistribution: {
        too_small: 1,
        too_large: 0,
        too_tight: 0,
        too_loose: 0,
        incorrect_length: 0,
        shoulder_mismatch: 7, // 7 out of 8 (87.5%)
        unexpected_garment_fit: 0,
        fabric_comfort: 0,
        non_fit_related: 0,
        unknown_reason: 0,
      },
      dimensionDiscrepancies: [],
      isPrivacySuppressed: false,
    };

    const insights = generateBrandInsights(mockKpis, [], [], returnsData);
    const shoulderInsight = insights.find((i) => i.id === "insight-shoulder-grading");

    assert.ok(shoulderInsight);
    assert.ok(shoulderInsight.supportingMetric.includes("shoulder"));
  });

  it("15. Flags cohort sample hygiene insight when active shoppers are below target (N < 20)", () => {
    const mockKpis: BrandAnalyticsKPIs = {
      totalRecommendations: 50,
      totalFeedbackSubmissions: 12,
      confirmedPurchases: 10,
      reportedReturns: 1,
      reportedExchanges: 0,
      overallSatisfactionRate: null,
      fitRelatedReturnRate: null,
      fitRelatedExchangeRate: null,
      feedbackResponseRate: 24.0,
      distinctShopperCohortSize: 10,
      isPrivacySuppressed: true,
    };

    const insights = generateBrandInsights(mockKpis, [], [], {
      totalReturns: 1,
      fitRelatedReturns: 1,
      nonFitRelatedReturns: 0,
      unknownReasonReturns: 0,
      fitRelatedExchanges: 0,
      reasonDistribution: {
        too_small: 1,
        too_large: 0,
        too_tight: 0,
        too_loose: 0,
        incorrect_length: 0,
        shoulder_mismatch: 0,
        unexpected_garment_fit: 0,
        fabric_comfort: 0,
        non_fit_related: 0,
        unknown_reason: 0,
      },
      dimensionDiscrepancies: [],
      isPrivacySuppressed: true,
    });

    const hygiene = insights.find((i) => i.id === "insight-cohort-hygiene");
    assert.ok(hygiene);
    assert.equal(hygiene.confidenceLevel, "low");
  });

  it("16. Gracefully handles completely empty datasets without throwing or fabricating values", () => {
    const kpis = computeBrandKPIs([], [], { minCohortThreshold: 20 });
    assert.equal(kpis.totalRecommendations, 0);
    assert.equal(kpis.totalFeedbackSubmissions, 0);
    assert.equal(kpis.confirmedPurchases, 0);
    assert.equal(kpis.overallSatisfactionRate, null);
    assert.equal(kpis.fitRelatedReturnRate, null);
    assert.equal(kpis.distinctShopperCohortSize, 0);

    const returnsAnalysis = computeReturnsAnalytics([]);
    assert.equal(returnsAnalysis.totalReturns, 0);
  });

  it("17. Conflicting feedback across shoppers dampens dominant signal without crashing", () => {
    const feedbackList = [
      createSyntheticFeedback({ userId: "u1", overallFit: "Too tight", chestFit: "Too tight" }),
      createSyntheticFeedback({ userId: "u2", overallFit: "Too loose", chestFit: "Too loose" }),
    ];

    const kpis = computeBrandKPIs([], feedbackList, { minCohortThreshold: 1 });
    // 0 out of 2 are positive (neither tight nor loose is positive)
    assert.equal(kpis.overallSatisfactionRate, 0);
  });

  it("18. Does not fabricate customer body measurements or customer names in aggregate payloads", () => {
    const prod = createSyntheticProduct();
    const feedbackList = [
      createSyntheticFeedback({
        userId: "secret-user-123",
        feedbackNotes: "Loved it",
        overallFit: "Perfect",
      }),
    ];

    const items = computeProductFitAnalytics([prod], [], feedbackList, { minCohortThreshold: 1 });
    const serialized = JSON.stringify(items);

    // Verify customer's raw ID, email, or body profile are not present in product analytics item
    assert.equal(serialized.includes("secret-user-123"), false);
    assert.equal(serialized.includes("Loved it"), false);
  });

  it("19. Exchanges are distinguished from returns and accounted in exchange rate", () => {
    const feedbackList = [
      createSyntheticFeedback({
        userId: "u1",
        purchaseConfirmed: true,
        returned: false,
        exchanged: true,
        overallFit: "Too tight",
      }),
      createSyntheticFeedback({
        userId: "u2",
        purchaseConfirmed: true,
        returned: false,
        exchanged: false,
        overallFit: "Perfect",
      }),
    ];

    const kpis = computeBrandKPIs([], feedbackList, { minCohortThreshold: 1 });
    assert.equal(kpis.reportedReturns, 0);
    assert.equal(kpis.reportedExchanges, 1);
    assert.equal(kpis.fitRelatedExchangeRate, 50.0);
  });

  it("20. Analytics calculations are strictly deterministic across multiple runs", () => {
    const feedbackList = Array.from({ length: 30 }, (_, i) =>
      createSyntheticFeedback({
        userId: `user-det-${i}`,
        overallFit: i % 2 === 0 ? "Perfect" : "Too tight",
        purchaseConfirmed: true,
      })
    );

    const run1 = computeBrandKPIs([], feedbackList, { minCohortThreshold: 20 });
    const run2 = computeBrandKPIs([], feedbackList, { minCohortThreshold: 20 });

    assert.deepEqual(run1, run2);
  });
});

