import {
  CoreMeasurementKey,
  AdditionalMeasurementKey,
  BiometricMeasurementKey,
  MeasurementKey,
  MeasurementUnit,
  MeasurementGuidance,
  MeasurementDelta,
  ProfileCompletionStats,
  MeasurementSnapshot,
} from "@/types";

// ==============================================================================
// 1. EXACT UNIT CONVERSION CONSTANTS & UTILITIES
// ==============================================================================
export const INCH_IN_CM = 2.54;
export const KG_IN_LBS = 2.2046226218;

/**
 * Converts Centimeters to Inches
 */
export function cmToIn(cm: number, precision: number = 1): number {
  if (isNaN(cm) || cm <= 0) return 0;
  const inches = cm / INCH_IN_CM;
  return Number(inches.toFixed(precision));
}

/**
 * Converts Inches to Centimeters
 */
export function inToCm(inches: number, precision: number = 1): number {
  if (isNaN(inches) || inches <= 0) return 0;
  const cm = inches * INCH_IN_CM;
  return Number(cm.toFixed(precision));
}

/**
 * Converts Kilograms to Pounds
 */
export function kgToLbs(kg: number, precision: number = 1): number {
  if (isNaN(kg) || kg <= 0) return 0;
  const lbs = kg * KG_IN_LBS;
  return Number(lbs.toFixed(precision));
}

/**
 * Converts Pounds to Kilograms
 */
export function lbsToKg(lbs: number, precision: number = 1): number {
  if (isNaN(lbs) || lbs <= 0) return 0;
  const kg = lbs / KG_IN_LBS;
  return Number(kg.toFixed(precision));
}

/**
 * Converts canonical metric storage value (cm/kg) into display value
 */
export function canonicalToDisplay(
  metricValue: number | null | undefined,
  fieldKey: MeasurementKey,
  unit: MeasurementUnit
): number | null {
  if (metricValue === null || metricValue === undefined || isNaN(metricValue)) {
    return null;
  }

  if (fieldKey === "weight_kg") {
    // Weight: metric is kg, imperial is lbs
    return unit === "in" ? kgToLbs(metricValue) : Number(metricValue.toFixed(1));
  }

  // Length: metric is cm, imperial is in
  return unit === "in" ? cmToIn(metricValue) : Number(metricValue.toFixed(1));
}

/**
 * Converts user input in current unit into canonical metric storage value (cm/kg)
 */
export function displayToCanonical(
  inputValue: number | null | undefined,
  fieldKey: MeasurementKey,
  unit: MeasurementUnit
): number | null {
  if (inputValue === null || inputValue === undefined || isNaN(inputValue)) {
    return null;
  }

  if (fieldKey === "weight_kg") {
    return unit === "in" ? lbsToKg(inputValue) : Number(inputValue.toFixed(2));
  }

  return unit === "in" ? inToCm(inputValue) : Number(inputValue.toFixed(2));
}

/**
 * Formats a measurement value with its unit label for display
 */
export function formatMeasurementValue(
  metricValue: number | null | undefined,
  fieldKey: MeasurementKey,
  unit: MeasurementUnit
): string {
  const displayVal = canonicalToDisplay(metricValue, fieldKey, unit);
  if (displayVal === null) return "Not recorded";

  if (fieldKey === "weight_kg") {
    const unitLabel = unit === "in" ? "lbs" : "kg";
    return `${displayVal} ${unitLabel}`;
  }

  return `${displayVal} ${unit}`;
}

// ==============================================================================
// 2. MEASUREMENT METADATA & EXPERT FIT GUIDANCE CATALOGUE
// ==============================================================================
export const CORE_MEASUREMENT_KEYS: CoreMeasurementKey[] = [
  "height_cm",
  "chest_cm",
  "waist_cm",
  "hips_cm",
  "shoulder_width_cm",
];

export const ADDITIONAL_MEASUREMENT_KEYS: AdditionalMeasurementKey[] = [
  "neck_cm",
  "upper_arm_cm",
  "sleeve_length_cm",
  "inseam_cm",
  "thigh_cm",
  "outseam_cm",
  "torso_length_cm",
];

export const BIOMETRIC_KEYS: BiometricMeasurementKey[] = ["weight_kg"];

export const ALL_MEASUREMENT_KEYS: MeasurementKey[] = [
  ...CORE_MEASUREMENT_KEYS,
  ...ADDITIONAL_MEASUREMENT_KEYS,
  ...BIOMETRIC_KEYS,
];

export const MEASUREMENT_CATALOGUE: Record<MeasurementKey, MeasurementGuidance> = {
  height_cm: {
    key: "height_cm",
    label: "Height",
    category: "core",
    unitCategory: "length",
    shortDescription: "Total vertical body stature from crown to floor.",
    instructions:
      "Stand bare-foot with heels, buttocks, and upper back touching a flat, vertical wall. Look straight ahead with chin level.",
    tapePlacement:
      "Place a flat book or ruler horizontally on top of your head and mark the wall, then measure down to the floor.",
    bodyPosture: "Upright, relaxed posture, feet flat and together, natural breath.",
    commonMistakes: [
      "Wearing shoes, thick socks, or hats during measurement",
      "Tilting the head up or down instead of keeping eyesight level",
      "Slouching shoulders or arching the lower back away from the wall",
    ],
    minCm: 50,
    maxCm: 260,
    minIn: 19.7,
    maxIn: 102.4,
  },
  chest_cm: {
    key: "chest_cm",
    label: "Chest Circumference",
    category: "core",
    unitCategory: "length",
    shortDescription: "Fullest circumference of the bust / chest area.",
    instructions:
      "Wrap the measuring tape horizontally around your upper torso, across the fullest part of the chest / bustline and beneath the armpits.",
    tapePlacement:
      "Keep the tape snug against the body and perfectly horizontal across both shoulder blades in the back.",
    bodyPosture: "Stand naturally with arms relaxed at your sides. Breathe normally; do not puff or hold your breath.",
    commonMistakes: [
      "Allowing the tape to sag down behind your back",
      "Pulling the tape so tight that it pinches into the skin",
      "Inhaling deeply and expanding the ribcage artificially",
    ],
    minCm: 40,
    maxCm: 220,
    minIn: 15.7,
    maxIn: 86.6,
  },
  waist_cm: {
    key: "waist_cm",
    label: "Waist Circumference",
    category: "core",
    unitCategory: "length",
    shortDescription: "Natural waistline above the hip bones.",
    instructions:
      "Locate the narrowest part of your torso, typically 2.5–5 cm (1–2 inches) above the belly button. Wrap the tape around this line.",
    tapePlacement:
      "Horizontal around your natural waist. If unable to find the natural indentation, bend sideways to find where your torso creases.",
    bodyPosture: "Stand straight with relaxed abdominal muscles. Do not suck in your stomach.",
    commonMistakes: [
      "Measuring at the low-rise belt line instead of the natural waist",
      "Sucking in your stomach, which results in uncomfortably tight garments",
      "Twisting the tape measure along the back",
    ],
    minCm: 40,
    maxCm: 220,
    minIn: 15.7,
    maxIn: 86.6,
  },
  hips_cm: {
    key: "hips_cm",
    label: "Hip Circumference",
    category: "core",
    unitCategory: "length",
    shortDescription: "Fullest horizontal circumference around the hips and seat.",
    instructions:
      "Stand with heels together and wrap the measuring tape around the widest part of your hips and the fullest prominence of your glutes.",
    tapePlacement:
      "Level horizontal circle around the lower pelvis and buttocks. Check in a mirror that the tape is parallel to the floor.",
    bodyPosture: "Feet close together, weight distributed evenly across both legs.",
    commonMistakes: [
      "Measuring too high near the pelvic hip bone instead of the fullest seat contour",
      "Standing with feet spread wide apart, which distorts hip width",
      "Allowing the tape to angle upwards or downwards in back",
    ],
    minCm: 40,
    maxCm: 240,
    minIn: 15.7,
    maxIn: 94.5,
  },
  shoulder_width_cm: {
    key: "shoulder_width_cm",
    label: "Shoulder Width",
    category: "core",
    unitCategory: "length",
    shortDescription: "Distance across the back between the acromion bone tips.",
    instructions:
      "Measure across the back from the bony point at the top of one shoulder across the gentle curve of your neck to the opposite point.",
    tapePlacement:
      "From acromion to acromion point across the base of the back of the neck. Having a partner assist provides the best accuracy.",
    bodyPosture: "Stand relaxed with arms down naturally. Do not hunch or squeeze your shoulder blades together.",
    commonMistakes: [
      "Measuring across the front of the chest instead of across the back",
      "Pulling a straight line in the air rather than following the curve of the shoulders",
      "Shrugging the shoulders upward",
    ],
    minCm: 20,
    maxCm: 90,
    minIn: 7.9,
    maxIn: 35.4,
  },
  neck_cm: {
    key: "neck_cm",
    label: "Neck Circumference",
    category: "additional",
    unitCategory: "length",
    shortDescription: "Base circumference of the neck for tailored collars.",
    instructions:
      "Place the tape measure around the base of the neck where a shirt collar naturally rests, just above the collarbone notch.",
    tapePlacement: "Lightly circle the neck with one index finger inserted under the tape to ensure comfortable breathing room.",
    bodyPosture: "Head upright and centered, looking forward horizontally.",
    commonMistakes: [
      "Measuring too high right under the chin",
      "Pulling the tape tight without allowing for natural swallow clearance",
    ],
    minCm: 20,
    maxCm: 70,
    minIn: 7.9,
    maxIn: 27.6,
  },
  upper_arm_cm: {
    key: "upper_arm_cm",
    label: "Upper Arm (Bicep)",
    category: "additional",
    unitCategory: "length",
    shortDescription: "Fullest circumference of the bicep for tailored sleeves.",
    instructions:
      "Measure around the thickest part of your upper arm while keeping your arm hanging down naturally at your side.",
    tapePlacement: "Horizontal loop around the widest contour of the bicep and tricep.",
    bodyPosture: "Relaxed arm hanging naturally, do not flex the bicep.",
    commonMistakes: [
      "Flexing the bicep unless specifically ordering performance compression wear",
      "Angling the tape diagonally across the arm",
    ],
    minCm: 15,
    maxCm: 75,
    minIn: 5.9,
    maxIn: 29.5,
  },
  sleeve_length_cm: {
    key: "sleeve_length_cm",
    label: "Sleeve Length",
    category: "additional",
    unitCategory: "length",
    shortDescription: "Length from the center back of the neck down to the wrist.",
    instructions:
      "Place one end of the tape at the prominent vertebra at the center base of your neck, lead it over the shoulder point, down along the arm to the wrist bone.",
    tapePlacement: "Along the contour of the slightly bent arm to the wrist bone.",
    bodyPosture: "Slight bend in the elbow with hand resting comfortably on hip.",
    commonMistakes: [
      "Starting at the shoulder tip instead of the center back of the neck (FITLY uses standard international tailoring sleeve spec)",
      "Measuring with a completely straight or fully bent arm",
    ],
    minCm: 25,
    maxCm: 120,
    minIn: 9.8,
    maxIn: 47.2,
  },
  inseam_cm: {
    key: "inseam_cm",
    label: "Inseam Length",
    category: "additional",
    unitCategory: "length",
    shortDescription: "Inner leg seam from crotch junction to the ankle bone.",
    instructions:
      "Measure along the inside of your leg from the highest point of the crotch down to the top of your ankle bone or desired trouser break.",
    tapePlacement: "Straight vertical line down the inner leg seam to the ankle.",
    bodyPosture: "Stand straight against a wall with feet shoulder-width apart without shoes.",
    commonMistakes: [
      "Bending down while measuring yourself (use a partner or measure a favorite pair of well-fitting trousers laid flat)",
      "Wearing shoes during measurement",
    ],
    minCm: 25,
    maxCm: 130,
    minIn: 9.8,
    maxIn: 51.2,
  },
  thigh_cm: {
    key: "thigh_cm",
    label: "Thigh Circumference",
    category: "additional",
    unitCategory: "length",
    shortDescription: "Fullest horizontal contour of the upper thigh.",
    instructions:
      "Wrap the tape around the fullest part of the thigh, usually 2–3 cm below the gluteal fold / crotch line.",
    tapePlacement: "Horizontal loop around the upper thigh.",
    bodyPosture: "Stand with equal weight on both feet, legs relaxed.",
    commonMistakes: [
      "Measuring mid-thigh near the knee where trousers are naturally looser",
      "Pulling tape too tight into softer tissue",
    ],
    minCm: 25,
    maxCm: 120,
    minIn: 9.8,
    maxIn: 47.2,
  },
  outseam_cm: {
    key: "outseam_cm",
    label: "Outseam (Trouser Length)",
    category: "additional",
    unitCategory: "length",
    shortDescription: "Distance from waistband down along the outer hip to the ankle.",
    instructions:
      "Measure from where you wear your trouser waistband, straight down the outside of your hip and leg to the bottom hem or ankle.",
    tapePlacement: "Vertical down the outer side seam.",
    bodyPosture: "Stand tall with feet flat.",
    commonMistakes: [
      "Measuring from natural waist if you prefer wearing mid-rise or low-rise trousers",
      "Looking down while measuring, which bends the hip and shortens the measurement",
    ],
    minCm: 35,
    maxCm: 170,
    minIn: 13.8,
    maxIn: 66.9,
  },
  torso_length_cm: {
    key: "torso_length_cm",
    label: "Torso Length",
    category: "additional",
    unitCategory: "length",
    shortDescription: "Vertical distance from shoulder/collarbone base down to the natural waist or hip.",
    instructions:
      "Measure vertically from the base of your neck at the shoulder seam straight down the front or back to your natural waistline.",
    tapePlacement: "Vertical along the torso from high shoulder point to waistline.",
    bodyPosture: "Stand upright with relaxed shoulders.",
    commonMistakes: [
      "Slouching forward while reading the tape",
      "Measuring diagonally instead of straight vertically",
    ],
    minCm: 30,
    maxCm: 95,
    minIn: 11.8,
    maxIn: 37.4,
  },
  weight_kg: {
    key: "weight_kg",
    label: "Weight",
    category: "optional",
    unitCategory: "weight",
    shortDescription: "Total body mass (strictly optional biometric context).",
    instructions:
      "Step onto a calibrated digital scale in lightweight clothing or underwear, ideally in the morning before meals.",
    tapePlacement: "Digital scale reading on a hard, flat floor (not carpet).",
    bodyPosture: "Stand centered on the platform with arms relaxed.",
    commonMistakes: [
      "Placing scale on uneven flooring or carpet",
      "Treating weight as a garment size indicator (body circumference determines fit, not scale weight)",
    ],
    minCm: 20, // Used as minKg
    maxCm: 400, // Used as maxKg
    minIn: 44, // Used as minLbs
    maxIn: 881.8, // Used as maxLbs
    minWeight: 20,
    maxWeight: 400,
  },
};

// ==============================================================================
// 3. VALIDATION ENGINE
// ==============================================================================
export interface ValidationResult {
  isValid: boolean;
  error?: string;
}

/**
 * Validates a single numeric measurement field based on user's current unit
 */
export function validateMeasurementField(
  key: MeasurementKey,
  rawDisplayValue: number | string | null | undefined,
  unit: MeasurementUnit
): ValidationResult {
  // Empty or null values are allowed (unless required in submission check)
  if (
    rawDisplayValue === null ||
    rawDisplayValue === undefined ||
    rawDisplayValue === ""
  ) {
    return { isValid: true };
  }

  const num = typeof rawDisplayValue === "string" ? parseFloat(rawDisplayValue) : rawDisplayValue;

  if (isNaN(num)) {
    return { isValid: false, error: "Please enter a valid numeric value." };
  }

  if (num <= 0) {
    return { isValid: false, error: "Measurements must be positive numbers." };
  }

  const guidance = MEASUREMENT_CATALOGUE[key];
  if (!guidance) {
    return { isValid: true };
  }

  if (key === "weight_kg") {
    const isImperial = unit === "in";
    const min = isImperial ? 44 : 20;
    const max = isImperial ? 880 : 400;
    const unitLabel = isImperial ? "lbs" : "kg";

    if (num < min || num > max) {
      return {
        isValid: false,
        error: `Value must be between ${min} and ${max} ${unitLabel}.`,
      };
    }
    return { isValid: true };
  }

  // Length measurements
  const min = unit === "in" ? guidance.minIn : guidance.minCm;
  const max = unit === "in" ? guidance.maxIn : guidance.maxCm;

  if (num < min || num > max) {
    return {
      isValid: false,
      error: `Value must be between ${min} and ${max} ${unit}.`,
    };
  }

  return { isValid: true };
}

// ==============================================================================
// 4. PROFILE COMPLETION CALCULATOR
// ==============================================================================
/**
 * Calculates dynamic profile completion.
 * Rule: 5 core measurements contribute 70% (14% each).
 * 7 optional measurements contribute 30% (~4.28% each).
 * Crucial Rule: Never display 100% if any required core measurement is missing.
 */
export function calculateProfileCompletion(
  measurements: Partial<Record<MeasurementKey, number | null>> | null | undefined
): ProfileCompletionStats {
  if (!measurements) {
    return {
      percentage: 0,
      isReadyForMatching: false,
      coreCompletedCount: 0,
      coreTotalCount: CORE_MEASUREMENT_KEYS.length,
      additionalCompletedCount: 0,
      additionalTotalCount: ADDITIONAL_MEASUREMENT_KEYS.length + BIOMETRIC_KEYS.length,
      totalCompletedCount: 0,
      totalFieldsCount: ALL_MEASUREMENT_KEYS.length,
      missingCoreKeys: [...CORE_MEASUREMENT_KEYS],
    };
  }

  const missingCoreKeys: CoreMeasurementKey[] = [];
  let coreCompleted = 0;

  for (const coreKey of CORE_MEASUREMENT_KEYS) {
    const val = measurements[coreKey];
    if (val !== null && val !== undefined && val > 0) {
      coreCompleted++;
    } else {
      missingCoreKeys.push(coreKey);
    }
  }

  let additionalCompleted = 0;
  const optionalKeys = [...ADDITIONAL_MEASUREMENT_KEYS, ...BIOMETRIC_KEYS];

  for (const optKey of optionalKeys) {
    const val = measurements[optKey];
    if (val !== null && val !== undefined && val > 0) {
      additionalCompleted++;
    }
  }

  // Weights: Core = 70%, Additional/Optional = 30%
  const coreWeight = (coreCompleted / CORE_MEASUREMENT_KEYS.length) * 70;
  const optWeight = (additionalCompleted / optionalKeys.length) * 30;
  let rawPercentage = Math.round(coreWeight + optWeight);

  // If any core measurement is missing, cap at 90% and NEVER display 100%
  if (missingCoreKeys.length > 0 && rawPercentage >= 100) {
    rawPercentage = 90;
  }

  const isReady = missingCoreKeys.length === 0;

  return {
    percentage: Math.min(100, Math.max(0, rawPercentage)),
    isReadyForMatching: isReady,
    coreCompletedCount: coreCompleted,
    coreTotalCount: CORE_MEASUREMENT_KEYS.length,
    additionalCompletedCount: additionalCompleted,
    additionalTotalCount: optionalKeys.length,
    totalCompletedCount: coreCompleted + additionalCompleted,
    totalFieldsCount: ALL_MEASUREMENT_KEYS.length,
    missingCoreKeys,
  };
}

// ==============================================================================
// 5. HISTORICAL MEASUREMENT COMPARISON & DELTA CALCULATOR
// ==============================================================================
export function calculateMeasurementDeltas(
  currentRecord: Partial<Record<MeasurementKey, number | null>>,
  previousSnapshot: MeasurementSnapshot | Partial<Record<string, unknown>>,
  displayUnit: MeasurementUnit
): MeasurementDelta[] {
  const deltas: MeasurementDelta[] = [];

  for (const key of ALL_MEASUREMENT_KEYS) {
    const guidance = MEASUREMENT_CATALOGUE[key];
    const currentMetric = currentRecord[key];
    const rawPrev = previousSnapshot[key];
    const prevMetric = typeof rawPrev === "number" ? rawPrev : null;

    const currentDisplay = canonicalToDisplay(currentMetric, key, displayUnit);
    const prevDisplay = canonicalToDisplay(prevMetric, key, displayUnit);

    const unitLabel = key === "weight_kg" ? (displayUnit === "in" ? "lbs" : "kg") : displayUnit;

    if (currentDisplay === null && prevDisplay === null) {
      continue;
    }

    if (currentDisplay !== null && prevDisplay === null) {
      deltas.push({
        key,
        label: guidance.label,
        currentDisplayValue: currentDisplay,
        previousDisplayValue: null,
        unit: unitLabel,
        deltaDisplay: 0,
        hasChanged: true,
        direction: "added",
      });
      continue;
    }

    if (currentDisplay === null && prevDisplay !== null) {
      deltas.push({
        key,
        label: guidance.label,
        currentDisplayValue: null,
        previousDisplayValue: prevDisplay,
        unit: unitLabel,
        deltaDisplay: 0,
        hasChanged: true,
        direction: "removed",
      });
      continue;
    }

    if (currentDisplay !== null && prevDisplay !== null) {
      const diff = Number((currentDisplay - prevDisplay).toFixed(1));
      const hasChanged = Math.abs(diff) >= 0.1;

      let direction: "increase" | "decrease" | "unchanged" = "unchanged";
      if (diff > 0.05) direction = "increase";
      else if (diff < -0.05) direction = "decrease";

      deltas.push({
        key,
        label: guidance.label,
        currentDisplayValue: currentDisplay,
        previousDisplayValue: prevDisplay,
        unit: unitLabel,
        deltaDisplay: diff,
        hasChanged,
        direction,
      });
    }
  }

  return deltas;
}
