/**
 * FITLY Universal Size Recommendation Engine
 *
 * Central intelligence module: deterministic, testable, zero side effects.
 *
 * Architecture:
 *  1. normaliseBodyMeasurements       — convert body_measurements row → cm
 *  2. normaliseGarmentMeasurements    — resolve measurement_type → garment circumferences
 *  3. scoreSizeCompatibility          — dimension-by-dimension scoring per size
 *  4. buildRecommendation             — rank sizes, select primary + alternative
 *  5. assessConfidence                — evaluate data quality
 *  6. generateExplanation             — human-readable output
 *
 * ALL calculations operate on centimetres.
 * NO hardcoded size labels, NO fabricated measurements, NO fake AI.
 */

import {
  NormalisedBodyMeasurements,
  NormalisedGarmentMeasurements,
  DimensionCompatibility,
  DimensionAssessment,
  SizeCompatibilityResult,
  SizeRecommendationResult,
  ConfidenceLevel,
  FitPreferenceKey,
  ALGORITHM_VERSION,
  STRETCH_EASE_REDUCTION,
} from "./recommendationTypes";

import {
  CATEGORY_FIT_RULES,
  DIMENSION_LABELS,
} from "./fitRules";

import { GarmentMeasurement, StretchLevel, MeasurementType } from "@/types";

// ====================================================================
// 1. BODY MEASUREMENT NORMALISATION
// ====================================================================

export interface RawBodyMeasurementsRow {
  id: string;
  updated_at: string;
  chest_cm: number | null;
  waist_cm: number | null;
  hips_cm: number | null;
  shoulder_width_cm: number | null;
  neck_cm: number | null;
  sleeve_length_cm: number | null;
  inseam_cm: number | null;
  thigh_cm: number | null;
  height_cm: number | null;
  measurement_unit: "cm" | "in";
}

export const INCH_IN_CM = 2.54;

/** Convert a raw body_measurements DB row to canonical centimetre values */
export function normaliseBodyMeasurements(
  row: RawBodyMeasurementsRow
): NormalisedBodyMeasurements {
  const toCanonical = (val: number | null): number | null => {
    if (val === null || val <= 0) return null;
    if (row.measurement_unit === "in") return Number((val * INCH_IN_CM).toFixed(2));
    return val;
  };

  return {
    recordId: row.id,
    updatedAt: row.updated_at,
    chestCm:         toCanonical(row.chest_cm),
    waistCm:         toCanonical(row.waist_cm),
    hipsCm:          toCanonical(row.hips_cm),
    shoulderWidthCm: toCanonical(row.shoulder_width_cm),
    neckCm:          toCanonical(row.neck_cm),
    sleeveLengthCm:  toCanonical(row.sleeve_length_cm),
    inseamCm:        toCanonical(row.inseam_cm),
    thighCm:         toCanonical(row.thigh_cm),
    heightCm:        toCanonical(row.height_cm),
  };
}

// ====================================================================
// 2. GARMENT MEASUREMENT NORMALISATION
// ====================================================================

/**
 * Resolve garment measurement to circumference-equivalent values.
 *
 * RULES (from spec §5):
 *  - garment_circumference  → values used as-is
 *  - garment_flat_width     → multiply by 2 to obtain circumference
 *                             (ONLY when source explicitly states flat width)
 *  - body_measurements      → treat as body circumference reference (same as body)
 *  - recommended_body_measurements → treat as body circumference range; use as-is
 *
 * Do NOT compare a body circumference directly to a garment flat_width without
 * this conversion. The function handles this safely.
 */
export function normaliseGarmentMeasurements(
  measurement: GarmentMeasurement,
  sizeLabel: string,
  sortOrder: number
): NormalisedGarmentMeasurements {
  const mt: MeasurementType = measurement.measurementType;

  const resolveCircumference = (val: number | null): number | null => {
    if (val === null || val <= 0) return null;
    if (mt === "garment_flat_width") return Number((val * 2).toFixed(2));
    return val;
  };

  // Shoulder and lengths are always linear — do not double flat-width for them
  const resolveLinear = (val: number | null): number | null => {
    if (val === null || val <= 0) return null;
    return val;
  };

  return {
    recordId: measurement.id,
    garmentSizeId: measurement.garmentSizeId,
    sizeLabel,
    sortOrder,
    sourceMeasurementType: mt,
    chestCm:         resolveCircumference(measurement.chestCm),
    waistCm:         resolveCircumference(measurement.waistCm),
    hipCm:           resolveCircumference(measurement.hipCm),
    neckCm:          resolveCircumference(measurement.neckCm),
    thighCm:         resolveCircumference(measurement.thighCm),
    shoulderWidthCm: resolveLinear(measurement.shoulderWidthCm),
    garmentLengthCm: resolveLinear(measurement.garmentLengthCm),
    sleeveLengthCm:  resolveLinear(measurement.sleeveLengthCm),
    inseamCm:        resolveLinear(measurement.inseamCm),
    riseCm:          resolveLinear(measurement.riseCm),
  };
}

// ====================================================================
// 3. DIMENSION-LEVEL COMPATIBILITY SCORING
// ====================================================================

/**
 * Score a single dimension comparison.
 *
 * @param bodyValue    - Body measurement (cm). null = user has not entered it.
 * @param garmentValue - Garment measurement (cm, already normalised). null = not provided.
 * @param easeRange    - Acceptable ease range for this fit preference.
 * @param stretchReduction - cm to reduce minimum ease requirement for stretch fabrics.
 * @param dimensionKey - Key for label lookup.
 * @param weight       - Dimension weight within this category.
 *
 * Ease is always: garmentValue − bodyValue (for circumferences).
 * For lengths (inseam, sleeve, rise, length): same formula.
 * Score: 100 if ease is within ideal band; decays at edges; 0 if completely outside.
 */
function scoreDimension(
  bodyValue: number | null,
  garmentValue: number | null,
  easeRange: { minEaseCm: number; maxEaseCm: number },
  stretchReduction: number,
  dimensionKey: string,
  weight: number
): DimensionCompatibility {
  const label = DIMENSION_LABELS[dimensionKey] ?? dimensionKey;
  const effectiveMin = easeRange.minEaseCm - stretchReduction;

  if (garmentValue === null) {
    return {
      dimensionKey, dimensionLabel: label,
      bodyValueCm: bodyValue, garmentValueCm: null,
      easeCm: null, dimensionScore: null,
      assessment: "dimension_missing_garment",
      assessmentNote: "Garment measurement not documented for this size.",
      weight,
    };
  }

  if (bodyValue === null) {
    return {
      dimensionKey, dimensionLabel: label,
      bodyValueCm: null, garmentValueCm: garmentValue,
      easeCm: null, dimensionScore: null,
      assessment: "dimension_missing_body",
      assessmentNote: "This body measurement has not been recorded in your profile.",
      weight,
    };
  }

  const ease = Number((garmentValue - bodyValue).toFixed(2));
  const min = effectiveMin;
  const max = easeRange.maxEaseCm;
  const midRange = (min + max) / 2;
  const rangeHalf = (max - min) / 2;

  let score: number;
  let assessment: DimensionAssessment;
  let note: string;

  // Hard limits: 4 cm below min or 12 cm above max = complete reject
  const HARD_TIGHT = min - 4;
  const HARD_LOOSE = max + 12;

  if (ease < HARD_TIGHT) {
    score = 0;
    assessment = "too_tight";
    note = `Garment is ${Math.abs(ease).toFixed(1)} cm smaller than body. Will not fit under this preference.`;
  } else if (ease > HARD_LOOSE) {
    score = 0;
    assessment = "too_loose";
    note = `Ease of ${ease.toFixed(1)} cm exceeds maximum for desired fit by ${(ease - max).toFixed(1)} cm.`;
  } else if (ease >= min && ease <= max) {
    // Within ideal range — score 70–100 based on distance from midpoint
    const distFromMid = Math.abs(ease - midRange);
    score = Math.max(70, 100 - (distFromMid / Math.max(rangeHalf, 0.001)) * 30);
    assessment = ease <= (min + rangeHalf * 0.6) ? "excellent" : "good";
    note = ease < midRange
      ? `${label} ease is ${ease.toFixed(1)} cm — snug end of ${getPreferenceName(ease, min, max)} fit.`
      : `${label} ease is ${ease.toFixed(1)} cm — comfortable within configured range.`;
  } else if (ease < min) {
    // Below minimum — borderline tight
    const deficit = min - ease;
    score = Math.max(10, 50 - (deficit / 4) * 40);
    assessment = "borderline_tight";
    note = `${label} ease is ${ease.toFixed(1)} cm — ${deficit.toFixed(1)} cm below configured minimum. Will feel snug.`;
  } else {
    // Above maximum — borderline loose
    const excess = ease - max;
    score = Math.max(10, 50 - (excess / 12) * 40);
    assessment = "borderline_loose";
    note = `${label} ease is ${ease.toFixed(1)} cm — ${excess.toFixed(1)} cm above configured maximum. Slightly generous.`;
  }

  return {
    dimensionKey, dimensionLabel: label,
    bodyValueCm: bodyValue, garmentValueCm: garmentValue,
    easeCm: ease, dimensionScore: Number(score.toFixed(1)),
    assessment, assessmentNote: note, weight,
  };
}

function getPreferenceName(ease: number, min: number, max: number): string {
  const mid = (min + max) / 2;
  return ease < mid ? "snug" : "relaxed";
}

// ====================================================================
// 4. SIZE COMPATIBILITY SCORING
// ====================================================================

/**
 * Score all sizes for a product against the user's body measurements.
 */
export function scoreAllSizes(
  body: NormalisedBodyMeasurements,
  garmentSizes: NormalisedGarmentMeasurements[],
  categorySlug: string,
  fitPreference: FitPreferenceKey,
  stretchLevel: StretchLevel | null
): SizeCompatibilityResult[] {
  const rule = CATEGORY_FIT_RULES[categorySlug];
  if (!rule) {
    // Unknown category — return empty
    return [];
  }

  const stretchReduction = STRETCH_EASE_REDUCTION[stretchLevel ?? "None"];

  return garmentSizes.map((gs): SizeCompatibilityResult => {
    const dimensions: DimensionCompatibility[] = [];
    let weightedScoreSum = 0;
    let totalWeight = 0;
    let scoredDimensions = 0;
    let blockingMissing = 0;

    for (const dim of rule.dimensions) {
      const gKey = dim.dimensionKey as keyof NormalisedGarmentMeasurements;
      const garmentVal = gs[gKey] as number | null;

      // Map garment key to body key
      const bodyKey = garmentKeyToBodyKey(gKey);
      const bodyVal = bodyKey ? (body[bodyKey] as number | null) : null;

      // Ease range for this dimension + preference
      const easeRange = rule.easeRanges[fitPreference]?.[dim.dimensionKey];
      if (!easeRange) continue;

      // Apply stretch reduction only to circumference dimensions
      const effectiveStretchReduction = isCircumferenceDimension(gKey) ? stretchReduction : 0;

      const dimResult = scoreDimension(
        bodyVal, garmentVal, easeRange, effectiveStretchReduction,
        dim.dimensionKey, dim.weight
      );

      dimensions.push(dimResult);

      if (dimResult.assessment === "dimension_missing_garment" ||
          dimResult.assessment === "dimension_missing_body") {
        if (dim.isBlockingIfMissing) blockingMissing++;
        continue;
      }

      if (dimResult.assessment === "too_tight" || dimResult.assessment === "too_loose") {
        // Still counts in score (as 0)
        weightedScoreSum += 0;
        totalWeight += dim.weight;
        scoredDimensions++;
        continue;
      }

      if (dimResult.dimensionScore !== null) {
        weightedScoreSum += dimResult.dimensionScore * dim.weight;
        totalWeight += dim.weight;
        scoredDimensions++;
      }
    }

    const isScorable = blockingMissing === 0 && scoredDimensions > 0;
    const rawScore = totalWeight > 0 ? weightedScoreSum / totalWeight : 0;
    const compatibilityScore = Number(Math.min(100, rawScore).toFixed(1));

    return {
      garmentSizeId: gs.garmentSizeId,
      sizeLabel: gs.sizeLabel,
      sortOrder: gs.sortOrder,
      compatibilityScore,
      scoreableDimensions: scoredDimensions,
      blockingMissingCount: blockingMissing,
      dimensions,
      predictedFit: describeFit(compatibilityScore, fitPreference, dimensions),
      isScorable,
    };
  });
}

function garmentKeyToBodyKey(gKey: string): keyof NormalisedBodyMeasurements | null {
  const map: Record<string, keyof NormalisedBodyMeasurements> = {
    chestCm:         "chestCm",
    waistCm:         "waistCm",
    hipCm:           "hipsCm",
    neckCm:          "neckCm",
    thighCm:         "thighCm",
    shoulderWidthCm: "shoulderWidthCm",
    sleeveLengthCm:  "sleeveLengthCm",
    inseamCm:        "inseamCm",
    riseCm:          "inseamCm", // no direct rise body key — use as secondary if available
    garmentLengthCm: "heightCm", // length is not directly compared to height in scoring
  };
  return map[gKey] ?? null;
}

const CIRCUMFERENCE_KEYS = new Set(["chestCm", "waistCm", "hipCm", "neckCm", "thighCm"]);
function isCircumferenceDimension(key: string): boolean {
  return CIRCUMFERENCE_KEYS.has(key);
}

function describeFit(score: number, pref: FitPreferenceKey, dims: DimensionCompatibility[]): string {
  const hasTight = dims.some(d => d.assessment === "too_tight" || d.assessment === "borderline_tight");
  const hasLoose = dims.some(d => d.assessment === "too_loose" || d.assessment === "borderline_loose");

  if (score >= 85) return `Excellent ${pref.toLowerCase()} fit`;
  if (score >= 70) return hasTight ? `Good fit, slightly tight in places` : hasLoose ? `Good fit, slightly relaxed in places` : `Good ${pref.toLowerCase()} fit`;
  if (score >= 50) return hasTight ? `Borderline — may feel tight` : `Borderline — generous fit`;
  return `Poor compatibility for ${pref.toLowerCase()} preference`;
}

// ====================================================================
// 5. CONFIDENCE ASSESSMENT
// ====================================================================

export function assessConfidence(
  scored: SizeCompatibilityResult[],
  body: NormalisedBodyMeasurements,
  categorySlug: string,
  isProductVerified: boolean
): { level: ConfidenceLevel; explanation: string; notes: string[] } {
  const notes: string[] = [];

  if (!isProductVerified) {
    return {
      level: "no_recommendation",
      explanation: "This product's garment measurements have not been verified. Recommendations are only generated from verified data.",
      notes: ["Product verification status: unverified."],
    };
  }

  const rule = CATEGORY_FIT_RULES[categorySlug];
  if (!rule) {
    return {
      level: "no_recommendation",
      explanation: "No fit rules are configured for this clothing category.",
      notes: [],
    };
  }

  // Check for required body measurements
  const missingRequired = rule.requiredBodyKeys.filter(k => !body[k]);
  if (missingRequired.length > 0) {
    return {
      level: "no_recommendation",
      explanation: `Required body measurements are missing: ${missingRequired.map(k => DIMENSION_LABELS[k] ?? k).join(", ")}. Please update your body profile.`,
      notes: missingRequired.map(k => `Missing: ${DIMENSION_LABELS[k] ?? k}`),
    };
  }

  const scorableCount = scored.filter(s => s.isScorable).length;
  if (scorableCount === 0) {
    return {
      level: "no_recommendation",
      explanation: "None of the available sizes have sufficient garment measurements to generate a reliable recommendation.",
      notes: ["All sizes are missing required garment measurement data."],
    };
  }

  // Count optional body measurements available
  const optionalPresent = rule.optionalBodyKeys.filter(k => body[k] !== null && body[k] !== undefined).length;
  const optionalTotal = rule.optionalBodyKeys.length;
  const optionalRatio = optionalTotal > 0 ? optionalPresent / optionalTotal : 1;

  if (optionalRatio < 0.3) {
    notes.push(`Only ${optionalPresent} of ${optionalTotal} optional measurements are available.`);
  }

  // Check for missing garment dimensions in best size
  const best = scored.reduce((a, b) => (b.compatibilityScore > a.compatibilityScore ? b : a));
  const missingGarmentDims = best.dimensions.filter(d => d.assessment === "dimension_missing_garment").length;
  if (missingGarmentDims > 0) {
    notes.push(`${missingGarmentDims} dimension(s) not documented by the brand for the recommended size.`);
  }

  if (optionalRatio >= 0.6 && missingGarmentDims === 0 && notes.length === 0) {
    return { level: "high", explanation: "All required measurements are present and garment data is complete.", notes };
  }

  if (optionalRatio >= 0.3 || missingGarmentDims <= 1) {
    return {
      level: "moderate",
      explanation: "Core measurements are present. Some optional dimensions or garment data are incomplete.",
      notes,
    };
  }

  return {
    level: "low",
    explanation: "Recommendation is based on limited measurement data. Add more body measurements for improved accuracy.",
    notes,
  };
}

// ====================================================================
// 6. MISSING BODY MEASUREMENT COLLECTOR
// ====================================================================

export function getMissingBodyMeasurements(
  body: NormalisedBodyMeasurements,
  categorySlug: string
): string[] {
  const rule = CATEGORY_FIT_RULES[categorySlug];
  if (!rule) return [];

  const missing: string[] = [];
  for (const k of rule.requiredBodyKeys) {
    if (!body[k]) {
      missing.push(DIMENSION_LABELS[k as string] ?? String(k));
    }
  }
  for (const k of rule.optionalBodyKeys) {
    if (!body[k]) {
      missing.push(`${DIMENSION_LABELS[k as string] ?? String(k)} (optional — improves accuracy)`);
    }
  }
  return missing;
}

// ====================================================================
// 7. EXPLANATION GENERATION
// ====================================================================

function generatePrimaryExplanation(
  best: SizeCompatibilityResult,
  fitPreference: FitPreferenceKey
): string {
  const score = best.compatibilityScore;
  const sizeName = best.sizeLabel;

  if (score >= 85) {
    return `Size ${sizeName} provides excellent compatibility with your body measurements under your selected ${fitPreference.toLowerCase()} fit preference. All key dimensions align within the configured ideal ease range.`;
  }
  if (score >= 70) {
    const borderlineNote = best.dimensions.some(d => d.assessment === "borderline_tight")
      ? " Some dimensions are slightly tight — consider the alternative size if you prefer more ease."
      : "";
    return `Size ${sizeName} is a good match for your body measurements with a ${fitPreference.toLowerCase()} preference.${borderlineNote}`;
  }
  if (score >= 50) {
    return `Size ${sizeName} offers partial compatibility. This is the closest available size, but some dimensions fall outside the ideal range for your ${fitPreference.toLowerCase()} preference.`;
  }
  return `Size ${sizeName} is the closest available option, though the fit may not match your ${fitPreference.toLowerCase()} preference well. Consider consulting the brand's size guide directly.`;
}

function generateAlternativeExplanation(
  primary: SizeCompatibilityResult,
  alternative: SizeCompatibilityResult
): string {
  const diff = primary.compatibilityScore - alternative.compatibilityScore;
  const altDims = alternative.dimensions;
  const tight = altDims.filter(d => d.assessment === "borderline_tight" || d.assessment === "too_tight");
  const loose = altDims.filter(d => d.assessment === "borderline_loose" || d.assessment === "too_loose");

  let tradeOff = "";
  if (tight.length > 0) {
    tradeOff = ` This size is tighter in: ${tight.map(d => d.dimensionLabel).join(", ")}.`;
  } else if (loose.length > 0) {
    tradeOff = ` This size offers more ease in: ${loose.map(d => d.dimensionLabel).join(", ")}.`;
  }

  return `Size ${alternative.sizeLabel} is the next closest match (${diff.toFixed(1)} pts lower compatibility).${tradeOff} Choose this if you prefer a different fit in those areas.`;
}

// ====================================================================
// 8. MAIN ENGINE ENTRY POINT
// ====================================================================

export interface EngineInput {
  productId: string;
  categorySlug: string;
  isProductVerified: boolean;
  stretchLevel: StretchLevel | null;
  body: NormalisedBodyMeasurements;
  garmentSizes: NormalisedGarmentMeasurements[];
  fitPreference: FitPreferenceKey;
}

/**
 * Compute a deterministic size recommendation.
 *
 * This is the single entry point for the engine.
 * It has no database access — all DB calls are done in the server action layer.
 */
export function computeRecommendation(input: EngineInput): SizeRecommendationResult {
  const {
    productId, categorySlug, isProductVerified,
    stretchLevel, body, garmentSizes, fitPreference,
  } = input;

  const missingBodyMeasurements = getMissingBodyMeasurements(body, categorySlug);
  const scored = scoreAllSizes(body, garmentSizes, categorySlug, fitPreference, stretchLevel);
  const confidence = assessConfidence(scored, body, categorySlug, isProductVerified);

  if (confidence.level === "no_recommendation") {
    return {
      productId, categorySlug, fitPreference,
      algorithmVersion: ALGORITHM_VERSION,
      isRecommendationPossible: false,
      primaryRecommendation: null,
      alternativeRecommendation: null,
      confidenceLevel: "no_recommendation",
      confidenceExplanation: confidence.explanation,
      bodyMeasurementsUsed: {},
      dataQualityNotes: confidence.notes,
      missingBodyMeasurements,
      algorithmVersion2: ALGORITHM_VERSION,
    };
  }

  // Sort scorable sizes by score descending, then sort order ascending (tie-break)
  const sortedScored = [...scored]
    .filter(s => s.isScorable)
    .sort((a, b) => {
      const diff = b.compatibilityScore - a.compatibilityScore;
      if (Math.abs(diff) > 0.5) return diff;
      return a.sortOrder - b.sortOrder;
    });

  if (sortedScored.length === 0) {
    return {
      productId, categorySlug, fitPreference,
      algorithmVersion: ALGORITHM_VERSION,
      isRecommendationPossible: false,
      primaryRecommendation: null,
      alternativeRecommendation: null,
      confidenceLevel: "no_recommendation",
      confidenceExplanation: "No sizes have sufficient garment data for a comparison.",
      bodyMeasurementsUsed: {},
      dataQualityNotes: confidence.notes,
      missingBodyMeasurements,
      algorithmVersion2: ALGORITHM_VERSION,
    };
  }

  const [primary, altCandidate] = sortedScored;

  const bodyMeasurementsUsed: Partial<NormalisedBodyMeasurements> = {
    recordId: body.recordId,
    updatedAt: body.updatedAt,
    ...(body.chestCm         != null ? { chestCm: body.chestCm }               : {}),
    ...(body.waistCm         != null ? { waistCm: body.waistCm }               : {}),
    ...(body.hipsCm          != null ? { hipsCm: body.hipsCm }                 : {}),
    ...(body.shoulderWidthCm != null ? { shoulderWidthCm: body.shoulderWidthCm } : {}),
    ...(body.neckCm          != null ? { neckCm: body.neckCm }                 : {}),
    ...(body.sleeveLengthCm  != null ? { sleeveLengthCm: body.sleeveLengthCm } : {}),
    ...(body.inseamCm        != null ? { inseamCm: body.inseamCm }             : {}),
    ...(body.thighCm         != null ? { thighCm: body.thighCm }               : {}),
  };

  return {
    productId, categorySlug, fitPreference,
    algorithmVersion: ALGORITHM_VERSION,
    isRecommendationPossible: true,

    primaryRecommendation: {
      sizeLabel: primary.sizeLabel,
      garmentSizeId: primary.garmentSizeId,
      compatibilityScore: primary.compatibilityScore,
      predictedFit: primary.predictedFit,
      explanation: generatePrimaryExplanation(primary, fitPreference),
      dimensions: primary.dimensions,
    },

    alternativeRecommendation: altCandidate ? {
      sizeLabel: altCandidate.sizeLabel,
      garmentSizeId: altCandidate.garmentSizeId,
      compatibilityScore: altCandidate.compatibilityScore,
      tradeOffExplanation: generateAlternativeExplanation(primary, altCandidate),
      dimensions: altCandidate.dimensions,
    } : null,

    confidenceLevel: confidence.level,
    confidenceExplanation: confidence.explanation,
    bodyMeasurementsUsed,
    dataQualityNotes: confidence.notes,
    missingBodyMeasurements,
    algorithmVersion2: ALGORITHM_VERSION,
  };
}

