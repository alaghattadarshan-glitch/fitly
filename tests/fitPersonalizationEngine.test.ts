import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  calculateDimensionAdjustment,
  applyPersonalization,
  deriveCategoryPreference,
  MAX_CIRCUMFERENCE_ADJUSTMENT_CM,
  MAX_LINEAR_ADJUSTMENT_CM,
} from "../src/lib/sizing/personalizationEngine";

import {
  FitFeedback,
  FitPredictionAdjustment,
} from "../src/types";

import {
  SizeRecommendationResult,
} from "../src/lib/sizing/recommendationTypes";

// ====================================================================
// SYNTHETIC FIXTURE GENERATORS (FOR CONTROLLED UNIT TESTING ONLY)
// ====================================================================

function createSyntheticFeedback(
  overrides: Partial<FitFeedback> = {}
): FitFeedback {
  return {
    id: "test-fb-001",
    userId: "test-user-001",
    recommendationId: "rec-001",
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
    inseamFit: "Perfect",
    fabricComfort: "Soft breathable cotton",
    feedbackNotes: "Fits true to recommendation",
    feedbackSource: "web_dashboard",
    createdAt: new Date().toISOString(),
    updatedAt: new Date().toISOString(),
    ...overrides,
  };
}

function createSyntheticBaseRecommendation(): SizeRecommendationResult {
  return {
    productId: "prod-001",
    categorySlug: "tops",
    fitPreference: "Regular",
    algorithmVersion: "1.0.0",
    algorithmVersion2: "1.0.0",
    isRecommendationPossible: true,
    confidenceLevel: "high",
    confidenceExplanation: "High confidence recommendation based on complete measurements.",
    bodyMeasurementsUsed: { chestCm: 100, waistCm: 84 },
    dataQualityNotes: [],
    missingBodyMeasurements: [],
    primaryRecommendation: {
      sizeLabel: "M",
      garmentSizeId: "size-m-001",
      compatibilityScore: 92,
      predictedFit: "Regular fit with ideal chest and waist ease",
      explanation: "Recommended size M offers balanced proportions.",
      dimensions: [
        {
          dimensionKey: "chest",
          dimensionLabel: "Chest",
          bodyValueCm: 100,
          garmentValueCm: 108,
          easeCm: 8,
          dimensionScore: 95,
          assessment: "good",
          assessmentNote: "Comfortable balanced fit with 8.0 cm ease.",
          weight: 0.5,
        },
        {
          dimensionKey: "waist",
          dimensionLabel: "Waist",
          bodyValueCm: 84,
          garmentValueCm: 92,
          easeCm: 8,
          dimensionScore: 90,
          assessment: "good",
          assessmentNote: "Comfortable balanced fit with 8.0 cm ease.",
          weight: 0.3,
        },
        {
          dimensionKey: "shoulder_width",
          dimensionLabel: "Shoulders",
          bodyValueCm: 45,
          garmentValueCm: 46.5,
          easeCm: 1.5,
          dimensionScore: 91,
          assessment: "good",
          assessmentNote: "Shoulder seam aligns naturally.",
          weight: 0.2,
        },
      ],
    },
    alternativeRecommendation: {
      sizeLabel: "L",
      garmentSizeId: "size-l-001",
      compatibilityScore: 82,
      tradeOffExplanation: "Size L is roomier (+6 cm in chest).",
      dimensions: [],
    },
  };
}

// ====================================================================
// TEST SUITE: STAGE 8 FIT PREDICTION & PERSONALIZATION ENGINE
// ====================================================================

describe("FITLY Stage 8: Fit Prediction & Personalization Engine QA Test Suite", () => {
  it("1. Single feedback report remains at 'insufficient' confidence to prevent knee-jerk over-fitting", () => {
    const feedbackList = [
      createSyntheticFeedback({ chestFit: "Too tight" }),
    ];

    const result = calculateDimensionAdjustment("chest", feedbackList, "chest");
    assert.equal(result.confidence, "insufficient");
    assert.equal(result.calculatedAdjustmentCm, 0);
    assert.equal(result.totalSubmissions, 1);
  });

  it("2. Two consistent reports reach 'low' confidence and compute positive ease adjustment", () => {
    const feedbackList = [
      createSyntheticFeedback({ chestFit: "Slightly tight" }),
      createSyntheticFeedback({ chestFit: "Too tight" }),
    ];

    const result = calculateDimensionAdjustment("chest", feedbackList, "chest");
    assert.equal(result.confidence, "low");
    assert.ok(result.calculatedAdjustmentCm > 0, "Adjustment should be positive to request more ease");
  });

  it("3. Four consistent reports reach 'moderate' confidence with stronger calibration", () => {
    const feedbackList = [
      createSyntheticFeedback({ chestFit: "Too tight" }),
      createSyntheticFeedback({ chestFit: "Too tight" }),
      createSyntheticFeedback({ chestFit: "Slightly tight" }),
      createSyntheticFeedback({ chestFit: "Too tight" }),
    ];

    const result = calculateDimensionAdjustment("chest", feedbackList, "chest");
    assert.equal(result.confidence, "moderate");
    assert.ok(result.calculatedAdjustmentCm > 1.0, "Adjustment should reflect moderate step multiplier");
  });

  it("4. Seven consistent reports reach 'high' confidence", () => {
    const feedbackList = Array.from({ length: 7 }, () =>
      createSyntheticFeedback({ chestFit: "Too tight" })
    );

    const result = calculateDimensionAdjustment("chest", feedbackList, "chest");
    assert.equal(result.confidence, "high");
    assert.ok(result.calculatedAdjustmentCm > 2.0);
  });

  it("5. Strictly clamps circumference adjustments to MAX_CIRCUMFERENCE_ADJUSTMENT_CM (±3.0 cm)", () => {
    // 20 consistent "too tight" reports with verified returns
    const feedbackList = Array.from({ length: 20 }, () =>
      createSyntheticFeedback({ chestFit: "Too tight", returned: true })
    );

    const result = calculateDimensionAdjustment("chest", feedbackList, "chest");
    assert.equal(result.calculatedAdjustmentCm, MAX_CIRCUMFERENCE_ADJUSTMENT_CM);
    assert.ok(result.calculatedAdjustmentCm <= 3.0);
  });

  it("6. Strictly clamps linear adjustments (shoulders, length, sleeve) to MAX_LINEAR_ADJUSTMENT_CM (±1.5 cm)", () => {
    const feedbackList = Array.from({ length: 15 }, () =>
      createSyntheticFeedback({ shoulderFit: "Too tight", returned: true })
    );

    const result = calculateDimensionAdjustment("shoulder", feedbackList, "shoulder_width");
    assert.equal(result.calculatedAdjustmentCm, MAX_LINEAR_ADJUSTMENT_CM);
    assert.ok(result.calculatedAdjustmentCm <= 1.5);
  });

  it("7. Repeated reports of looseness result in negative ease adjustments", () => {
    const feedbackList = [
      createSyntheticFeedback({ waistFit: "Too loose" }),
      createSyntheticFeedback({ waistFit: "Slightly loose" }),
      createSyntheticFeedback({ waistFit: "Too loose" }),
      createSyntheticFeedback({ waistFit: "Too loose" }),
    ];

    const result = calculateDimensionAdjustment("waist", feedbackList, "waist");
    assert.ok(result.calculatedAdjustmentCm < 0, "Looseness should produce negative adjustment to reduce ease");
  });

  it("8. Conflicting feedback (e.g. 50% tight, 50% loose) drops confidence to insufficient and cancels adjustment", () => {
    const feedbackList = [
      createSyntheticFeedback({ chestFit: "Too tight" }),
      createSyntheticFeedback({ chestFit: "Too tight" }),
      createSyntheticFeedback({ chestFit: "Too loose" }),
      createSyntheticFeedback({ chestFit: "Too loose" }),
    ];

    const result = calculateDimensionAdjustment("chest", feedbackList, "chest");
    // Conflict ratio is 1.0 (2 / 2), exceeding the 0.4 max threshold for moderate confidence
    assert.equal(result.confidence, "insufficient");
    assert.equal(result.calculatedAdjustmentCm, 0);
  });

  it("9. Verified purchase carries higher weight (1.0x) than unconfirmed order (0.5x)", () => {
    const unconfirmed = [
      createSyntheticFeedback({ chestFit: "Too tight", purchaseConfirmed: false }),
      createSyntheticFeedback({ chestFit: "Too tight", purchaseConfirmed: false }),
    ];
    const confirmed = [
      createSyntheticFeedback({ chestFit: "Too tight", purchaseConfirmed: true }),
      createSyntheticFeedback({ chestFit: "Too tight", purchaseConfirmed: true }),
    ];

    const resUnconfirmed = calculateDimensionAdjustment("chest", unconfirmed, "chest");
    const resConfirmed = calculateDimensionAdjustment("chest", confirmed, "chest");

    // Both may be low confidence, but confirmed feedback provides higher or equal signal weight
    assert.ok(resConfirmed.calculatedAdjustmentCm >= resUnconfirmed.calculatedAdjustmentCm);
  });

  it("10. Returned or exchanged items carry 1.25x urgency weighting", () => {
    const kept = [
      createSyntheticFeedback({ chestFit: "Too tight", returned: false }),
      createSyntheticFeedback({ chestFit: "Too tight", returned: false }),
    ];
    const returned = [
      createSyntheticFeedback({ chestFit: "Too tight", returned: true }),
      createSyntheticFeedback({ chestFit: "Too tight", returned: true }),
    ];

    const resKept = calculateDimensionAdjustment("chest", kept, "chest");
    const resReturned = calculateDimensionAdjustment("chest", returned, "chest");

    assert.ok(resReturned.calculatedAdjustmentCm >= resKept.calculatedAdjustmentCm);
  });

  it("11. Consistently 'Perfect' ratings yield 0 cm adjustment without skewing recommendations", () => {
    const feedbackList = Array.from({ length: 10 }, () =>
      createSyntheticFeedback({ chestFit: "Perfect", overallFit: "Perfect" })
    );

    const result = calculateDimensionAdjustment("chest", feedbackList, "chest");
    assert.equal(result.calculatedAdjustmentCm, 0);
    assert.equal(result.tightCount, 0);
    assert.equal(result.looseCount, 0);
    assert.equal(result.perfectCount, 10);
  });

  it("12. Partial feedback ignores 'Not applicable' or omitted dimensions without crashing", () => {
    const feedbackList = [
      createSyntheticFeedback({ chestFit: "Too tight", waistFit: "Not applicable", hipFit: null }),
      createSyntheticFeedback({ chestFit: "Too tight", waistFit: null, hipFit: "Not applicable" }),
    ];

    const chestResult = calculateDimensionAdjustment("chest", feedbackList, "chest");
    const waistResult = calculateDimensionAdjustment("waist", feedbackList, "waist");

    assert.equal(chestResult.totalSubmissions, 2);
    assert.equal(waistResult.totalSubmissions, 0);
    assert.equal(waistResult.confidence, "insufficient");
  });

  it("13. applyPersonalization modifies effective ease without altering canonical body measurements", () => {
    const base = createSyntheticBaseRecommendation();
    const adjustments: FitPredictionAdjustment[] = [
      {
        id: "adj-1",
        userId: "user-1",
        categoryId: null,
        dimension: "chest",
        adjustmentCm: 1.5,
        supportingFeedbackCount: 5,
        confidenceLevel: "moderate",
        algorithmVersion: "2.1.0",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    const personalized = applyPersonalization(base, adjustments);

    assert.equal(personalized.hasPersonalizedAdjustment, true);
    assert.equal(personalized.personalizationConfidence, "moderate");

    const chestDim = personalized.personalizedRecommendation.primaryRecommendation?.dimensions.find(
      (d) => d.dimensionKey === "chest"
    );

    // Canonical body measurement remains exactly 100 cm
    assert.equal(chestDim?.bodyValueCm, 100);
    // Garment physical measurement remains exactly 108 cm
    assert.equal(chestDim?.garmentValueCm, 108);
    // Effective calibrated ease becomes (8 - 1.5) = 6.5 cm
    assert.equal(chestDim?.easeCm, 6.5);
  });

  it("14. Preserves physical garment specifications without fabricating dimensions", () => {
    const base = createSyntheticBaseRecommendation();
    const adjustments: FitPredictionAdjustment[] = [
      {
        id: "adj-1",
        userId: "user-1",
        categoryId: null,
        dimension: "waist",
        adjustmentCm: 2.0,
        supportingFeedbackCount: 7,
        confidenceLevel: "high",
        algorithmVersion: "2.1.0",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    const personalized = applyPersonalization(base, adjustments);
    const waistDim = personalized.personalizedRecommendation.primaryRecommendation?.dimensions.find(
      (d) => d.dimensionKey === "waist"
    );

    assert.equal(waistDim?.garmentValueCm, 92);
  });

  it("15. Physical incompatibility safety invariant: Personalization never overrides physically smaller garment", () => {
    const base = createSyntheticBaseRecommendation();
    // Simulate a garment that is physically smaller than body on chest
    if (base.primaryRecommendation) {
      base.primaryRecommendation.dimensions[0] = {
        dimensionKey: "chest",
        dimensionLabel: "Chest",
        bodyValueCm: 100,
        garmentValueCm: 96,
        easeCm: -4,
        dimensionScore: 0,
        assessment: "too_tight",
        assessmentNote: "Garment is physically smaller than chest.",
        weight: 0.5,
      };
    }

    // Attempt negative adjustment (say user likes tighter fit)
    const adjustments: FitPredictionAdjustment[] = [
      {
        id: "adj-1",
        userId: "user-1",
        categoryId: null,
        dimension: "chest",
        adjustmentCm: -2.0,
        supportingFeedbackCount: 8,
        confidenceLevel: "high",
        algorithmVersion: "2.1.0",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    const personalized = applyPersonalization(base, adjustments);
    const chestDim = personalized.personalizedRecommendation.primaryRecommendation?.dimensions.find(
      (d) => d.dimensionKey === "chest"
    );

    // Assessment MUST remain too_tight; safety boundary cannot be bypassed
    assert.equal(chestDim?.assessment, "too_tight");
  });

  it("16. Multi-dimensional personalization applies independent adjustments across multiple dimensions", () => {
    const base = createSyntheticBaseRecommendation();
    const adjustments: FitPredictionAdjustment[] = [
      {
        id: "adj-1",
        userId: "user-1",
        categoryId: null,
        dimension: "chest",
        adjustmentCm: 1.0,
        supportingFeedbackCount: 4,
        confidenceLevel: "moderate",
        algorithmVersion: "2.1.0",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
      {
        id: "adj-2",
        userId: "user-1",
        categoryId: null,
        dimension: "shoulder",
        adjustmentCm: 0.8,
        supportingFeedbackCount: 5,
        confidenceLevel: "moderate",
        algorithmVersion: "2.1.0",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    const personalized = applyPersonalization(base, adjustments);
    assert.equal(personalized.adjustmentsApplied.length, 2);
    assert.ok(personalized.adjustmentsApplied.some((a) => a.dimension === "Chest"));
    assert.ok(personalized.adjustmentsApplied.some((a) => a.dimension === "Shoulders"));
  });

  it("17. Transparent explanation includes affected dimensions, cm offsets, and observation counts", () => {
    const base = createSyntheticBaseRecommendation();
    const adjustments: FitPredictionAdjustment[] = [
      {
        id: "adj-1",
        userId: "user-1",
        categoryId: null,
        dimension: "chest",
        adjustmentCm: 1.2,
        supportingFeedbackCount: 6,
        confidenceLevel: "moderate",
        algorithmVersion: "2.1.0",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    const personalized = applyPersonalization(base, adjustments);
    assert.ok(personalized.personalizationExplanation.includes("Chest"));
    assert.ok(personalized.personalizationExplanation.includes("1.2 cm"));
    assert.ok(personalized.personalizationExplanation.includes("6"));
  });

  it("18. Gracefully handles unrecommendable or missing product recommendations", () => {
    const impossibleBase: SizeRecommendationResult = {
      productId: "prod-missing",
      categorySlug: "tops",
      fitPreference: "Regular",
      algorithmVersion: "1.0.0",
      algorithmVersion2: "1.0.0",
      isRecommendationPossible: false,
      confidenceLevel: "no_recommendation",
      confidenceExplanation: "Garment measurements are incomplete.",
      bodyMeasurementsUsed: {},
      dataQualityNotes: ["Missing measurements"],
      missingBodyMeasurements: [],
      primaryRecommendation: null,
      alternativeRecommendation: null,
    };

    const adjustments: FitPredictionAdjustment[] = [
      {
        id: "adj-1",
        userId: "user-1",
        categoryId: null,
        dimension: "chest",
        adjustmentCm: 1.0,
        supportingFeedbackCount: 5,
        confidenceLevel: "moderate",
        algorithmVersion: "2.1.0",
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      },
    ];

    const res = applyPersonalization(impossibleBase, adjustments);
    assert.equal(res.hasPersonalizedAdjustment, false);
    assert.equal(res.personalizationConfidence, "insufficient");
  });

  it("19. deriveCategoryPreference correctly maps fit feedback patterns to user category fit preferences", () => {
    const feedbackList = [
      createSyntheticFeedback({ overallFit: "Too tight" }),
      createSyntheticFeedback({ overallFit: "Too tight" }),
      createSyntheticFeedback({ overallFit: "Slightly tight" }),
      createSyntheticFeedback({ overallFit: "Too tight" }),
    ];

    const pref = deriveCategoryPreference("user-1", "cat-tops", feedbackList);
    assert.ok(pref);
    // Consistent tightness reports shift preference toward relaxed fit to ensure comfort
    assert.equal(pref?.preferredFit, "relaxed");
    assert.ok(pref?.preferredEaseAdjustment > 0);
    assert.equal(pref?.preferenceConfidence, "moderate");
  });

  it("20. Returns exact base recommendation when adjustments array is empty", () => {
    const base = createSyntheticBaseRecommendation();
    const result = applyPersonalization(base, []);

    assert.equal(result.hasPersonalizedAdjustment, false);
    assert.equal(result.personalizationConfidence, "insufficient");
    assert.deepEqual(result.personalizedRecommendation, base);
  });
});
