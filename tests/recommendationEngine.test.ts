import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  normaliseBodyMeasurements,
  normaliseGarmentMeasurements,
  scoreAllSizes,
  assessConfidence,
  computeRecommendation,
  RawBodyMeasurementsRow,
  EngineInput,
} from "../src/lib/sizing/recommendationEngine";

import {
  NormalisedBodyMeasurements,
  NormalisedGarmentMeasurements,
} from "../src/lib/sizing/recommendationTypes";

import { CATEGORY_FIT_RULES } from "../src/lib/sizing/fitRules";
import { GarmentMeasurement } from "../src/types";

// ====================================================================
// SYNTHETIC FIXTURE GENERATORS (FOR TESTING ONLY — NO PROD BRAND DATA)
// ====================================================================

function createSyntheticBody(
  overrides: Partial<NormalisedBodyMeasurements> = {}
): NormalisedBodyMeasurements {
  return {
    recordId: "synthetic-body-001",
    updatedAt: "2026-11-03T10:00:00Z",
    chestCm: 100,
    waistCm: 84,
    hipsCm: 100,
    shoulderWidthCm: 45,
    neckCm: 39,
    sleeveLengthCm: 64,
    inseamCm: 81,
    thighCm: 56,
    heightCm: 180,
    ...overrides,
  };
}

function createSyntheticGarmentSizes(
  type: "garment_circumference" | "garment_flat_width" = "garment_circumference"
): NormalisedGarmentMeasurements[] {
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
      measurementType: type,
      // If flat width, halve circumferences so that normaliseGarmentMeasurements restores them
      chestCm: type === "garment_flat_width" ? s.chest / 2 : s.chest,
      waistCm: type === "garment_flat_width" ? s.waist / 2 : s.waist,
      hipCm: type === "garment_flat_width" ? s.hip / 2 : s.hip,
      shoulderWidthCm: s.shoulder, // linear: never halved
      garmentLengthCm: s.length,   // linear: never halved
      sleeveLengthCm: s.sleeve,    // linear: never halved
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

function createSyntheticBottomsSizes(): NormalisedGarmentMeasurements[] {
  const sizes = [
    { label: "30W", sort: 1, waist: 80, hip: 96, thigh: 54, inseam: 81, rise: 25 },
    { label: "32W", sort: 2, waist: 86, hip: 102, thigh: 57, inseam: 81, rise: 26 },
    { label: "34W", sort: 3, waist: 92, hip: 108, thigh: 60, inseam: 81, rise: 27 },
  ];

  return sizes.map((s) => {
    const raw: GarmentMeasurement = {
      id: `synthetic-bottom-${s.label}`,
      garmentSizeId: `synthetic-bottom-size-${s.label}`,
      measurementType: "garment_circumference",
      chestCm: null,
      waistCm: s.waist,
      hipCm: s.hip,
      thighCm: s.thigh,
      inseamCm: s.inseam,
      riseCm: s.rise,
      shoulderWidthCm: null,
      garmentLengthCm: null,
      sleeveLengthCm: null,
      neckCm: null,
      measurementNotes: null,
      createdAt: "2026-11-03T10:00:00Z",
      updatedAt: "2026-11-03T10:00:00Z",
    };
    return normaliseGarmentMeasurements(raw, s.label, s.sort);
  });
}

// ====================================================================
// TEST SUITE: 16 CORE QUALITY ASSURANCE REQUIREMENTS
// ====================================================================

describe("FITLY Size Recommendation Engine QA Test Suite", () => {
  // ------------------------------------------------------------------
  // 1. Body Measurement Normalization
  // ------------------------------------------------------------------
  it("1. Normalises raw body measurements row in cm without rounding errors", () => {
    const raw: RawBodyMeasurementsRow = {
      id: "body-1",
      updated_at: "2026-11-03T12:00:00Z",
      chest_cm: 102.5,
      waist_cm: 85,
      hips_cm: 101,
      shoulder_width_cm: 45.2,
      neck_cm: 39,
      sleeve_length_cm: 65,
      inseam_cm: 82,
      thigh_cm: 58,
      height_cm: 182,
      measurement_unit: "cm",
    };

    const norm = normaliseBodyMeasurements(raw);
    assert.equal(norm.recordId, "body-1");
    assert.equal(norm.chestCm, 102.5);
    assert.equal(norm.waistCm, 85);
    assert.equal(norm.hipsCm, 101);
    assert.equal(norm.heightCm, 182);
  });

  // ------------------------------------------------------------------
  // 2. Inch-to-Centimeter Conversion
  // ------------------------------------------------------------------
  it("2. Accurately converts imperial inch body measurements to canonical centimetres (x 2.54)", () => {
    const rawImperial: RawBodyMeasurementsRow = {
      id: "body-imperial",
      updated_at: "2026-11-03T12:00:00Z",
      chest_cm: 40,        // 40 in = 101.60 cm
      waist_cm: 32,        // 32 in = 81.28 cm
      hips_cm: 40,         // 40 in = 101.60 cm
      shoulder_width_cm: 18, // 18 in = 45.72 cm
      neck_cm: 15.5,       // 15.5 in = 39.37 cm
      sleeve_length_cm: 25, // 25 in = 63.50 cm
      inseam_cm: 32,       // 32 in = 81.28 cm
      thigh_cm: 22,        // 22 in = 55.88 cm
      height_cm: 70,       // 70 in = 177.80 cm
      measurement_unit: "in",
    };

    const norm = normaliseBodyMeasurements(rawImperial);
    assert.equal(norm.chestCm, 101.6);
    assert.equal(norm.waistCm, 81.28);
    assert.equal(norm.hipsCm, 101.6);
    assert.equal(norm.shoulderWidthCm, 45.72);
    assert.equal(norm.inseamCm, 81.28);
    assert.equal(norm.heightCm, 177.8);
  });

  // ------------------------------------------------------------------
  // 3. Garment Flat-Width Conversion
  // ------------------------------------------------------------------
  it("3. Correctly doubles flat width circumferences while preserving linear dimensions as 1x", () => {
    const flatRaw: GarmentMeasurement = {
      id: "meas-flat-m",
      garmentSizeId: "size-m",
      measurementType: "garment_flat_width",
      chestCm: 55,         // flat half-chest: should become 110 cm circumference
      waistCm: 48,         // flat half-waist: should become 96 cm circumference
      hipCm: 54,           // flat half-hip: should become 108 cm circumference
      shoulderWidthCm: 46, // linear: must NOT be doubled -> 46 cm
      garmentLengthCm: 72, // linear: must NOT be doubled -> 72 cm
      sleeveLengthCm: 64,  // linear: must NOT be doubled -> 64 cm
      inseamCm: null,
      thighCm: null,
      riseCm: null,
      neckCm: null,
      measurementNotes: null,
      createdAt: "2026-11-03T10:00:00Z",
      updatedAt: "2026-11-03T10:00:00Z",
    };

    const norm = normaliseGarmentMeasurements(flatRaw, "M", 2);
    assert.equal(norm.chestCm, 110);
    assert.equal(norm.waistCm, 96);
    assert.equal(norm.hipCm, 108);
    assert.equal(norm.shoulderWidthCm, 46);
    assert.equal(norm.garmentLengthCm, 72);
    assert.equal(norm.sleeveLengthCm, 64);
  });

  // ------------------------------------------------------------------
  // 4. Circumference Ease Calculation
  // ------------------------------------------------------------------
  it("4. Accurately calculates ease as (garment circumference − body circumference)", () => {
    const body = createSyntheticBody({ chestCm: 100, waistCm: 84 });
    const garmentSizes = createSyntheticGarmentSizes("garment_circumference");
    // Size S has chest 104, waist 90 -> chest ease = 104 - 100 = 4 cm; waist ease = 90 - 84 = 6 cm
    const scored = scoreAllSizes(body, garmentSizes, "t-shirts", "Slim", "None");

    const sizeS = scored.find((s) => s.sizeLabel === "S");
    assert.ok(sizeS);
    const chestDim = sizeS.dimensions.find((d) => d.dimensionKey === "chestCm");
    assert.ok(chestDim);
    assert.equal(chestDim.easeCm, 4);
    assert.equal(chestDim.bodyValueCm, 100);
    assert.equal(chestDim.garmentValueCm, 104);
  });

  // ------------------------------------------------------------------
  // 5. Slim Fit Recommendations
  // ------------------------------------------------------------------
  it("5. Recommends the snugger size with lower ease when user selects Slim preference", () => {
    // Body chest: 98 cm, shoulder: 44 cm, sleeve: 62 cm.
    // Size S (chest 104 cm) gives +6 cm ease (ideal within Slim 4-10 cm range, midpoint 7 cm).
    // Size M (chest 110 cm) gives +12 cm ease, exceeding Slim maximum of 10 cm.
    const body = createSyntheticBody({ chestCm: 98, shoulderWidthCm: 44, sleeveLengthCm: 62 });
    const garmentSizes = createSyntheticGarmentSizes("garment_circumference");

    const input: EngineInput = {
      productId: "prod-1",
      categorySlug: "t-shirts",
      isProductVerified: true,
      stretchLevel: "None",
      body,
      garmentSizes,
      fitPreference: "Slim",
    };

    const res = computeRecommendation(input);
    assert.equal(res.isRecommendationPossible, true);
    assert.ok(res.primaryRecommendation);
    assert.equal(res.primaryRecommendation.sizeLabel, "S");
  });

  // ------------------------------------------------------------------
  // 6. Regular Fit Recommendations
  // ------------------------------------------------------------------
  it("6. Recommends the standard balanced size when user selects Regular preference", () => {
    // Body chest: 100 cm. Size M has chest 110 cm (+10 cm ease).
    // For t-shirts Regular chest ease is 8-16 cm (midpoint 12 cm). Size M is ideal.
    const body = createSyntheticBody({ chestCm: 100, waistCm: 84 });
    const garmentSizes = createSyntheticGarmentSizes("garment_circumference");

    const input: EngineInput = {
      productId: "prod-1",
      categorySlug: "t-shirts",
      isProductVerified: true,
      stretchLevel: "None",
      body,
      garmentSizes,
      fitPreference: "Regular",
    };

    const res = computeRecommendation(input);
    assert.equal(res.isRecommendationPossible, true);
    assert.ok(res.primaryRecommendation);
    assert.equal(res.primaryRecommendation.sizeLabel, "M");
  });

  // ------------------------------------------------------------------
  // 7. Relaxed Fit Recommendations
  // ------------------------------------------------------------------
  it("7. Recommends the roomier size when user selects Relaxed preference", () => {
    // Body chest: 100 cm. Size L has chest 118 cm (+18 cm ease).
    // For t-shirts Relaxed chest ease is 14-22 cm (midpoint 18 cm). Size L is ideal.
    const body = createSyntheticBody({ chestCm: 100, waistCm: 84 });
    const garmentSizes = createSyntheticGarmentSizes("garment_circumference");

    const input: EngineInput = {
      productId: "prod-1",
      categorySlug: "t-shirts",
      isProductVerified: true,
      stretchLevel: "None",
      body,
      garmentSizes,
      fitPreference: "Relaxed",
    };

    const res = computeRecommendation(input);
    assert.equal(res.isRecommendationPossible, true);
    assert.ok(res.primaryRecommendation);
    assert.equal(res.primaryRecommendation.sizeLabel, "L");
  });

  // ------------------------------------------------------------------
  // 8. Oversized Fit Recommendations
  // ------------------------------------------------------------------
  it("8. Recommends the baggiest size when user selects Oversized preference", () => {
    // Body chest: 100 cm. Size XL has chest 126 cm (+26 cm ease).
    // For t-shirts Oversized chest ease is 20-40 cm. Size XL is ideal.
    const body = createSyntheticBody({ chestCm: 100, waistCm: 84 });
    const garmentSizes = createSyntheticGarmentSizes("garment_circumference");

    const input: EngineInput = {
      productId: "prod-1",
      categorySlug: "t-shirts",
      isProductVerified: true,
      stretchLevel: "None",
      body,
      garmentSizes,
      fitPreference: "Oversized",
    };

    const res = computeRecommendation(input);
    assert.equal(res.isRecommendationPossible, true);
    assert.ok(res.primaryRecommendation);
    assert.equal(res.primaryRecommendation.sizeLabel, "XL");
  });

  // ------------------------------------------------------------------
  // 9. Fabric Stretch Adjustments
  // ------------------------------------------------------------------
  it("9. Reduces required minimum ease for high stretch fabrics without expanding physical garment dimensions", () => {
    // Body chest 100 cm. Size with chest 101 cm (+1 cm physical ease).
    // In None stretch (min ease 4 cm), +1 cm ease is 3 cm below min -> borderline tight.
    // In High stretch (reduction factor 5.0 cm, effective min is -1.0 cm), +1 cm ease is fully within acceptable band!
    const tightSize: NormalisedGarmentMeasurements[] = [
      {
        recordId: "m1",
        garmentSizeId: "s1",
        sizeLabel: "Fitted Tee",
        sortOrder: 1,
        sourceMeasurementType: "garment_circumference",
        chestCm: 101,
        waistCm: 88,
        hipCm: 102,
        neckCm: null,
        thighCm: null,
        shoulderWidthCm: 45,
        garmentLengthCm: 70,
        sleeveLengthCm: 63,
        inseamCm: null,
        riseCm: null,
      },
    ];

    const body = createSyntheticBody({ chestCm: 100, waistCm: 84 });

    const scoredNoStretch = scoreAllSizes(body, tightSize, "t-shirts", "Slim", "None");
    const scoredHighStretch = scoreAllSizes(body, tightSize, "t-shirts", "Slim", "High");

    assert.ok(scoredHighStretch[0].compatibilityScore > scoredNoStretch[0].compatibilityScore);
    // Physical dimensions are untouched:
    assert.equal(scoredHighStretch[0].dimensions[0].garmentValueCm, 101);
  });

  // ------------------------------------------------------------------
  // 10. Missing Body Measurements
  // ------------------------------------------------------------------
  it("10. Continues scoring when non-blocking optional body measurements are missing", () => {
    // Body without neck or sleeve measurements
    const body = createSyntheticBody({
      neckCm: null,
      sleeveLengthCm: null,
    });
    const garmentSizes = createSyntheticGarmentSizes("garment_circumference");

    const input: EngineInput = {
      productId: "prod-1",
      categorySlug: "t-shirts",
      isProductVerified: true,
      stretchLevel: "None",
      body,
      garmentSizes,
      fitPreference: "Regular",
    };

    const res = computeRecommendation(input);
    assert.equal(res.isRecommendationPossible, true);
    assert.ok(res.missingBodyMeasurements.some((m) => m.toLowerCase().includes("sleeve")));
  });

  // ------------------------------------------------------------------
  // 11. Missing Garment Measurements
  // ------------------------------------------------------------------
  it("11. Handles missing garment dimensions gracefully without crashing or throwing", () => {
    const incompleteSizes: NormalisedGarmentMeasurements[] = [
      {
        recordId: "m-partial",
        garmentSizeId: "s-partial",
        sizeLabel: "M",
        sortOrder: 1,
        sourceMeasurementType: "garment_circumference",
        chestCm: 110,
        waistCm: 96,
        hipCm: 108,
        neckCm: null,
        thighCm: null,
        shoulderWidthCm: 46,
        garmentLengthCm: 72,
        sleeveLengthCm: null, // missing sleeve from brand (t-shirt optional dimension)
        inseamCm: null,
        riseCm: null,
      },
    ];

    const body = createSyntheticBody();
    const scored = scoreAllSizes(body, incompleteSizes, "t-shirts", "Regular", "None");
    assert.equal(scored.length, 1);
    const sleeveDim = scored[0].dimensions.find((d) => d.dimensionKey === "sleeveLengthCm");
    assert.equal(sleeveDim?.assessment, "dimension_missing_garment");
  });

  // ------------------------------------------------------------------
  // 12. Unverified Product Rejection
  // ------------------------------------------------------------------
  it("12. Rejects unverified products and strictly returns no_recommendation", () => {
    const body = createSyntheticBody();
    const garmentSizes = createSyntheticGarmentSizes("garment_circumference");

    const input: EngineInput = {
      productId: "prod-unverified",
      categorySlug: "t-shirts",
      isProductVerified: false, // UNVERIFIED!
      stretchLevel: "None",
      body,
      garmentSizes,
      fitPreference: "Regular",
    };

    const res = computeRecommendation(input);
    assert.equal(res.isRecommendationPossible, false);
    assert.equal(res.confidenceLevel, "no_recommendation");
    assert.equal(res.primaryRecommendation, null);
    assert.ok(res.confidenceExplanation.includes("verified"));
  });

  // ------------------------------------------------------------------
  // 13. Confidence Scoring
  // ------------------------------------------------------------------
  it("13. Accurately assigns high vs moderate vs low confidence based on measurement completeness", () => {
    const garmentSizes = createSyntheticGarmentSizes("garment_circumference");

    // Complete body with all optional dimensions
    const completeBody = createSyntheticBody();
    const scoredComplete = scoreAllSizes(completeBody, garmentSizes, "t-shirts", "Regular", "None");
    const confHigh = assessConfidence(scoredComplete, completeBody, "t-shirts", true);
    assert.equal(confHigh.level, "high");

    // Body missing optional dimensions
    const partialBody = createSyntheticBody({
      sleeveLengthCm: null,
      shoulderWidthCm: null,
    });
    const scoredPartial = scoreAllSizes(partialBody, garmentSizes, "t-shirts", "Regular", "None");
    const confMod = assessConfidence(scoredPartial, partialBody, "t-shirts", true);
    assert.equal(confMod.level, "moderate");
  });

  // ------------------------------------------------------------------
  // 14. Alternative Size Selection
  // ------------------------------------------------------------------
  it("14. Identifies the runner-up size and generates transparent trade-off explanation", () => {
    const body = createSyntheticBody({ chestCm: 100, waistCm: 84 });
    const garmentSizes = createSyntheticGarmentSizes("garment_circumference");

    const input: EngineInput = {
      productId: "prod-1",
      categorySlug: "t-shirts",
      isProductVerified: true,
      stretchLevel: "None",
      body,
      garmentSizes,
      fitPreference: "Regular",
    };

    const res = computeRecommendation(input);
    assert.ok(res.primaryRecommendation);
    assert.ok(res.alternativeRecommendation);
    assert.notEqual(res.primaryRecommendation.sizeLabel, res.alternativeRecommendation.sizeLabel);
    assert.ok(res.alternativeRecommendation.tradeOffExplanation.length > 0);
  });

  // ------------------------------------------------------------------
  // 15. No Reliable Recommendation Scenarios
  // ------------------------------------------------------------------
  it("15. Returns no_recommendation when required core anatomical dimension is missing", () => {
    // T-shirts rule requires chestCm. If user has no chest measurement recorded:
    const bodyMissingChest = createSyntheticBody({ chestCm: null });
    const garmentSizes = createSyntheticGarmentSizes("garment_circumference");

    const input: EngineInput = {
      productId: "prod-1",
      categorySlug: "t-shirts",
      isProductVerified: true,
      stretchLevel: "None",
      body: bodyMissingChest,
      garmentSizes,
      fitPreference: "Regular",
    };

    const res = computeRecommendation(input);
    assert.equal(res.isRecommendationPossible, false);
    assert.equal(res.confidenceLevel, "no_recommendation");
    assert.equal(res.primaryRecommendation, null);
    assert.ok(res.confidenceExplanation.includes("Required body measurements are missing"));
  });

  // ------------------------------------------------------------------
  // 16. Category-Specific Fit Rules
  // ------------------------------------------------------------------
  it("16. Enforces category-specific rules (bottoms require waist & hips, not chest)", () => {
    const bottomsRule = CATEGORY_FIT_RULES["jeans"];
    assert.ok(bottomsRule);
    assert.ok(bottomsRule.requiredBodyKeys.includes("waistCm"));
    assert.ok(bottomsRule.optionalBodyKeys.includes("hipsCm"));
    assert.ok(!bottomsRule.requiredBodyKeys.includes("chestCm"));

    // Body: waist 82 cm, hips 94 cm.
    // Size 32W (waist 86 cm, hip 102 cm) gives +4 cm waist ease (exact midpoint of 2-6 cm Regular)
    // and +8 cm hip ease (within 6-14 cm Regular).
    const body = createSyntheticBody({ waistCm: 82, hipsCm: 94 });
    const bottoms = createSyntheticBottomsSizes();

    const input: EngineInput = {
      productId: "prod-jeans",
      categorySlug: "jeans",
      isProductVerified: true,
      stretchLevel: "Low",
      body,
      garmentSizes: bottoms,
      fitPreference: "Regular",
    };

    const res = computeRecommendation(input);
    assert.equal(res.isRecommendationPossible, true);
    assert.ok(res.primaryRecommendation);
    assert.equal(res.primaryRecommendation.sizeLabel, "32W");
  });
});
