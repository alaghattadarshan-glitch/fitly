import { NormalizedLandmark } from "@/types";

interface LandmarkerLike {
  detectForVideo: (video: HTMLVideoElement, timestamp: number) => { landmarks?: NormalizedLandmark[][] };
  close?: () => void;
}

let poseLandmarkerInstance: LandmarkerLike | null = null;
let isInitializing = false;
let initPromise: Promise<LandmarkerLike | null> | null = null;

/**
 * Initializes and caches the MediaPipe Tasks Vision Pose Landmarker
 */
export async function getPoseLandmarker(): Promise<LandmarkerLike | null> {
  if (typeof window === "undefined") {
    return null;
  }

  if (poseLandmarkerInstance) {
    return poseLandmarkerInstance;
  }

  if (isInitializing && initPromise) {
    return initPromise;
  }

  isInitializing = true;
  initPromise = (async () => {
    try {
      const vision = await import("@mediapipe/tasks-vision");
      const { FilesetResolver, PoseLandmarker } = vision;

      const wasmFileset = await FilesetResolver.forVisionTasks(
        "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
      );

      const landmarker = await PoseLandmarker.createFromOptions(wasmFileset, {
        baseOptions: {
          modelAssetPath:
            "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
          delegate: "GPU",
        },
        runningMode: "VIDEO",
        numPoses: 1,
        minPoseDetectionConfidence: 0.5,
        minPosePresenceConfidence: 0.5,
        minTrackingConfidence: 0.5,
      });

      poseLandmarkerInstance = landmarker;
      return landmarker;
    } catch (err) {
      console.warn("GPU delegate initialization failed, attempting CPU fallback:", err);
      try {
        const vision = await import("@mediapipe/tasks-vision");
        const { FilesetResolver, PoseLandmarker } = vision;

        const wasmFileset = await FilesetResolver.forVisionTasks(
          "https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.14/wasm"
        );

        const landmarker = await PoseLandmarker.createFromOptions(wasmFileset, {
          baseOptions: {
            modelAssetPath:
              "https://storage.googleapis.com/mediapipe-models/pose_landmarker/pose_landmarker_lite/float16/1/pose_landmarker_lite.task",
            delegate: "CPU",
          },
          runningMode: "VIDEO",
          numPoses: 1,
          minPoseDetectionConfidence: 0.5,
          minPosePresenceConfidence: 0.5,
          minTrackingConfidence: 0.5,
        });

        poseLandmarkerInstance = landmarker;
        return landmarker;
      } catch (cpuErr) {
        console.error("Critical: Failed to initialize MediaPipe Pose Landmarker:", cpuErr);
        throw new Error(
          "Computer Vision engine failed to load in this browser environment."
        );
      }
    } finally {
      isInitializing = false;
    }
  })();

  return initPromise;
}

/**
 * Detects landmarks from a live video frame
 */
export async function detectPoseFromVideo(
  videoElement: HTMLVideoElement,
  timestampMs: number = Date.now()
): Promise<NormalizedLandmark[] | null> {
  try {
    if (!videoElement || videoElement.readyState < 2) {
      return null;
    }

    const landmarker = await getPoseLandmarker();
    if (!landmarker) return null;

    const result = landmarker.detectForVideo(videoElement, timestampMs);

    if (result && result.landmarks && result.landmarks.length > 0) {
      return result.landmarks[0] as NormalizedLandmark[];
    }

    return null;
  } catch (err) {
    console.error("Pose detection error on frame:", err);
    return null;
  }
}

/**
 * Releases memory and closes landmarker when scanner session ends
 */
export function releasePoseLandmarker(): void {
  if (poseLandmarkerInstance) {
    try {
      poseLandmarkerInstance.close?.();
    } catch {
      // Ignore cleanup error on unmount
    }
    poseLandmarkerInstance = null;
    initPromise = null;
    isInitializing = false;
  }
}
