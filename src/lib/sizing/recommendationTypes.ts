/**
 * FITLY Universal Size Recommendation Engine — Types
 *
 * All types used exclusively by the sizing intelligence module.
 * Engine inputs/outputs are strictly typed. No fabricated data.
 */

import { StretchLevel, MeasurementType } from "@/types";

// ====================================================================
// ALGORITHM VERSION
// ====================================================================
export const ALGORITHM_VERSION = "1.0.0";

// ====================================================================
// ENGINE INPUT TYPES
// ====================================================================

/** Body measurements normalised to centimetres (our canonical unit) */
export interface NormalisedBodyMeasurements {
  /** Source record ID from body_measurements table */
  recordId: string;
  updatedAt: string;

  // Circumference measurements (cm)
  chestCm: number | null;
  waistCm: number | null;
  hipsCm: number | null;
  neckCm: number | null;
  thighCm: number | null;

  // Linear / length measurements (cm)
  shoulderWidthCm: number | null;
  sleeveLengthCm: number | null;
  inseamCm: number | null;
  heightCm: number | null;
}

/** Garment measurements normalised to circumferences (cm) for comparison */
export interface NormalisedGarmentMeasurements {
  /** Source garment_measurements record ID */
  recordId: string;
  garmentSizeId: string;
  sizeLabel: string;
  sortOrder: number;

  /** Measurement type from source record — governs normalisation path */
  sourceMeasurementType: MeasurementType;

  // All values below are resolved to garment circumference or garment
  // linear length equivalents. null = not available for this size.
  chestCm: number | null;
  waistCm: number | null;
  hipCm: number | null;
  neckCm: number | null;
  thighCm: number | null;
  shoulderWidthCm: number | null;
  garmentLengthCm: number | null;
  sleeveLengthCm: number | null;
  inseamCm: number | null;
  riseCm: number | null;
}

// ====================================================================
// ENGINE CONFIGURATION TYPES
// ====================================================================

/** Ease thresholds per fit preference, per measurement dimension */
export interface EaseRange {
  /** Minimum acceptable ease (negative = garment smaller than body) */
  minEaseCm: number;
  /** Maximum ease before fit becomes too loose */
  maxEaseCm: number;
}

/** Scoring weight for a dimension within a category */
export interface DimensionWeight {
  dimensionKey: keyof NormalisedGarmentMeasurements;
  /** Weight 0–1, all primary weights must sum to 1 within a category */
  weight: number;
  /** Whether absence of this dimension blocks recommendation entirely */
  isBlockingIfMissing: boolean;
}

/** Full category fit rule configuration */
export interface CategoryFitRule {
  categorySlug: string;
  categoryName: string;
  /** Keys the user must have for the recommendation to proceed */
  requiredBodyKeys: (keyof NormalisedBodyMeasurements)[];
  /** Keys that improve confidence but do not block */
  optionalBodyKeys: (keyof NormalisedBodyMeasurements)[];
  /** Weighted scoring dimensions */
  dimensions: DimensionWeight[];
  /** Ease ranges indexed by fit preference */
  easeRanges: Record<FitPreferenceKey, Record<string, EaseRange>>;
  /** Shoulder width is a linear match (not circumference ease) */
  useLinearShoulderMatch: boolean;
}

/** Fit preferences available to user at recommendation time */
export type FitPreferenceKey = "Slim" | "Regular" | "Relaxed" | "Oversized";

// ====================================================================
// STRETCH ADJUSTMENT FACTORS
// ====================================================================

/** Reduction to effective ease requirements when garment has stretch */
export const STRETCH_EASE_REDUCTION: Record<StretchLevel, number> = {
  None: 0,
  Low: 1.5,
  Medium: 3,
  High: 5,
};

// ====================================================================
// ENGINE OUTPUT TYPES
// ====================================================================

/** Compatibility result for a single measurement dimension */
export interface DimensionCompatibility {
  dimensionKey: string;
  dimensionLabel: string;
  bodyValueCm: number | null;
  garmentValueCm: number | null;
  /** ease = garment − body (circumference); or difference for lengths */
  easeCm: number | null;
  /** Normalised score 0–100 for this dimension */
  dimensionScore: number | null;
  assessment: DimensionAssessment;
  assessmentNote: string;
  weight: number;
}

export type DimensionAssessment =
  | "excellent"        // Ease is ideal for the selected fit preference
  | "good"             // Ease is within acceptable tolerance
  | "borderline_tight" // Below minimum ease but above hard limit
  | "borderline_loose" // Above maximum ease but within soft ceiling
  | "too_tight"        // Will not fit; ease is below hard limit
  | "too_loose"        // Garment much larger than body; aesthetically problematic
  | "dimension_missing_garment"  // Garment data not available for this dimension
  | "dimension_missing_body"     // User has not entered this body measurement
  | "incompatible_type";         // Cannot compare (e.g. flat width without conversion flag)

/** Full score result for a single garment size */
export interface SizeCompatibilityResult {
  garmentSizeId: string;
  sizeLabel: string;
  sortOrder: number;
  /** Weighted composite compatibility score 0–100 */
  compatibilityScore: number;
  /** Count of scoreable primary dimensions */
  scoreableDimensions: number;
  /** Count of blocking-missing dimensions */
  blockingMissingCount: number;
  /** Individual dimension breakdowns */
  dimensions: DimensionCompatibility[];
  /** Human-readable fit description for this size */
  predictedFit: string;
  /** Whether this size is scoreable at all */
  isScorable: boolean;
}

/** Confidence level for the recommendation */
export type ConfidenceLevel = "high" | "moderate" | "low" | "no_recommendation";

/** Final recommendation output */
export interface SizeRecommendationResult {
  productId: string;
  categorySlug: string;
  fitPreference: FitPreferenceKey;
  algorithmVersion: string;

  /** Whether a reliable recommendation was possible */
  isRecommendationPossible: boolean;

  /** Primary recommended size (null if no_recommendation) */
  primaryRecommendation: {
    sizeLabel: string;
    garmentSizeId: string;
    compatibilityScore: number;
    predictedFit: string;
    explanation: string;
    dimensions: DimensionCompatibility[];
  } | null;

  /** Next-best alternative (null if only one scoreable size) */
  alternativeRecommendation: {
    sizeLabel: string;
    garmentSizeId: string;
    compatibilityScore: number;
    tradeOffExplanation: string;
    dimensions: DimensionCompatibility[];
  } | null;

  /** Overall confidence level */
  confidenceLevel: ConfidenceLevel;

  /** Human-readable confidence explanation */
  confidenceExplanation: string;

  /** Body measurements used (non-null fields only) */
  bodyMeasurementsUsed: Partial<NormalisedBodyMeasurements>;

  /** Data quality notes */
  dataQualityNotes: string[];

  /** Measurements the user must complete for a reliable recommendation */
  missingBodyMeasurements: string[];

  /** Algorithm version tag for audit */
  algorithmVersion2: string; // kept as separate field for schema compat
}

