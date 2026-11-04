import { NormalizedLandmark, LandmarkAnalysis } from "@/types";
import { POSE_LANDMARKS } from "./landmarkIndices";

/**
 * Evaluates landmark visibility, framing, symmetry, and derives height calibration scale
 */
export function analyzePoseLandmarks(
  landmarks: NormalizedLandmark[] | null,
  view: "front" | "side",
  userHeightCm: number,
  imageWidth: number,
  imageHeight: number
): LandmarkAnalysis {
  if (!landmarks || landmarks.length < 33) {
    return {
      landmarks: [],
      isFullBodyVisible: false,
      isShouldersLevel: false,
      isHipsLevel: false,
      averageConfidence: 0,
      postureAssessment: "No person detected in camera frame. Step back into view.",
      framingScore: 0,
    };
  }

  // 1. Landmark Visibility & Confidence
  const keyIndices = [
    POSE_LANDMARKS.NOSE,
    POSE_LANDMARKS.LEFT_SHOULDER,
    POSE_LANDMARKS.RIGHT_SHOULDER,
    POSE_LANDMARKS.LEFT_HIP,
    POSE_LANDMARKS.RIGHT_HIP,
    POSE_LANDMARKS.LEFT_KNEE,
    POSE_LANDMARKS.RIGHT_KNEE,
    POSE_LANDMARKS.LEFT_ANKLE,
    POSE_LANDMARKS.RIGHT_ANKLE,
  ];

  let sumVisibility = 0;
  let visibleCount = 0;

  for (const idx of keyIndices) {
    const lm = landmarks[idx];
    const vis = lm?.visibility ?? 0.8; // Default 0.8 if visibility field omitted by model
    sumVisibility += vis;
    if (vis > 0.45) {
      visibleCount++;
    }
  }

  const averageConfidence = sumVisibility / keyIndices.length;
  const isFullBodyVisible = visibleCount >= (view === "front" ? 8 : 6);

  // 2. Framing & Head-to-Toe Bounds
  const nose = landmarks[POSE_LANDMARKS.NOSE];
  const lAnkle = landmarks[POSE_LANDMARKS.LEFT_ANKLE];
  const rAnkle = landmarks[POSE_LANDMARKS.RIGHT_ANKLE];
  const lHeel = landmarks[POSE_LANDMARKS.LEFT_HEEL];
  const rHeel = landmarks[POSE_LANDMARKS.RIGHT_HEEL];
  const lShoulder = landmarks[POSE_LANDMARKS.LEFT_SHOULDER];
  const rShoulder = landmarks[POSE_LANDMARKS.RIGHT_SHOULDER];
  const lHip = landmarks[POSE_LANDMARKS.LEFT_HIP];
  const rHip = landmarks[POSE_LANDMARKS.RIGHT_HIP];

  // Feet bottom Y coordinate
  const feetY = Math.max(
    lHeel?.y ?? lAnkle?.y ?? 0.9,
    rHeel?.y ?? rAnkle?.y ?? 0.9
  );

  // Torso height reference for head estimation (top of head is roughly 1/2 head height above nose)
  const shoulderMidY = ((lShoulder?.y ?? 0.25) + (rShoulder?.y ?? 0.25)) / 2;
  const headTopY = Math.max(0.01, (nose?.y ?? 0.15) - Math.abs(shoulderMidY - (nose?.y ?? 0.15)) * 0.8);

  const detectedHeightFraction = feetY - headTopY;
  const detectedHeightPx = detectedHeightFraction * imageHeight;

  // 3. Alignment Checks
  let isShouldersLevel = true;
  let isHipsLevel = true;

  if (view === "front" && lShoulder && rShoulder && lHip && rHip) {
    const shoulderDeltaY = Math.abs(lShoulder.y - rShoulder.y);
    const hipDeltaY = Math.abs(lHip.y - rHip.y);

    isShouldersLevel = shoulderDeltaY < 0.055;
    isHipsLevel = hipDeltaY < 0.06;
  }

  // 4. Stance & Framing Guidance
  let postureAssessment = "Ready for capture";
  let framingScore = 100;

  if (!isFullBodyVisible) {
    postureAssessment = "Please step back so your full body from head to feet is visible.";
    framingScore = 30;
  } else if (headTopY < 0.03) {
    postureAssessment = "Too close to top edge — tilt camera down or step back slightly.";
    framingScore = 55;
  } else if (feetY > 0.97) {
    postureAssessment = "Feet are cropped at bottom edge — step back to include feet.";
    framingScore = 50;
  } else if (detectedHeightFraction < 0.50) {
    postureAssessment = "You are standing too far away — step closer to fill the frame.";
    framingScore = 60;
  } else if (view === "front" && (!isShouldersLevel || !isHipsLevel)) {
    postureAssessment = "Stand straight and level your shoulders facing the camera.";
    framingScore = 75;
  } else if (view === "side") {
    // Check if user turned sideways (shoulder width in side view should appear narrower than front)
    const projectedShoulderWidth = Math.abs((lShoulder?.x ?? 0) - (rShoulder?.x ?? 0));
    if (projectedShoulderWidth > 0.22) {
      postureAssessment = "Turn your body 90 degrees to show your side profile silhouette.";
      framingScore = 65;
    } else {
      postureAssessment = "Optimal side posture detected.";
      framingScore = 95;
    }
  } else {
    postureAssessment = "Optimal full-body alignment. Hold position.";
    framingScore = 95;
  }

  // 5. Calibration Scale
  const pixelToCmScale =
    detectedHeightPx > 100 && userHeightCm > 50
      ? userHeightCm / detectedHeightPx
      : undefined;

  return {
    landmarks,
    isFullBodyVisible,
    isShouldersLevel,
    isHipsLevel,
    averageConfidence,
    postureAssessment,
    framingScore,
    detectedHeightPx,
    pixelToCmScale,
  };
}
