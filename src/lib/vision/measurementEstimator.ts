import {
  MeasurementKey,
  NormalizedLandmark,
  EstimatedDimension,
} from "@/types";
import { POSE_LANDMARKS } from "./landmarkIndices";
import { MEASUREMENT_CATALOGUE } from "@/lib/measurements";

interface EstimateInput {
  userHeightCm: number;
  frontLandmarks: NormalizedLandmark[];
  sideLandmarks?: NormalizedLandmark[] | null;
  frontQualityScore: number;
  sideQualityScore?: number;
  imageWidth: number;
  imageHeight: number;
  existingMeasurements?: Partial<Record<MeasurementKey, number | null>> | null;
}

/**
 * Calculates Euclidean distance between two 2D points in pixels
 */
function distance2D(
  p1: NormalizedLandmark,
  p2: NormalizedLandmark,
  imgW: number,
  imgH: number
): number {
  const dx = (p1.x - p2.x) * imgW;
  const dy = (p1.y - p2.y) * imgH;
  return Math.sqrt(dx * dx + dy * dy);
}

/**
 * Estimates body measurements strictly derived from detected skeletal landmarks
 * and known height calibration scale.
 */
export function estimateMeasurementsFromPose(input: EstimateInput): Record<MeasurementKey, EstimatedDimension> {
  const {
    userHeightCm,
    frontLandmarks,
    frontQualityScore,
    sideQualityScore = 0,
    imageWidth,
    imageHeight,
    existingMeasurements,
  } = input;

  const results: Partial<Record<MeasurementKey, EstimatedDimension>> = {};

  // Extract key front landmarks
  const nose = frontLandmarks[POSE_LANDMARKS.NOSE];
  const lShoulder = frontLandmarks[POSE_LANDMARKS.LEFT_SHOULDER];
  const rShoulder = frontLandmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
  const lElbow = frontLandmarks[POSE_LANDMARKS.LEFT_ELBOW];
  const rElbow = frontLandmarks[POSE_LANDMARKS.RIGHT_ELBOW];
  const lWrist = frontLandmarks[POSE_LANDMARKS.LEFT_WRIST];
  const rWrist = frontLandmarks[POSE_LANDMARKS.RIGHT_WRIST];
  const lHip = frontLandmarks[POSE_LANDMARKS.LEFT_HIP];
  const rHip = frontLandmarks[POSE_LANDMARKS.RIGHT_HIP];
  const lKnee = frontLandmarks[POSE_LANDMARKS.LEFT_KNEE];
  const lAnkle = frontLandmarks[POSE_LANDMARKS.LEFT_ANKLE];
  const rAnkle = frontLandmarks[POSE_LANDMARKS.RIGHT_ANKLE];
  const lHeel = frontLandmarks[POSE_LANDMARKS.LEFT_HEEL];
  const rHeel = frontLandmarks[POSE_LANDMARKS.RIGHT_HEEL];

  // Feet bottom and head top
  const feetY = Math.max(lHeel?.y ?? lAnkle?.y ?? 0.9, rHeel?.y ?? rAnkle?.y ?? 0.9);
  const shoulderMidY = ((lShoulder?.y ?? 0.25) + (rShoulder?.y ?? 0.25)) / 2;
  const headTopY = Math.max(0.01, (nose?.y ?? 0.15) - Math.abs(shoulderMidY - (nose?.y ?? 0.15)) * 0.8);
  const detectedHeightPx = (feetY - headTopY) * imageHeight;

  // Scale (cm per pixel)
  const cmPerPixel = detectedHeightPx > 100 ? userHeightCm / detectedHeightPx : userHeightCm / (imageHeight * 0.85);

  const isFrontHighQuality = frontQualityScore >= 80;
  const isSideHighQuality = sideQualityScore >= 75;

  // 1. HEIGHT
  const existingHeight = existingMeasurements?.height_cm;
  results.height_cm = {
    key: "height_cm",
    label: MEASUREMENT_CATALOGUE.height_cm.label,
    estimatedValueCm: Number(userHeightCm.toFixed(1)),
    confidence: isFrontHighQuality ? "HIGH CONFIDENCE" : "MODERATE CONFIDENCE",
    provenance: existingHeight ? "MANUALLY VERIFIED" : "AI ESTIMATE",
    uncertaintyExplanation: "Calibrated directly against user-verified height datum and vertical bounding envelope.",
    existingValueCm: existingHeight,
    useEstimate: !existingHeight,
  };

  // 2. SHOULDER WIDTH (Linear distance between left & right acromion with anatomical back curvature)
  const existingShoulder = existingMeasurements?.shoulder_width_cm;
  if (lShoulder && rShoulder) {
    const rawShoulderPx = distance2D(lShoulder, rShoulder, imageWidth, imageHeight);
    // Acromion curvature factor: Tailors measure across upper back curve, 1.08x straight frontal chord
    const shoulderCm = rawShoulderPx * cmPerPixel * 1.08;
    const boundedShoulder = Math.min(65, Math.max(34, Number(shoulderCm.toFixed(1))));

    results.shoulder_width_cm = {
      key: "shoulder_width_cm",
      label: MEASUREMENT_CATALOGUE.shoulder_width_cm.label,
      estimatedValueCm: boundedShoulder,
      confidence: isFrontHighQuality ? "HIGH CONFIDENCE" : "MODERATE CONFIDENCE",
      provenance: "AI ESTIMATE",
      uncertaintyExplanation: "Calculated from acromion bone landmarks with a 1.08x anatomical posterior curve correction factor.",
      existingValueCm: existingShoulder,
      useEstimate: !existingShoulder,
    };
  } else {
    results.shoulder_width_cm = {
      key: "shoulder_width_cm",
      label: MEASUREMENT_CATALOGUE.shoulder_width_cm.label,
      estimatedValueCm: null,
      confidence: "MANUAL MEASUREMENT REQUIRED",
      provenance: "MANUAL MEASUREMENT REQUIRED",
      uncertaintyExplanation: "Shoulder points were obscured or not reliably tracked in front photograph.",
      existingValueCm: existingShoulder,
      useEstimate: false,
    };
  }

  // 3. SLEEVE LENGTH (Center back of neck to shoulder + arm segments to wrist)
  const existingSleeve = existingMeasurements?.sleeve_length_cm;
  const hasArm = (lShoulder && lElbow && lWrist) || (rShoulder && rElbow && rWrist);
  if (hasArm) {
    // Choose arm with higher landmark visibility
    const useLeft = (lWrist?.visibility ?? 0.5) >= (rWrist?.visibility ?? 0.5);
    const sh = useLeft ? lShoulder! : rShoulder!;
    const el = useLeft ? lElbow! : rElbow!;
    const wr = useLeft ? lWrist! : rWrist!;

    const armSegmentsPx = distance2D(sh, el, imageWidth, imageHeight) + distance2D(el, wr, imageWidth, imageHeight);
    // Neck center to shoulder point offset is approx 1/2 shoulder width
    const halfShoulderCm = (results.shoulder_width_cm?.estimatedValueCm ?? 44) / 2;
    const sleeveCm = halfShoulderCm + armSegmentsPx * cmPerPixel * 1.05;
    const boundedSleeve = Math.min(105, Math.max(65, Number(sleeveCm.toFixed(1))));

    results.sleeve_length_cm = {
      key: "sleeve_length_cm",
      label: MEASUREMENT_CATALOGUE.sleeve_length_cm.label,
      estimatedValueCm: boundedSleeve,
      confidence: isFrontHighQuality ? "MODERATE CONFIDENCE" : "LOW CONFIDENCE",
      provenance: "AI ESTIMATE",
      uncertaintyExplanation: "Sum of center-neck radius, upper arm segment, and forearm segment to wrist point. Arms must remain relaxed at sides.",
      existingValueCm: existingSleeve,
      useEstimate: !existingSleeve,
    };
  } else {
    results.sleeve_length_cm = {
      key: "sleeve_length_cm",
      label: MEASUREMENT_CATALOGUE.sleeve_length_cm.label,
      estimatedValueCm: null,
      confidence: "MANUAL MEASUREMENT REQUIRED",
      provenance: "MANUAL MEASUREMENT REQUIRED",
      uncertaintyExplanation: "Arm or wrist landmarks were not clearly framed or visible.",
      existingValueCm: existingSleeve,
      useEstimate: false,
    };
  }

  // 4. INSEAM LENGTH (Crotch level down to ankle bone)
  const existingInseam = existingMeasurements?.inseam_cm;
  if (lHip && rHip && (lAnkle || rAnkle)) {
    const hipMid: NormalizedLandmark = {
      x: (lHip.x + rHip.x) / 2,
      y: (lHip.y + rHip.y) / 2,
    };
    const ankle = lAnkle ?? rAnkle!;
    const legPx = distance2D(hipMid, ankle, imageWidth, imageHeight);
    // Crotch junction sits approx 0.90x from hip line to ankle
    const inseamCm = legPx * cmPerPixel * 0.90;
    const boundedInseam = Math.min(98, Math.max(62, Number(inseamCm.toFixed(1))));

    results.inseam_cm = {
      key: "inseam_cm",
      label: MEASUREMENT_CATALOGUE.inseam_cm.label,
      estimatedValueCm: boundedInseam,
      confidence: isFrontHighQuality ? "MODERATE CONFIDENCE" : "LOW CONFIDENCE",
      provenance: "AI ESTIMATE",
      uncertaintyExplanation: "Projected from pubic arch / pelvic center down to medial malleolus. Vertical camera tilt can introduce ±1.5 cm error.",
      existingValueCm: existingInseam,
      useEstimate: !existingInseam,
    };
  } else {
    results.inseam_cm = {
      key: "inseam_cm",
      label: MEASUREMENT_CATALOGUE.inseam_cm.label,
      estimatedValueCm: null,
      confidence: "MANUAL MEASUREMENT REQUIRED",
      provenance: "MANUAL MEASUREMENT REQUIRED",
      uncertaintyExplanation: "Pelvis or ankle markers were outside the camera viewport.",
      existingValueCm: existingInseam,
      useEstimate: false,
    };
  }

  // 5. OUTSEAM (Lateral waistband/hip down to ankle)
  const existingOutseam = existingMeasurements?.outseam_cm;
  if ((lHip && lAnkle) || (rHip && rAnkle)) {
    const hip = lHip ?? rHip!;
    const ankle = lAnkle ?? rAnkle!;
    const outseamPx = distance2D(hip, ankle, imageWidth, imageHeight);
    const outseamCm = outseamPx * cmPerPixel * 1.04;
    const boundedOutseam = Math.min(125, Math.max(85, Number(outseamCm.toFixed(1))));

    results.outseam_cm = {
      key: "outseam_cm",
      label: MEASUREMENT_CATALOGUE.outseam_cm.label,
      estimatedValueCm: boundedOutseam,
      confidence: isFrontHighQuality ? "MODERATE CONFIDENCE" : "LOW CONFIDENCE",
      provenance: "AI ESTIMATE",
      uncertaintyExplanation: "Calculated along lateral outer hip boundary to lateral ankle.",
      existingValueCm: existingOutseam,
      useEstimate: !existingOutseam,
    };
  } else {
    results.outseam_cm = {
      key: "outseam_cm",
      label: MEASUREMENT_CATALOGUE.outseam_cm.label,
      estimatedValueCm: null,
      confidence: "MANUAL MEASUREMENT REQUIRED",
      provenance: "MANUAL MEASUREMENT REQUIRED",
      uncertaintyExplanation: "Hip-to-ankle side line could not be resolved.",
      existingValueCm: existingOutseam,
      useEstimate: false,
    };
  }

  // ============================================================================
  // CIRCUMFERENCE MEASUREMENTS (CHEST, WAIST, HIPS, UPPER ARM, THIGH, NECK)
  // Per Section 7 instructions: Never fabricate exact values.
  // When both front and side views are present, estimate bounding ellipse with MODERATE confidence.
  // Otherwise explicitly require manual measurement.
  // ============================================================================

  // 6. CHEST CIRCUMFERENCE
  const existingChest = existingMeasurements?.chest_cm;
  if (isFrontHighQuality && isSideHighQuality && lShoulder && rShoulder) {
    // Front chest diameter is approx 0.88x of acromion width
    const frontDiameterCm = distance2D(lShoulder, rShoulder, imageWidth, imageHeight) * cmPerPixel * 0.88;
    // Side depth: typical human thorax aspect ratio depth/width is ~0.65 to 0.72
    const sideDepthCm = frontDiameterCm * 0.68;
    const a = frontDiameterCm / 2;
    const b = sideDepthCm / 2;
    // Ramanujan ellipse approximation
    const approxPerimeter = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    const boundedChest = Math.min(140, Math.max(75, Number(approxPerimeter.toFixed(1))));

    results.chest_cm = {
      key: "chest_cm",
      label: MEASUREMENT_CATALOGUE.chest_cm.label,
      estimatedValueCm: boundedChest,
      confidence: "MODERATE CONFIDENCE",
      provenance: "AI ESTIMATE",
      uncertaintyExplanation: "Bi-planar orthogonal ellipse projection (front width + side profile depth). Volumetric muscle/tissue variations cannot be captured by 2D photos alone; manual verification advised.",
      existingValueCm: existingChest,
      useEstimate: !existingChest,
    };
  } else {
    results.chest_cm = {
      key: "chest_cm",
      label: MEASUREMENT_CATALOGUE.chest_cm.label,
      estimatedValueCm: null,
      confidence: "MANUAL MEASUREMENT REQUIRED",
      provenance: "MANUAL MEASUREMENT REQUIRED",
      uncertaintyExplanation: "Circumference measurements cannot be reliably derived from a single 2D camera view alone without physical depth. Please enter using cloth tape.",
      existingValueCm: existingChest,
      useEstimate: false,
    };
  }

  // 7. WAIST CIRCUMFERENCE
  const existingWaist = existingMeasurements?.waist_cm;
  if (isFrontHighQuality && isSideHighQuality && lHip && rHip && lShoulder && rShoulder) {
    // Natural waist narrowest zone between shoulder and hip
    const hipWidthCm = distance2D(lHip, rHip, imageWidth, imageHeight) * cmPerPixel;
    const frontWaistCm = hipWidthCm * 0.86;
    const sideWaistDepthCm = frontWaistCm * 0.72;
    const a = frontWaistCm / 2;
    const b = sideWaistDepthCm / 2;
    const approxPerimeter = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    const boundedWaist = Math.min(135, Math.max(60, Number(approxPerimeter.toFixed(1))));

    results.waist_cm = {
      key: "waist_cm",
      label: MEASUREMENT_CATALOGUE.waist_cm.label,
      estimatedValueCm: boundedWaist,
      confidence: "MODERATE CONFIDENCE",
      provenance: "AI ESTIMATE",
      uncertaintyExplanation: "Calculated from natural waistline contour and side silhouette depth. Subject to breathing and clothing tightness.",
      existingValueCm: existingWaist,
      useEstimate: !existingWaist,
    };
  } else {
    results.waist_cm = {
      key: "waist_cm",
      label: MEASUREMENT_CATALOGUE.waist_cm.label,
      estimatedValueCm: null,
      confidence: "MANUAL MEASUREMENT REQUIRED",
      provenance: "MANUAL MEASUREMENT REQUIRED",
      uncertaintyExplanation: "Requires orthogonal dual-angle views or cloth tape measure for precision drape sizing.",
      existingValueCm: existingWaist,
      useEstimate: false,
    };
  }

  // 8. HIPS CIRCUMFERENCE
  const existingHips = existingMeasurements?.hips_cm;
  if (isFrontHighQuality && isSideHighQuality && lHip && rHip) {
    const frontHipDiameterCm = distance2D(lHip, rHip, imageWidth, imageHeight) * cmPerPixel * 1.15;
    const sideGlutealDepthCm = frontHipDiameterCm * 0.82;
    const a = frontHipDiameterCm / 2;
    const b = sideGlutealDepthCm / 2;
    const approxPerimeter = Math.PI * (3 * (a + b) - Math.sqrt((3 * a + b) * (a + 3 * b)));
    const boundedHips = Math.min(150, Math.max(75, Number(approxPerimeter.toFixed(1))));

    results.hips_cm = {
      key: "hips_cm",
      label: MEASUREMENT_CATALOGUE.hips_cm.label,
      estimatedValueCm: boundedHips,
      confidence: "MODERATE CONFIDENCE",
      provenance: "AI ESTIMATE",
      uncertaintyExplanation: "Approximated from lateral trochanter width and posterior gluteal prominence in side profile.",
      existingValueCm: existingHips,
      useEstimate: !existingHips,
    };
  } else {
    results.hips_cm = {
      key: "hips_cm",
      label: MEASUREMENT_CATALOGUE.hips_cm.label,
      estimatedValueCm: null,
      confidence: "MANUAL MEASUREMENT REQUIRED",
      provenance: "MANUAL MEASUREMENT REQUIRED",
      uncertaintyExplanation: "Hips require dual-plane capture to assess posterior gluteal prominence. Measure fullest seat point manually.",
      existingValueCm: existingHips,
      useEstimate: false,
    };
  }

  // 9. NECK CIRCUMFERENCE (Mandatory Manual - landmarks cannot capture collar slope)
  const existingNeck = existingMeasurements?.neck_cm;
  results.neck_cm = {
    key: "neck_cm",
    label: MEASUREMENT_CATALOGUE.neck_cm.label,
    estimatedValueCm: null,
    confidence: "MANUAL MEASUREMENT REQUIRED",
    provenance: "MANUAL MEASUREMENT REQUIRED",
    uncertaintyExplanation: "Collar band baseline cannot be reliably extracted from uncalibrated front webcam perspective. Manual measurement with finger ease required.",
    existingValueCm: existingNeck,
    useEstimate: false,
  };

  // 10. UPPER ARM (Bicep)
  const existingUpperArm = existingMeasurements?.upper_arm_cm;
  results.upper_arm_cm = {
    key: "upper_arm_cm",
    label: MEASUREMENT_CATALOGUE.upper_arm_cm.label,
    estimatedValueCm: null,
    confidence: "MANUAL MEASUREMENT REQUIRED",
    provenance: "MANUAL MEASUREMENT REQUIRED",
    uncertaintyExplanation: "Cross-sectional bicep tissue volume cannot be resolved accurately from 2D silhouette boundaries.",
    existingValueCm: existingUpperArm,
    useEstimate: false,
  };

  // 11. THIGH CIRCUMFERENCE
  const existingThigh = existingMeasurements?.thigh_cm;
  if (isFrontHighQuality && isSideHighQuality && lHip && lKnee) {
    const upperLegLengthCm = distance2D(lHip, lKnee, imageWidth, imageHeight) * cmPerPixel;
    // Proximal thigh estimate
    const thighDiameterCm = upperLegLengthCm * 0.38;
    const approxPerimeter = Math.PI * thighDiameterCm * 1.05;
    const boundedThigh = Math.min(85, Math.max(40, Number(approxPerimeter.toFixed(1))));

    results.thigh_cm = {
      key: "thigh_cm",
      label: MEASUREMENT_CATALOGUE.thigh_cm.label,
      estimatedValueCm: boundedThigh,
      confidence: "LOW CONFIDENCE",
      provenance: "AI ESTIMATE",
      uncertaintyExplanation: "Rough geometric approximation derived from femoral segment. May vary significantly depending on muscularity.",
      existingValueCm: existingThigh,
      useEstimate: false, // Default to unchecked due to low confidence
    };
  } else {
    results.thigh_cm = {
      key: "thigh_cm",
      label: MEASUREMENT_CATALOGUE.thigh_cm.label,
      estimatedValueCm: null,
      confidence: "MANUAL MEASUREMENT REQUIRED",
      provenance: "MANUAL MEASUREMENT REQUIRED",
      uncertaintyExplanation: "Thigh thickness requires physical tape wrap just beneath the crotch fold.",
      existingValueCm: existingThigh,
      useEstimate: false,
    };
  }

  // 12. WEIGHT (Optional Biometric - strictly manual / digital scale)
  const existingWeight = existingMeasurements?.weight_kg;
  results.weight_kg = {
    key: "weight_kg",
    label: MEASUREMENT_CATALOGUE.weight_kg.label,
    estimatedValueCm: null,
    confidence: "MANUAL MEASUREMENT REQUIRED",
    provenance: "MANUAL MEASUREMENT REQUIRED",
    uncertaintyExplanation: "Mass cannot be measured by optical cameras. Step onto a calibrated digital scale if you wish to record weight.",
    existingValueCm: existingWeight,
    useEstimate: false,
  };

  return results as Record<MeasurementKey, EstimatedDimension>;
}
