import { NormalizedLandmark } from "@/types";
import { POSE_CONNECTIONS, POSE_LANDMARKS } from "./landmarkIndices";

interface DrawOptions {
  showSkeleton?: boolean;
  showBoundingGuide?: boolean;
  isAligned?: boolean;
  view?: "front" | "side";
}

/**
 * Draws pose landmarks, connections, and positioning guide onto an HTML5 canvas overlay
 */
export function drawPoseOverlay(
  canvas: HTMLCanvasElement,
  landmarks: NormalizedLandmark[] | null,
  options: DrawOptions = {}
): void {
  const ctx = canvas.getContext("2d");
  if (!ctx) return;

  const { width, height } = canvas;
  ctx.clearRect(0, 0, width, height);

  const {
    showSkeleton = true,
    showBoundingGuide = true,
    isAligned = false,
    view = "front",
  } = options;

  // 1. Draw Subtle Silhouette Positioning Frame / Target Zone
  if (showBoundingGuide) {
    ctx.save();
    const guideColor = isAligned ? "rgba(150, 112, 70, 0.85)" : "rgba(200, 195, 185, 0.55)";
    ctx.strokeStyle = guideColor;
    ctx.lineWidth = 2;
    ctx.setLineDash([8, 6]);

    // Head zone oval guide
    const headCenterX = width / 2;
    const headCenterY = height * 0.14;
    const headRadiusX = width * 0.09;
    const headRadiusY = height * 0.07;
    ctx.beginPath();
    ctx.ellipse(headCenterX, headCenterY, headRadiusX, headRadiusY, 0, 0, Math.PI * 2);
    ctx.stroke();

    // Body bounding corridor
    const bodyTop = height * 0.08;
    const bodyBottom = height * 0.92;
    const bodyWidth = view === "front" ? width * 0.50 : width * 0.35;
    const bodyLeft = (width - bodyWidth) / 2;

    // Subtle corner brackets
    const bracketLen = 24;
    ctx.setLineDash([]);
    ctx.lineWidth = 2.5;

    // Top-left
    ctx.beginPath();
    ctx.moveTo(bodyLeft, bodyTop + bracketLen);
    ctx.lineTo(bodyLeft, bodyTop);
    ctx.lineTo(bodyLeft + bracketLen, bodyTop);
    ctx.stroke();

    // Top-right
    ctx.beginPath();
    ctx.moveTo(bodyLeft + bodyWidth - bracketLen, bodyTop);
    ctx.lineTo(bodyLeft + bodyWidth, bodyTop);
    ctx.lineTo(bodyLeft + bodyWidth, bodyTop + bracketLen);
    ctx.stroke();

    // Bottom-left
    ctx.beginPath();
    ctx.moveTo(bodyLeft, bodyBottom - bracketLen);
    ctx.lineTo(bodyLeft, bodyBottom);
    ctx.lineTo(bodyLeft + bracketLen, bodyBottom);
    ctx.stroke();

    // Bottom-right
    ctx.beginPath();
    ctx.moveTo(bodyLeft + bodyWidth - bracketLen, bodyBottom);
    ctx.lineTo(bodyLeft + bodyWidth, bodyBottom);
    ctx.lineTo(bodyLeft + bodyWidth, bodyBottom - bracketLen);
    ctx.stroke();

    ctx.restore();
  }

  // 2. Draw Detected Skeletal Landmarks and Connections
  if (showSkeleton && landmarks && landmarks.length >= 33) {
    ctx.save();

    // Draw skeletal connection segments
    ctx.strokeStyle = "rgba(255, 255, 255, 0.85)";
    ctx.lineWidth = 3;
    ctx.shadowColor = "rgba(20, 20, 19, 0.4)";
    ctx.shadowBlur = 4;

    for (const [startIdx, endIdx] of POSE_CONNECTIONS) {
      const p1 = landmarks[startIdx];
      const p2 = landmarks[endIdx];

      if (
        p1 &&
        p2 &&
        (p1.visibility ?? 1) > 0.4 &&
        (p2.visibility ?? 1) > 0.4
      ) {
        ctx.beginPath();
        ctx.moveTo(p1.x * width, p1.y * height);
        ctx.lineTo(p2.x * width, p2.y * height);
        ctx.stroke();
      }
    }

    // Draw key joint pins
    const keyPinIndices = [
      POSE_LANDMARKS.NOSE,
      POSE_LANDMARKS.LEFT_SHOULDER,
      POSE_LANDMARKS.RIGHT_SHOULDER,
      POSE_LANDMARKS.LEFT_ELBOW,
      POSE_LANDMARKS.RIGHT_ELBOW,
      POSE_LANDMARKS.LEFT_WRIST,
      POSE_LANDMARKS.RIGHT_WRIST,
      POSE_LANDMARKS.LEFT_HIP,
      POSE_LANDMARKS.RIGHT_HIP,
      POSE_LANDMARKS.LEFT_KNEE,
      POSE_LANDMARKS.RIGHT_KNEE,
      POSE_LANDMARKS.LEFT_ANKLE,
      POSE_LANDMARKS.RIGHT_ANKLE,
    ];

    for (const idx of keyPinIndices) {
      const lm = landmarks[idx];
      if (lm && (lm.visibility ?? 1) > 0.4) {
        const x = lm.x * width;
        const y = lm.y * height;

        // Outer glow circle
        ctx.beginPath();
        ctx.arc(x, y, 7, 0, Math.PI * 2);
        ctx.fillStyle = "rgba(150, 112, 70, 0.35)";
        ctx.fill();

        // Pin core
        ctx.beginPath();
        ctx.arc(x, y, 4, 0, Math.PI * 2);
        ctx.fillStyle = "#967046";
        ctx.fill();
        ctx.strokeStyle = "#FFFFFF";
        ctx.lineWidth = 1.5;
        ctx.stroke();
      }
    }

    ctx.restore();
  }
}
