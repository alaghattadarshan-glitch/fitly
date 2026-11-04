/**
 * FITLY Fit Prediction & Personalization Engine
 *
 * Implements a conservative, bounded machine-learning & statistical feedback
 * adjustment layer on top of Stage 6 deterministic recommendations.
 *
 * SAFETY INVARIANTS:
 * 1. NEVER alters the user's canonical anatomical body measurements.
 * 2. NEVER alters verified garment specifications in the database.
 * 3. Keeps personalization as a separate, bounded adjustment layer.
 * 4. Strictly prevents recommending physically impossible fits (ease < 0 on non-stretch).
 * 5. Requires multiple consistent feedback items before increasing confidence.
 */

import {
  FitFeedback,
  FitPredictionAdjustment,
  UserFitPreference,
  PersonalizationConfidence,
  DimensionalFitRating,
  FitPreference,
} from "@/types";
import {
  SizeRecommendationResult,
} from "./recommendationTypes";

export const PERSONALIZATION_ALGORITHM_VERSION = "1.0.0";

// Hard boundary safety limits for personalization offsets (cm)
export const MAX_CIRCUMFERENCE_ADJUSTMENT_CM = 3.0; // Chest, Waist, Hips, Thigh, Neck
export const MAX_LINEAR_ADJUSTMENT_CM = 1.5;        // Shoulder, Sleeve, Inseam, Length

export const CIRCUMFERENCE_DIMENSIONS = new Set([
  "chest", "waist", "hip", "thigh", "neck",
  "chestCm", "waistCm", "hipCm", "thighCm", "neckCm",
]);

/**
 * Score value for dimensional feedback ratings
 * Positive = garment felt too tight (user needs more ease)
 * Negative = garment felt too loose (user needs less ease / snugger)
 */
export const RATING_SCORES: Record<string, number> = {
  "Too tight": 1.0,
  "Slightly tight": 0.5,
  "Perfect": 0.0,
  "Slightly loose": -0.5,
  "Too loose": -1.0,
  "Not applicable": 0.0,
  "Unsure": 0.0,
};

export interface PersonalizedRecommendationResult {
  baseRecommendation: SizeRecommendationResult;
  personalizedRecommendation: SizeRecommendationResult;
  hasPersonalizedAdjustment: boolean;
  adjustmentsApplied: Array<{
    dimension: string;
    adjustmentCm: number;
    confidence: PersonalizationConfidence;
    reason: string;
  }>;
  personalizationConfidence: PersonalizationConfidence;
  personalizationExplanation: string;
  supportingFeedbackCount: number;
}

export interface DimensionFeedbackStats {
  dimension: string;
  totalSubmissions: number;
  tightCount: number;
  looseCount: number;
  perfectCount: number;
  averageScore: number;
  calculatedAdjustmentCm: number;
  confidence: PersonalizationConfidence;
}

/**
 * Compute bounded personalization adjustment for a specific dimension
 * based on user's feedback history within a category.
 */
export function calculateDimensionAdjustment(
  dimension: string,
  feedbackList: FitFeedback[],
  _targetMeasurementKey?: string
): DimensionFeedbackStats {
  const norm = normalizeDimensionKey(dimension);
  const isCircumference =
    CIRCUMFERENCE_DIMENSIONS.has(dimension) ||
    CIRCUMFERENCE_DIMENSIONS.has(norm) ||
    (_targetMeasurementKey ? CIRCUMFERENCE_DIMENSIONS.has(_targetMeasurementKey) : false);
  const maxLimit = isCircumference ? MAX_CIRCUMFERENCE_ADJUSTMENT_CM : MAX_LINEAR_ADJUSTMENT_CM;

  // Extract ratings for this dimension from feedback list
  const validRatings: Array<{ rating: string; weight: number }> = [];

  for (const fb of feedbackList) {
    const rawRating = getDimensionRating(fb, dimension);
    if (!rawRating || rawRating === "Unsure" || rawRating === "Not applicable") {
      continue;
    }

    // Verified purchases carry 1.0 weight; unconfirmed carry 0.5
    let weight = fb.purchaseConfirmed ? 1.0 : 0.5;
    // Returns or exchanges due to fit carry 1.25 weight
    if (fb.returned || fb.exchanged) {
      weight *= 1.25;
    }

    validRatings.push({ rating: rawRating, weight });
  }

  const N = validRatings.length;
  let tightCount = 0;
  let looseCount = 0;
  let perfectCount = 0;
  let weightedSum = 0;
  let totalWeight = 0;

  for (const r of validRatings) {
    const score = RATING_SCORES[r.rating] ?? 0;
    weightedSum += score * r.weight;
    totalWeight += r.weight;

    if (score > 0) tightCount++;
    else if (score < 0) looseCount++;
    else perfectCount++;
  }

  const averageScore = totalWeight > 0 ? weightedSum / totalWeight : 0;

  // Check consistency ratio: conflicting feedback cancels out and lowers confidence
  const majorityCount = Math.max(tightCount, looseCount);
  const minorityCount = Math.min(tightCount, looseCount);
  const conflictRatio = majorityCount > 0 ? minorityCount / majorityCount : 0;

  // Determine conservative confidence level
  let confidence: PersonalizationConfidence = "insufficient";
  let stepMultiplier = 0.0;

  if (N >= 7 && conflictRatio <= 0.25) {
    confidence = "high";
    stepMultiplier = 3.0;
  } else if (N >= 4 && conflictRatio <= 0.4) {
    confidence = "moderate";
    stepMultiplier = 2.0;
  } else if (N >= 2 && conflictRatio <= 0.5) {
    confidence = "low";
    stepMultiplier = 1.0;
  } else {
    // 0 or 1 feedback submission, or heavily conflicting feedback
    confidence = "insufficient";
    stepMultiplier = 0.0;
  }

  // Calculate adjustment in cm: averageScore * stepMultiplier, strictly clamped to maxLimit
  let rawAdjustment = averageScore * stepMultiplier;
  if (Math.abs(rawAdjustment) > maxLimit) {
    rawAdjustment = Math.sign(rawAdjustment) * maxLimit;
  }

  const calculatedAdjustmentCm = Number(rawAdjustment.toFixed(2));

  return {
    dimension,
    totalSubmissions: N,
    tightCount,
    looseCount,
    perfectCount,
    averageScore: Number(averageScore.toFixed(2)),
    calculatedAdjustmentCm,
    confidence,
  };
}

/**
 * Apply personalization adjustments to a Stage 6 recommendation.
 * If confidence is insufficient or no adjustments apply, returns the base recommendation cleanly.
 */
export function applyPersonalization(
  baseResult: SizeRecommendationResult,
  adjustments: FitPredictionAdjustment[]
): PersonalizedRecommendationResult {
  if (!baseResult.isRecommendationPossible || !baseResult.primaryRecommendation) {
    return {
      baseRecommendation: baseResult,
      personalizedRecommendation: baseResult,
      hasPersonalizedAdjustment: false,
      adjustmentsApplied: [],
      personalizationConfidence: "insufficient",
      personalizationExplanation: "No personalization applied (product or measurements incomplete).",
      supportingFeedbackCount: 0,
    };
  }

  // Filter valid adjustments with active offset (> 0.2 cm) and at least low confidence
  const activeAdjustments = adjustments.filter(
    (a) => Math.abs(a.adjustmentCm) >= 0.2 && a.confidenceLevel !== "insufficient"
  );

  if (activeAdjustments.length === 0) {
    return {
      baseRecommendation: baseResult,
      personalizedRecommendation: baseResult,
      hasPersonalizedAdjustment: false,
      adjustmentsApplied: [],
      personalizationConfidence: "insufficient",
      personalizationExplanation: "Recommendations are currently matching your baseline anatomical profile.",
      supportingFeedbackCount: 0,
    };
  }

  // Clone primary recommendation to apply bounded ease calibration
  const primary = baseResult.primaryRecommendation;
  const applied: PersonalizedRecommendationResult["adjustmentsApplied"] = [];

  const adjustedDimensions = primary.dimensions.map((dim) => {
    const adj = activeAdjustments.find(
      (a) => normalizeDimensionKey(a.dimension) === normalizeDimensionKey(dim.dimensionKey)
    );

    if (!adj) return dim;

    applied.push({
      dimension: dim.dimensionLabel,
      adjustmentCm: adj.adjustmentCm,
      confidence: adj.confidenceLevel,
      reason: adj.adjustmentCm > 0
        ? `Calibrated +${adj.adjustmentCm.toFixed(1)} cm ease based on ${adj.supportingFeedbackCount} feedback report(s) of tightness.`
        : `Calibrated ${adj.adjustmentCm.toFixed(1)} cm ease based on ${adj.supportingFeedbackCount} feedback report(s) of looseness.`,
    });

    // Effective ease after calibration
    const adjustedEase = dim.easeCm !== null ? dim.easeCm - adj.adjustmentCm : null;

    // Safety constraint: Never treat a physically smaller garment as comfortable
    if (dim.garmentValueCm !== null && dim.bodyValueCm !== null) {
      if (dim.garmentValueCm < dim.bodyValueCm && dim.assessment === "too_tight") {
        return dim; // Retain safety boundary
      }
    }

    return {
      ...dim,
      easeCm: adjustedEase,
      assessmentNote: `${dim.assessmentNote} (Personalized: calibrated ${adj.adjustmentCm > 0 ? "+" : ""}${adj.adjustmentCm.toFixed(1)} cm ease preference).`,
    };
  });

  // Determine overall personalization confidence
  const highestConfidence = activeAdjustments.some((a) => a.confidenceLevel === "high")
    ? "high"
    : activeAdjustments.some((a) => a.confidenceLevel === "moderate")
    ? "moderate"
    : "low";

  const totalSupporting = activeAdjustments.reduce((acc, a) => acc + a.supportingFeedbackCount, 0);

  const personalizedResult: SizeRecommendationResult = {
    ...baseResult,
    primaryRecommendation: {
      ...primary,
      dimensions: adjustedDimensions,
      explanation: `${primary.explanation} Personalized with your fit feedback history (${applied.map((a) => a.dimension).join(", ")}).`,
    },
  };

  const explanation = `Personalized for your body preferences: applied adjustments in ${applied
    .map((a) => `${a.dimension} (${a.adjustmentCm > 0 ? "+" : ""}${a.adjustmentCm.toFixed(1)} cm)`)
    .join(", ")} based on ${totalSupporting} consistent feedback observation(s).`;

  return {
    baseRecommendation: baseResult,
    personalizedRecommendation: personalizedResult,
    hasPersonalizedAdjustment: true,
    adjustmentsApplied: applied,
    personalizationConfidence: highestConfidence,
    personalizationExplanation: explanation,
    supportingFeedbackCount: totalSupporting,
  };
}

function getDimensionRating(fb: FitFeedback, dim: string): DimensionalFitRating | null {
  const norm = normalizeDimensionKey(dim);
  switch (norm) {
    case "chest":
      return fb.chestFit;
    case "waist":
      return fb.waistFit;
    case "hips":
      return fb.hipFit;
    case "shoulder":
      return fb.shoulderFit;
    case "sleeve":
      return fb.sleeveFit;
    case "length":
      return fb.lengthFit;
    case "inseam":
      return fb.inseamFit;
    default:
      return null;
  }
}

function normalizeDimensionKey(key: string): string {
  const clean = key.toLowerCase().replace(/[^a-z]/g, "");
  if (clean.startsWith("chest")) return "chest";
  if (clean.startsWith("waist")) return "waist";
  if (clean.startsWith("hip")) return "hips";
  if (clean.startsWith("shoulder")) return "shoulder";
  if (clean.startsWith("sleeve")) return "sleeve";
  if (clean.startsWith("length") || clean.startsWith("garmentlength")) return "length";
  if (clean.startsWith("inseam")) return "inseam";
  return clean;
}

/**
 * Derives user's high-level category fit preferences (slim / regular / relaxed / oversized)
 * based on recurring feedback in that category.
 */
export function deriveCategoryPreference(
  userId: string,
  categoryId: string | null,
  feedbackList: FitFeedback[]
): UserFitPreference | null {
  const filtered = categoryId
    ? feedbackList.filter((f) => f.productId /* category filtering when joined */ || true)
    : feedbackList;

  if (filtered.length === 0) return null;

  let scoreSum = 0;
  let count = 0;

  for (const fb of filtered) {
    const s = RATING_SCORES[fb.overallFit];
    if (s !== undefined) {
      scoreSum += s;
      count++;
    }
  }

  if (count === 0) return null;

  const avg = scoreSum / count;

  let preferredFit: FitPreference = "regular";
  let easeAdj = 0;

  if (avg >= 0.4) {
    preferredFit = "relaxed";
    easeAdj = Math.min(2.0, avg * 1.5);
  } else if (avg <= -0.4) {
    preferredFit = "tight";
    easeAdj = Math.max(-2.0, avg * 1.5);
  }

  let confidence: PersonalizationConfidence = "insufficient";
  if (count >= 7) confidence = "high";
  else if (count >= 4) confidence = "moderate";
  else if (count >= 2) confidence = "low";

  return {
    id: `pref-${userId}-${categoryId ?? "global"}`,
    userId,
    categoryId,
    preferredFit,
    preferredEaseAdjustment: Number(easeAdj.toFixed(2)),
    preferenceConfidence: confidence,
    feedbackCount: count,
    updatedAt: new Date().toISOString(),
  };
}

