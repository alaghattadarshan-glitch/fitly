/**
 * FITLY Recommendation Engine — Category Fit Rules
 *
 * Configurable fit rules per clothing category.
 * All thresholds are documented initial assumptions based on garment construction
 * principles and should be calibrated against real customer fit data as FITLY grows.
 *
 * IMPORTANT:
 * - Ease values are in centimetres
 * - Circumference ease = garment circumference − body circumference
 * - Shoulder is evaluated as a linear match, not circumference ease
 */

import {
  CategoryFitRule,
  FitPreferenceKey,
  EaseRange,
  NormalisedBodyMeasurements,
  NormalisedGarmentMeasurements,
} from "./recommendationTypes";

// ====================================================================
// SHARED EASE RANGE HELPERS
// ====================================================================

/** Standard ease ranges for CHEST circumference by fit preference */
const CHEST_EASE: Record<FitPreferenceKey, EaseRange> = {
  Slim:    { minEaseCm:  4, maxEaseCm: 10 },
  Regular: { minEaseCm:  8, maxEaseCm: 16 },
  Relaxed: { minEaseCm: 14, maxEaseCm: 22 },
  Oversized: { minEaseCm: 20, maxEaseCm: 40 },
};

/** Waist circumference ease for tops */
const WAIST_EASE_TOP: Record<FitPreferenceKey, EaseRange> = {
  Slim:    { minEaseCm:  2, maxEaseCm:  8 },
  Regular: { minEaseCm:  6, maxEaseCm: 14 },
  Relaxed: { minEaseCm: 12, maxEaseCm: 22 },
  Oversized: { minEaseCm: 18, maxEaseCm: 40 },
};

/** Waist circumference ease for bottoms (waistband) */
const WAIST_EASE_BOTTOM: Record<FitPreferenceKey, EaseRange> = {
  Slim:    { minEaseCm:  0, maxEaseCm:  4 },
  Regular: { minEaseCm:  2, maxEaseCm:  6 },
  Relaxed: { minEaseCm:  4, maxEaseCm: 10 },
  Oversized: { minEaseCm:  8, maxEaseCm: 18 },
};

/** Hip circumference ease for bottoms */
const HIP_EASE_BOTTOM: Record<FitPreferenceKey, EaseRange> = {
  Slim:    { minEaseCm:  2, maxEaseCm:  8 },
  Regular: { minEaseCm:  6, maxEaseCm: 14 },
  Relaxed: { minEaseCm: 12, maxEaseCm: 22 },
  Oversized: { minEaseCm: 18, maxEaseCm: 36 },
};

/** Thigh circumference ease for bottoms */
const THIGH_EASE: Record<FitPreferenceKey, EaseRange> = {
  Slim:    { minEaseCm:  2, maxEaseCm:  8 },
  Regular: { minEaseCm:  6, maxEaseCm: 14 },
  Relaxed: { minEaseCm: 12, maxEaseCm: 22 },
  Oversized: { minEaseCm: 18, maxEaseCm: 36 },
};

/** Shoulder width — linear match tolerances (NOT circumference ease) */
const SHOULDER_MATCH: Record<FitPreferenceKey, EaseRange> = {
  Slim:    { minEaseCm: -1.0, maxEaseCm: 1.0 },
  Regular: { minEaseCm: -1.5, maxEaseCm: 2.0 },
  Relaxed: { minEaseCm: -2.0, maxEaseCm: 3.5 },
  Oversized: { minEaseCm: -2.0, maxEaseCm: 8.0 },
};

/** Neck circumference ease */
const NECK_EASE: Record<FitPreferenceKey, EaseRange> = {
  Slim:    { minEaseCm: -0.5, maxEaseCm: 2.0 },
  Regular: { minEaseCm:  0,   maxEaseCm: 3.0 },
  Relaxed: { minEaseCm:  1,   maxEaseCm: 4.0 },
  Oversized: { minEaseCm:  2,  maxEaseCm: 6.0 },
};

/**
 * Inseam tolerance — linear length compatibility
 * User body inseam vs garment inseam
 * Positive = garment longer than body inseam (typical — trousers break at ankle)
 */
const INSEAM_COMPAT: Record<FitPreferenceKey, EaseRange> = {
  Slim:    { minEaseCm: -2, maxEaseCm: 3 },
  Regular: { minEaseCm: -2, maxEaseCm: 5 },
  Relaxed: { minEaseCm: -4, maxEaseCm: 7 },
  Oversized: { minEaseCm: -4, maxEaseCm: 10 },
};

/** Rise compatibility (linear) */
const RISE_COMPAT: Record<FitPreferenceKey, EaseRange> = {
  Slim:    { minEaseCm: -1, maxEaseCm: 3 },
  Regular: { minEaseCm: -1, maxEaseCm: 4 },
  Relaxed: { minEaseCm: -2, maxEaseCm: 6 },
  Oversized: { minEaseCm: -2, maxEaseCm: 8 },
};

/** Hip ease for dresses / tops */
const HIP_EASE_TOP: Record<FitPreferenceKey, EaseRange> = {
  Slim:    { minEaseCm:  2, maxEaseCm:  8 },
  Regular: { minEaseCm:  6, maxEaseCm: 14 },
  Relaxed: { minEaseCm: 12, maxEaseCm: 22 },
  Oversized: { minEaseCm: 18, maxEaseCm: 36 },
};

// ====================================================================
// CATEGORY FIT RULES
// ====================================================================

export const CATEGORY_FIT_RULES: Record<string, CategoryFitRule> = {

  // ------------------------------------------------------------------
  "t-shirts": {
    categorySlug: "t-shirts",
    categoryName: "T-Shirts",
    requiredBodyKeys: ["chestCm"],
    optionalBodyKeys: ["shoulderWidthCm", "sleeveLengthCm"],
    useLinearShoulderMatch: true,
    dimensions: [
      { dimensionKey: "chestCm",         weight: 0.50, isBlockingIfMissing: true  },
      { dimensionKey: "shoulderWidthCm", weight: 0.30, isBlockingIfMissing: false },
      { dimensionKey: "sleeveLengthCm",  weight: 0.10, isBlockingIfMissing: false },
      { dimensionKey: "garmentLengthCm", weight: 0.10, isBlockingIfMissing: false },
    ],
    easeRanges: {
      Slim:    { chestCm: CHEST_EASE.Slim,    shoulderWidthCm: SHOULDER_MATCH.Slim,    sleeveLengthCm: INSEAM_COMPAT.Slim,    garmentLengthCm: { minEaseCm: -2, maxEaseCm: 8 } },
      Regular: { chestCm: CHEST_EASE.Regular, shoulderWidthCm: SHOULDER_MATCH.Regular, sleeveLengthCm: INSEAM_COMPAT.Regular, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 10 } },
      Relaxed: { chestCm: CHEST_EASE.Relaxed, shoulderWidthCm: SHOULDER_MATCH.Relaxed, sleeveLengthCm: INSEAM_COMPAT.Relaxed, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 14 } },
      Oversized: { chestCm: CHEST_EASE.Oversized, shoulderWidthCm: SHOULDER_MATCH.Oversized, sleeveLengthCm: INSEAM_COMPAT.Oversized, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 20 } },
    },
  },

  // ------------------------------------------------------------------
  "shirts": {
    categorySlug: "shirts",
    categoryName: "Shirts",
    requiredBodyKeys: ["chestCm"],
    optionalBodyKeys: ["waistCm", "shoulderWidthCm", "sleeveLengthCm", "neckCm"],
    useLinearShoulderMatch: true,
    dimensions: [
      { dimensionKey: "chestCm",         weight: 0.35, isBlockingIfMissing: true  },
      { dimensionKey: "shoulderWidthCm", weight: 0.25, isBlockingIfMissing: false },
      { dimensionKey: "waistCm",         weight: 0.15, isBlockingIfMissing: false },
      { dimensionKey: "neckCm",          weight: 0.15, isBlockingIfMissing: false },
      { dimensionKey: "sleeveLengthCm",  weight: 0.10, isBlockingIfMissing: false },
    ],
    easeRanges: {
      Slim:    { chestCm: CHEST_EASE.Slim,    waistCm: WAIST_EASE_TOP.Slim,    shoulderWidthCm: SHOULDER_MATCH.Slim,    neckCm: NECK_EASE.Slim,    sleeveLengthCm: INSEAM_COMPAT.Slim    },
      Regular: { chestCm: CHEST_EASE.Regular, waistCm: WAIST_EASE_TOP.Regular, shoulderWidthCm: SHOULDER_MATCH.Regular, neckCm: NECK_EASE.Regular, sleeveLengthCm: INSEAM_COMPAT.Regular },
      Relaxed: { chestCm: CHEST_EASE.Relaxed, waistCm: WAIST_EASE_TOP.Relaxed, shoulderWidthCm: SHOULDER_MATCH.Relaxed, neckCm: NECK_EASE.Relaxed, sleeveLengthCm: INSEAM_COMPAT.Relaxed },
      Oversized: { chestCm: CHEST_EASE.Oversized, waistCm: WAIST_EASE_TOP.Oversized, shoulderWidthCm: SHOULDER_MATCH.Oversized, neckCm: NECK_EASE.Oversized, sleeveLengthCm: INSEAM_COMPAT.Oversized },
    },
  },

  // ------------------------------------------------------------------
  "polos": {
    categorySlug: "polos",
    categoryName: "Polos",
    requiredBodyKeys: ["chestCm"],
    optionalBodyKeys: ["shoulderWidthCm", "sleeveLengthCm", "neckCm"],
    useLinearShoulderMatch: true,
    dimensions: [
      { dimensionKey: "chestCm",         weight: 0.45, isBlockingIfMissing: true  },
      { dimensionKey: "shoulderWidthCm", weight: 0.30, isBlockingIfMissing: false },
      { dimensionKey: "sleeveLengthCm",  weight: 0.15, isBlockingIfMissing: false },
      { dimensionKey: "neckCm",          weight: 0.10, isBlockingIfMissing: false },
    ],
    easeRanges: {
      Slim:    { chestCm: CHEST_EASE.Slim,    shoulderWidthCm: SHOULDER_MATCH.Slim,    sleeveLengthCm: INSEAM_COMPAT.Slim,    neckCm: NECK_EASE.Slim    },
      Regular: { chestCm: CHEST_EASE.Regular, shoulderWidthCm: SHOULDER_MATCH.Regular, sleeveLengthCm: INSEAM_COMPAT.Regular, neckCm: NECK_EASE.Regular },
      Relaxed: { chestCm: CHEST_EASE.Relaxed, shoulderWidthCm: SHOULDER_MATCH.Relaxed, sleeveLengthCm: INSEAM_COMPAT.Relaxed, neckCm: NECK_EASE.Relaxed },
      Oversized: { chestCm: CHEST_EASE.Oversized, shoulderWidthCm: SHOULDER_MATCH.Oversized, sleeveLengthCm: INSEAM_COMPAT.Oversized, neckCm: NECK_EASE.Oversized },
    },
  },

  // ------------------------------------------------------------------
  "hoodies": {
    categorySlug: "hoodies",
    categoryName: "Hoodies",
    requiredBodyKeys: ["chestCm"],
    optionalBodyKeys: ["shoulderWidthCm", "sleeveLengthCm"],
    useLinearShoulderMatch: true,
    dimensions: [
      { dimensionKey: "chestCm",         weight: 0.50, isBlockingIfMissing: true  },
      { dimensionKey: "shoulderWidthCm", weight: 0.25, isBlockingIfMissing: false },
      { dimensionKey: "sleeveLengthCm",  weight: 0.15, isBlockingIfMissing: false },
      { dimensionKey: "garmentLengthCm", weight: 0.10, isBlockingIfMissing: false },
    ],
    easeRanges: {
      Slim:    { chestCm: CHEST_EASE.Slim,    shoulderWidthCm: SHOULDER_MATCH.Slim,    sleeveLengthCm: INSEAM_COMPAT.Slim,    garmentLengthCm: { minEaseCm: -2, maxEaseCm: 10 } },
      Regular: { chestCm: CHEST_EASE.Regular, shoulderWidthCm: SHOULDER_MATCH.Regular, sleeveLengthCm: INSEAM_COMPAT.Regular, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 14 } },
      Relaxed: { chestCm: CHEST_EASE.Relaxed, shoulderWidthCm: SHOULDER_MATCH.Relaxed, sleeveLengthCm: INSEAM_COMPAT.Relaxed, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 18 } },
      Oversized: { chestCm: CHEST_EASE.Oversized, shoulderWidthCm: SHOULDER_MATCH.Oversized, sleeveLengthCm: INSEAM_COMPAT.Oversized, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 24 } },
    },
  },

  // ------------------------------------------------------------------
  "sweatshirts": {
    categorySlug: "sweatshirts",
    categoryName: "Sweatshirts",
    requiredBodyKeys: ["chestCm"],
    optionalBodyKeys: ["shoulderWidthCm", "sleeveLengthCm"],
    useLinearShoulderMatch: true,
    dimensions: [
      { dimensionKey: "chestCm",         weight: 0.50, isBlockingIfMissing: true  },
      { dimensionKey: "shoulderWidthCm", weight: 0.25, isBlockingIfMissing: false },
      { dimensionKey: "sleeveLengthCm",  weight: 0.15, isBlockingIfMissing: false },
      { dimensionKey: "garmentLengthCm", weight: 0.10, isBlockingIfMissing: false },
    ],
    easeRanges: {
      Slim:    { chestCm: CHEST_EASE.Slim,    shoulderWidthCm: SHOULDER_MATCH.Slim,    sleeveLengthCm: INSEAM_COMPAT.Slim,    garmentLengthCm: { minEaseCm: -2, maxEaseCm: 10 } },
      Regular: { chestCm: CHEST_EASE.Regular, shoulderWidthCm: SHOULDER_MATCH.Regular, sleeveLengthCm: INSEAM_COMPAT.Regular, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 14 } },
      Relaxed: { chestCm: CHEST_EASE.Relaxed, shoulderWidthCm: SHOULDER_MATCH.Relaxed, sleeveLengthCm: INSEAM_COMPAT.Relaxed, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 18 } },
      Oversized: { chestCm: CHEST_EASE.Oversized, shoulderWidthCm: SHOULDER_MATCH.Oversized, sleeveLengthCm: INSEAM_COMPAT.Oversized, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 24 } },
    },
  },

  // ------------------------------------------------------------------
  "jackets": {
    categorySlug: "jackets",
    categoryName: "Jackets",
    requiredBodyKeys: ["chestCm"],
    optionalBodyKeys: ["shoulderWidthCm", "sleeveLengthCm", "waistCm"],
    useLinearShoulderMatch: true,
    dimensions: [
      { dimensionKey: "chestCm",         weight: 0.40, isBlockingIfMissing: true  },
      { dimensionKey: "shoulderWidthCm", weight: 0.35, isBlockingIfMissing: false },
      { dimensionKey: "sleeveLengthCm",  weight: 0.15, isBlockingIfMissing: false },
      { dimensionKey: "garmentLengthCm", weight: 0.10, isBlockingIfMissing: false },
    ],
    easeRanges: {
      Slim:    { chestCm: { minEaseCm: 6, maxEaseCm: 12 },  shoulderWidthCm: SHOULDER_MATCH.Slim,    sleeveLengthCm: INSEAM_COMPAT.Slim,    garmentLengthCm: { minEaseCm: -2, maxEaseCm: 10 } },
      Regular: { chestCm: { minEaseCm: 10, maxEaseCm: 18 }, shoulderWidthCm: SHOULDER_MATCH.Regular, sleeveLengthCm: INSEAM_COMPAT.Regular, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 14 } },
      Relaxed: { chestCm: { minEaseCm: 16, maxEaseCm: 24 }, shoulderWidthCm: SHOULDER_MATCH.Relaxed, sleeveLengthCm: INSEAM_COMPAT.Relaxed, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 18 } },
      Oversized: { chestCm: { minEaseCm: 22, maxEaseCm: 44 }, shoulderWidthCm: SHOULDER_MATCH.Oversized, sleeveLengthCm: INSEAM_COMPAT.Oversized, garmentLengthCm: { minEaseCm: -2, maxEaseCm: 26 } },
    },
  },

  // ------------------------------------------------------------------
  "jeans": {
    categorySlug: "jeans",
    categoryName: "Jeans",
    requiredBodyKeys: ["waistCm"],
    optionalBodyKeys: ["hipsCm", "inseamCm", "thighCm"],
    useLinearShoulderMatch: false,
    dimensions: [
      { dimensionKey: "waistCm",   weight: 0.35, isBlockingIfMissing: true  },
      { dimensionKey: "hipCm",     weight: 0.25, isBlockingIfMissing: false },
      { dimensionKey: "thighCm",   weight: 0.20, isBlockingIfMissing: false },
      { dimensionKey: "inseamCm",  weight: 0.12, isBlockingIfMissing: false },
      { dimensionKey: "riseCm",    weight: 0.08, isBlockingIfMissing: false },
    ],
    easeRanges: {
      Slim:    { waistCm: WAIST_EASE_BOTTOM.Slim,    hipCm: HIP_EASE_BOTTOM.Slim,    thighCm: THIGH_EASE.Slim,    inseamCm: INSEAM_COMPAT.Slim,    riseCm: RISE_COMPAT.Slim    },
      Regular: { waistCm: WAIST_EASE_BOTTOM.Regular, hipCm: HIP_EASE_BOTTOM.Regular, thighCm: THIGH_EASE.Regular, inseamCm: INSEAM_COMPAT.Regular, riseCm: RISE_COMPAT.Regular },
      Relaxed: { waistCm: WAIST_EASE_BOTTOM.Relaxed, hipCm: HIP_EASE_BOTTOM.Relaxed, thighCm: THIGH_EASE.Relaxed, inseamCm: INSEAM_COMPAT.Relaxed, riseCm: RISE_COMPAT.Relaxed },
      Oversized: { waistCm: WAIST_EASE_BOTTOM.Oversized, hipCm: HIP_EASE_BOTTOM.Oversized, thighCm: THIGH_EASE.Oversized, inseamCm: INSEAM_COMPAT.Oversized, riseCm: RISE_COMPAT.Oversized },
    },
  },

  // ------------------------------------------------------------------
  "trousers": {
    categorySlug: "trousers",
    categoryName: "Trousers",
    requiredBodyKeys: ["waistCm"],
    optionalBodyKeys: ["hipsCm", "inseamCm", "thighCm"],
    useLinearShoulderMatch: false,
    dimensions: [
      { dimensionKey: "waistCm",   weight: 0.35, isBlockingIfMissing: true  },
      { dimensionKey: "hipCm",     weight: 0.25, isBlockingIfMissing: false },
      { dimensionKey: "thighCm",   weight: 0.20, isBlockingIfMissing: false },
      { dimensionKey: "inseamCm",  weight: 0.12, isBlockingIfMissing: false },
      { dimensionKey: "riseCm",    weight: 0.08, isBlockingIfMissing: false },
    ],
    easeRanges: {
      Slim:    { waistCm: WAIST_EASE_BOTTOM.Slim,    hipCm: HIP_EASE_BOTTOM.Slim,    thighCm: THIGH_EASE.Slim,    inseamCm: INSEAM_COMPAT.Slim,    riseCm: RISE_COMPAT.Slim    },
      Regular: { waistCm: WAIST_EASE_BOTTOM.Regular, hipCm: HIP_EASE_BOTTOM.Regular, thighCm: THIGH_EASE.Regular, inseamCm: INSEAM_COMPAT.Regular, riseCm: RISE_COMPAT.Regular },
      Relaxed: { waistCm: WAIST_EASE_BOTTOM.Relaxed, hipCm: HIP_EASE_BOTTOM.Relaxed, thighCm: THIGH_EASE.Relaxed, inseamCm: INSEAM_COMPAT.Relaxed, riseCm: RISE_COMPAT.Relaxed },
      Oversized: { waistCm: WAIST_EASE_BOTTOM.Oversized, hipCm: HIP_EASE_BOTTOM.Oversized, thighCm: THIGH_EASE.Oversized, inseamCm: INSEAM_COMPAT.Oversized, riseCm: RISE_COMPAT.Oversized },
    },
  },

  // ------------------------------------------------------------------
  "shorts": {
    categorySlug: "shorts",
    categoryName: "Shorts",
    requiredBodyKeys: ["waistCm"],
    optionalBodyKeys: ["hipsCm", "thighCm", "inseamCm"],
    useLinearShoulderMatch: false,
    dimensions: [
      { dimensionKey: "waistCm",   weight: 0.40, isBlockingIfMissing: true  },
      { dimensionKey: "hipCm",     weight: 0.30, isBlockingIfMissing: false },
      { dimensionKey: "thighCm",   weight: 0.20, isBlockingIfMissing: false },
      { dimensionKey: "inseamCm",  weight: 0.10, isBlockingIfMissing: false },
    ],
    easeRanges: {
      Slim:    { waistCm: WAIST_EASE_BOTTOM.Slim,    hipCm: HIP_EASE_BOTTOM.Slim,    thighCm: THIGH_EASE.Slim,    inseamCm: INSEAM_COMPAT.Slim    },
      Regular: { waistCm: WAIST_EASE_BOTTOM.Regular, hipCm: HIP_EASE_BOTTOM.Regular, thighCm: THIGH_EASE.Regular, inseamCm: INSEAM_COMPAT.Regular },
      Relaxed: { waistCm: WAIST_EASE_BOTTOM.Relaxed, hipCm: HIP_EASE_BOTTOM.Relaxed, thighCm: THIGH_EASE.Relaxed, inseamCm: INSEAM_COMPAT.Relaxed },
      Oversized: { waistCm: WAIST_EASE_BOTTOM.Oversized, hipCm: HIP_EASE_BOTTOM.Oversized, thighCm: THIGH_EASE.Oversized, inseamCm: INSEAM_COMPAT.Oversized },
    },
  },

  // ------------------------------------------------------------------
  "dresses": {
    categorySlug: "dresses",
    categoryName: "Dresses",
    requiredBodyKeys: ["chestCm"],
    optionalBodyKeys: ["waistCm", "hipsCm", "shoulderWidthCm", "sleeveLengthCm"],
    useLinearShoulderMatch: true,
    dimensions: [
      { dimensionKey: "chestCm",         weight: 0.30, isBlockingIfMissing: true  },
      { dimensionKey: "waistCm",         weight: 0.25, isBlockingIfMissing: false },
      { dimensionKey: "hipCm",           weight: 0.25, isBlockingIfMissing: false },
      { dimensionKey: "shoulderWidthCm", weight: 0.15, isBlockingIfMissing: false },
      { dimensionKey: "garmentLengthCm", weight: 0.05, isBlockingIfMissing: false },
    ],
    easeRanges: {
      Slim:    { chestCm: CHEST_EASE.Slim,    waistCm: WAIST_EASE_TOP.Slim,    hipCm: HIP_EASE_TOP.Slim,    shoulderWidthCm: SHOULDER_MATCH.Slim,    garmentLengthCm: { minEaseCm: -4, maxEaseCm: 20 } },
      Regular: { chestCm: CHEST_EASE.Regular, waistCm: WAIST_EASE_TOP.Regular, hipCm: HIP_EASE_TOP.Regular, shoulderWidthCm: SHOULDER_MATCH.Regular, garmentLengthCm: { minEaseCm: -4, maxEaseCm: 20 } },
      Relaxed: { chestCm: CHEST_EASE.Relaxed, waistCm: WAIST_EASE_TOP.Relaxed, hipCm: HIP_EASE_TOP.Relaxed, shoulderWidthCm: SHOULDER_MATCH.Relaxed, garmentLengthCm: { minEaseCm: -4, maxEaseCm: 30 } },
      Oversized: { chestCm: CHEST_EASE.Oversized, waistCm: WAIST_EASE_TOP.Oversized, hipCm: HIP_EASE_TOP.Oversized, shoulderWidthCm: SHOULDER_MATCH.Oversized, garmentLengthCm: { minEaseCm: -4, maxEaseCm: 40 } },
    },
  },

  // ------------------------------------------------------------------
  "skirts": {
    categorySlug: "skirts",
    categoryName: "Skirts",
    requiredBodyKeys: ["waistCm"],
    optionalBodyKeys: ["hipsCm"],
    useLinearShoulderMatch: false,
    dimensions: [
      { dimensionKey: "waistCm",         weight: 0.50, isBlockingIfMissing: true  },
      { dimensionKey: "hipCm",           weight: 0.35, isBlockingIfMissing: false },
      { dimensionKey: "garmentLengthCm", weight: 0.15, isBlockingIfMissing: false },
    ],
    easeRanges: {
      Slim:    { waistCm: WAIST_EASE_BOTTOM.Slim,    hipCm: HIP_EASE_BOTTOM.Slim,    garmentLengthCm: { minEaseCm: -4, maxEaseCm: 20 } },
      Regular: { waistCm: WAIST_EASE_BOTTOM.Regular, hipCm: HIP_EASE_BOTTOM.Regular, garmentLengthCm: { minEaseCm: -4, maxEaseCm: 20 } },
      Relaxed: { waistCm: WAIST_EASE_BOTTOM.Relaxed, hipCm: HIP_EASE_BOTTOM.Relaxed, garmentLengthCm: { minEaseCm: -4, maxEaseCm: 30 } },
      Oversized: { waistCm: WAIST_EASE_BOTTOM.Oversized, hipCm: HIP_EASE_BOTTOM.Oversized, garmentLengthCm: { minEaseCm: -4, maxEaseCm: 40 } },
    },
  },

  // ------------------------------------------------------------------
  "activewear": {
    categorySlug: "activewear",
    categoryName: "Activewear",
    requiredBodyKeys: ["chestCm"],
    optionalBodyKeys: ["waistCm", "hipsCm", "inseamCm", "thighCm", "shoulderWidthCm"],
    useLinearShoulderMatch: true,
    dimensions: [
      { dimensionKey: "chestCm",   weight: 0.35, isBlockingIfMissing: true  },
      { dimensionKey: "waistCm",   weight: 0.25, isBlockingIfMissing: false },
      { dimensionKey: "hipCm",     weight: 0.20, isBlockingIfMissing: false },
      { dimensionKey: "inseamCm",  weight: 0.12, isBlockingIfMissing: false },
      { dimensionKey: "thighCm",   weight: 0.08, isBlockingIfMissing: false },
    ],
    easeRanges: {
      // Activewear is compression-friendly — reduced ease expectations
      Slim:    { chestCm: { minEaseCm: -4, maxEaseCm:  6 }, waistCm: { minEaseCm: -4, maxEaseCm:  4 }, hipCm: HIP_EASE_TOP.Slim,    inseamCm: INSEAM_COMPAT.Slim,    thighCm: { minEaseCm: -4, maxEaseCm: 6  } },
      Regular: { chestCm: { minEaseCm:  0, maxEaseCm: 10 }, waistCm: { minEaseCm:  0, maxEaseCm:  8 }, hipCm: HIP_EASE_TOP.Regular, inseamCm: INSEAM_COMPAT.Regular, thighCm: { minEaseCm: -2, maxEaseCm: 10 } },
      Relaxed: { chestCm: CHEST_EASE.Relaxed, waistCm: WAIST_EASE_TOP.Relaxed, hipCm: HIP_EASE_TOP.Relaxed, inseamCm: INSEAM_COMPAT.Relaxed, thighCm: THIGH_EASE.Relaxed },
      Oversized: { chestCm: CHEST_EASE.Oversized, waistCm: WAIST_EASE_TOP.Oversized, hipCm: HIP_EASE_TOP.Oversized, inseamCm: INSEAM_COMPAT.Oversized, thighCm: THIGH_EASE.Oversized },
    },
  },
};

// ====================================================================
// HUMAN-READABLE DIMENSION LABELS
// ====================================================================
export const DIMENSION_LABELS: Record<string, string> = {
  chestCm:         "Chest / Bust",
  waistCm:         "Waist",
  hipCm:           "Hips",
  shoulderWidthCm: "Shoulder Width",
  garmentLengthCm: "Garment Length",
  sleeveLengthCm:  "Sleeve Length",
  inseamCm:        "Inseam",
  thighCm:         "Thigh",
  riseCm:          "Rise",
  neckCm:          "Neck",
};

/** Body key → garment dimension key mapping */
export const BODY_TO_GARMENT_KEY: Partial<Record<keyof NormalisedBodyMeasurements, keyof NormalisedGarmentMeasurements>> = {
  chestCm:         "chestCm",
  waistCm:         "waistCm",
  hipsCm:          "hipCm",
  neckCm:          "neckCm",
  thighCm:         "thighCm",
  shoulderWidthCm: "shoulderWidthCm",
  sleeveLengthCm:  "sleeveLengthCm",
  inseamCm:        "inseamCm",
};

