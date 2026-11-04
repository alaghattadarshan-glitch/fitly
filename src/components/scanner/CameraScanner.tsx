"use client";

import React, { useState, useRef, useEffect, useCallback } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { NormalizedLandmark, ScanSessionResult, MeasurementKey, LandmarkAnalysis } from "@/types";
import { detectPoseFromVideo, releasePoseLandmarker } from "@/lib/vision/poseDetector";
import { analyzePoseLandmarks } from "@/lib/vision/poseAnalysis";
import { drawPoseOverlay } from "@/lib/vision/canvasDrawer";
import { estimateMeasurementsFromPose } from "@/lib/vision/measurementEstimator";
import {
  Camera,
  ShieldCheck,
  CheckCircle2,
  AlertCircle,
  RefreshCw,
  Sparkles,
  ArrowRight,
  ArrowLeft,
} from "lucide-react";

interface CameraScannerProps {
  existingHeightCm?: number | null;
  existingMeasurements?: Partial<Record<MeasurementKey, number | null>> | null;
  isDemo?: boolean;
}

export function CameraScanner({
  existingHeightCm,
  existingMeasurements,
}: CameraScannerProps) {
  const router = useRouter();

  // Wizard States: 'intro' | 'height_confirm' | 'front_capture' | 'side_capture' | 'processing'
  const [stage, setStage] = useState<
    "intro" | "height_confirm" | "front_capture" | "side_capture" | "processing"
  >("intro");

  // Calibration Height
  const [heightInput, setHeightInput] = useState<string>(
    existingHeightCm ? String(existingHeightCm) : "175"
  );
  const [heightError, setHeightError] = useState<string | null>(null);

  // Camera Settings
  const [facingMode, setFacingMode] = useState<"user" | "environment">("user");
  const [cameraActive, setCameraActive] = useState<boolean>(false);
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [countdown, setCountdown] = useState<number | null>(null);

  // Vision Feedback
  const [currentFeedback, setCurrentFeedback] = useState<string>("Initializing camera...");
  const [isPoseReady, setIsPoseReady] = useState<boolean>(false);
  const [isModelLoading, setIsModelLoading] = useState<boolean>(false);

  // Captured Landmarker Snapshots
  const [frontLandmarks, setFrontLandmarks] = useState<NormalizedLandmark[] | null>(null);
  const [frontQuality, setFrontQuality] = useState<number>(0);

  // Video & Canvas DOM Elements
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const animFrameRef = useRef<number | null>(null);
  const lastLandmarksRef = useRef<NormalizedLandmark[] | null>(null);
  const latestAnalysisRef = useRef<LandmarkAnalysis | null>(null);

  // Stop camera tracks cleanly
  const stopCamera = useCallback(() => {
    if (animFrameRef.current) {
      cancelAnimationFrame(animFrameRef.current);
      animFrameRef.current = null;
    }
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    setCameraActive(false);
  }, []);

  // Cleanup on unmount
  useEffect(() => {
    return () => {
      stopCamera();
      releasePoseLandmarker();
    };
  }, [stopCamera]);

  // Request camera and begin stream
  const startCamera = useCallback(async (desiredFacingMode = facingMode) => {
    stopCamera();
    setCameraError(null);
    setIsModelLoading(true);

    try {
      if (!navigator?.mediaDevices?.getUserMedia) {
        throw new Error(
          "Camera access is not supported by your browser. Please use Chrome, Safari, or Edge."
        );
      }

      const stream = await navigator.mediaDevices.getUserMedia({
        video: {
          facingMode: desiredFacingMode,
          width: { ideal: 1280 },
          height: { ideal: 720 },
        },
        audio: false,
      });

      streamRef.current = stream;

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setCameraActive(true);
      }
    } catch (err: unknown) {
      console.error("Camera access error:", err);
      const errName = err instanceof Error ? err.name : "";
      const errMsg = err instanceof Error ? err.message : "";

      if (errName === "NotAllowedError" || errName === "PermissionDeniedError") {
        setCameraError(
          "Camera permission was denied. Please allow camera access in your browser address bar to proceed with the body scan."
        );
      } else if (errName === "NotFoundError" || errName === "DevicesNotFoundError") {
        setCameraError(
          "No camera hardware detected on this device. You can still input measurements manually."
        );
      } else {
        setCameraError(
          errMsg || "Failed to initialize camera. Please check device permissions and try again."
        );
      }
    } finally {
      setIsModelLoading(false);
    }
  }, [facingMode, stopCamera]);

  // Toggle Camera Facing Mode (Front / Back)
  const toggleCamera = () => {
    const nextMode = facingMode === "user" ? "environment" : "user";
    setFacingMode(nextMode);
    if (cameraActive) {
      startCamera(nextMode);
    }
  };

  // Continuous Detection Loop
  useEffect(() => {
    let isRunning = true;

    async function processFrame() {
      if (!isRunning) return;

      const video = videoRef.current;
      const canvas = canvasRef.current;

      if (video && canvas && video.readyState >= 2 && cameraActive) {
        // Sync canvas coordinate resolution to video
        if (canvas.width !== video.videoWidth || canvas.height !== video.videoHeight) {
          canvas.width = video.videoWidth || 640;
          canvas.height = video.videoHeight || 480;
        }

        const userHeight = parseFloat(heightInput) || 175;
        const currentView = stage === "side_capture" ? "side" : "front";

        // Detect landmarks using MediaPipe Tasks Vision
        const landmarks = await detectPoseFromVideo(video);
        lastLandmarksRef.current = landmarks;

        if (landmarks && landmarks.length >= 33) {
          const analysis = analyzePoseLandmarks(
            landmarks,
            currentView,
            userHeight,
            canvas.width,
            canvas.height
          );
          latestAnalysisRef.current = analysis;

          setCurrentFeedback(analysis.postureAssessment);
          setIsPoseReady(analysis.framingScore >= 80);

          // Draw skeleton & guide brackets onto canvas
          drawPoseOverlay(canvas, landmarks, {
            showSkeleton: true,
            showBoundingGuide: true,
            isAligned: analysis.framingScore >= 80,
            view: currentView,
          });
        } else {
          setCurrentFeedback("Position your entire body within the camera frame.");
          setIsPoseReady(false);
          drawPoseOverlay(canvas, null, {
            showSkeleton: false,
            showBoundingGuide: true,
            isAligned: false,
            view: currentView,
          });
        }
      }

      animFrameRef.current = requestAnimationFrame(processFrame);
    }

    if (cameraActive && (stage === "front_capture" || stage === "side_capture")) {
      animFrameRef.current = requestAnimationFrame(processFrame);
    }

    return () => {
      isRunning = false;
      if (animFrameRef.current) {
        cancelAnimationFrame(animFrameRef.current);
      }
    };
  }, [cameraActive, stage, heightInput]);

  // Capture Trigger with 3-second countdown
  const triggerCapture = () => {
    if (countdown !== null) return;
    setCountdown(3);

    const timer = setInterval(() => {
      setCountdown((prev) => {
        if (prev === null || prev <= 1) {
          clearInterval(timer);
          executeSnapshot();
          return null;
        }
        return prev - 1;
      });
    }, 1000);
  };

  // Executes snapshot of current landmarks
  const executeSnapshot = () => {
    const lms = lastLandmarksRef.current;
    const analysis = latestAnalysisRef.current;

    if (!lms || lms.length < 33) {
      alert("No pose landmarks detected. Please ensure you are standing in clear view.");
      return;
    }

    const quality = analysis?.framingScore ?? 75;

    if (stage === "front_capture") {
      setFrontLandmarks(lms);
      setFrontQuality(quality);
      // Advance to side capture
      setStage("side_capture");
    } else if (stage === "side_capture") {
      // Complete capture session
      finishScanSession(frontLandmarks || lms, lms, frontQuality, quality);
    }
  };

  // Computes estimates and stores in sessionStorage for review
  const finishScanSession = (
    frontLms: NormalizedLandmark[],
    sideLms: NormalizedLandmark[],
    fQuality: number,
    sQuality: number
  ) => {
    stopCamera();
    setStage("processing");

    const userHeight = parseFloat(heightInput) || 175;
    const video = videoRef.current;
    const imgW = video?.videoWidth || 1280;
    const imgH = video?.videoHeight || 720;

    const estimates = estimateMeasurementsFromPose({
      userHeightCm: userHeight,
      frontLandmarks: frontLms,
      sideLandmarks: sideLms,
      frontQualityScore: fQuality,
      sideQualityScore: sQuality,
      imageWidth: imgW,
      imageHeight: imgH,
      existingMeasurements,
    });

    const sessionResult: ScanSessionResult = {
      heightCm: userHeight,
      frontLandmarks: frontLms,
      sideLandmarks: sideLms,
      frontQualityScore: fQuality,
      sideQualityScore: sQuality,
      scaleCmPerPixel: userHeight / (imgH * 0.85),
      estimates,
      scannedAt: new Date().toISOString(),
    };

    try {
      sessionStorage.setItem("fitly_scanner_results", JSON.stringify(sessionResult));
    } catch (e) {
      console.warn("SessionStorage write warning:", e);
    }

    setTimeout(() => {
      router.push("/dashboard/body-profile/scanner/review");
    }, 800);
  };

  // Skip side capture and proceed with front-only estimates
  const skipSideCapture = () => {
    if (!frontLandmarks) return;
    finishScanSession(frontLandmarks, frontLandmarks, frontQuality, 0);
  };

  // Retake front view
  const retakeFront = () => {
    setFrontLandmarks(null);
    setStage("front_capture");
  };

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex items-center justify-between pb-4 border-b border-[#E8E4DC]">
        <Link
          href="/dashboard/body-profile"
          onClick={stopCamera}
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C574F] hover:text-[#141413] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit Scanner</span>
        </Link>

        <div className="flex items-center gap-2">
          <span className="w-2 h-2 rounded-full bg-[#967046] animate-pulse" />
          <span className="text-xs font-mono font-medium text-[#78716C]">
            AI Computer Vision v1.0
          </span>
        </div>
      </div>

      {/* ==================================================================== */}
      {/* 1. STAGE: INTRO & SCANNING INSTRUCTIONS                              */}
      {/* ==================================================================== */}
      {stage === "intro" && (
        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-10 shadow-xs space-y-8">
          <div className="space-y-3">
            <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FAF8F5] border border-[#E8E4DC] rounded-full text-xs font-mono text-[#967046]">
              <Sparkles className="w-3.5 h-3.5" />
              Optical Silhouette Calibration
            </div>
            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413]">
              Let&apos;s map your fit.
            </h1>
            <p className="text-sm text-[#5C574F] max-w-2xl leading-relaxed">
              Two guided camera views help FITLY understand your anatomical proportions, estimate key skeletal lengths, and calibrate your clothing fit profile across fashion brands.
            </p>
          </div>

          {/* Preparation Checklist */}
          <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-6 space-y-4">
            <h2 className="text-xs font-bold uppercase tracking-wider text-[#141413] flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#967046]" />
              Scanning Preparation Checklist
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 text-xs text-[#4A4740]">
              <div className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-white border border-[#DDD6C8] flex items-center justify-center font-bold shrink-0 text-[#967046]">
                  1
                </span>
                <span>
                  <strong>Fitted Clothing:</strong> Wear form-fitting activewear or minimal undergarments so body contours remain visible.
                </span>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-white border border-[#DDD6C8] flex items-center justify-center font-bold shrink-0 text-[#967046]">
                  2
                </span>
                <span>
                  <strong>Full Body in Frame:</strong> Position your device on a stable table or shelf 2–3 meters away, visible from head to feet.
                </span>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-white border border-[#DDD6C8] flex items-center justify-center font-bold shrink-0 text-[#967046]">
                  3
                </span>
                <span>
                  <strong>Natural Posture:</strong> Stand straight with arms resting slightly away from your sides (approx. 15°).
                </span>
              </div>

              <div className="flex items-start gap-3">
                <span className="w-5 h-5 rounded-full bg-white border border-[#DDD6C8] flex items-center justify-center font-bold shrink-0 text-[#967046]">
                  4
                </span>
                <span>
                  <strong>Even Lighting:</strong> Avoid heavy backlighting (such as standing directly before a bright window).
                </span>
              </div>
            </div>
          </div>

          {/* Strict Privacy Guarantee Box */}
          <div className="p-4 bg-[#F5F2EB]/60 border border-[#E2DDD1] rounded-xl flex items-start gap-3 text-xs text-[#5C574F]">
            <ShieldCheck className="w-5 h-5 text-[#967046] shrink-0 mt-0.5" />
            <div>
              <strong className="text-[#141413] block mb-0.5">
                Privacy First: 100% Local In-Browser Computer Vision
              </strong>
              <span>
                Your camera frames are processed privately in real-time inside your device browser using WebAssembly. Photographs are <strong>never uploaded to external servers, never stored in databases, and never shared</strong>. Only the resulting numeric measurements and confidence scores are saved upon your approval.
              </span>
            </div>
          </div>

          {/* CTA Buttons */}
          <div className="flex flex-col sm:flex-row items-center justify-between gap-4 pt-4 border-t border-[#F0ECE1]">
            <Link
              href="/dashboard/body-profile/edit"
              className="text-xs text-[#5C574F] hover:text-[#141413] underline font-medium"
            >
              Prefer manual tape measurement instead?
            </Link>

            <button
              type="button"
              onClick={() => setStage("height_confirm")}
              className="w-full sm:w-auto px-7 py-3 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-all flex items-center justify-center gap-2 shadow-xs cursor-pointer"
            >
              <span>Continue to Height Calibration</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 2. STAGE: HEIGHT CALIBRATION                                         */}
      {/* ==================================================================== */}
      {stage === "height_confirm" && (
        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-10 shadow-xs max-w-xl mx-auto space-y-6">
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
              Step 1 of 2 — Metric Datum
            </span>
            <h2 className="text-2xl font-serif font-bold text-[#141413]">
              Confirm Your Height
            </h2>
            <p className="text-xs text-[#5C574F] leading-relaxed">
              Monocular 2D cameras lack physical depth perception. Your true vertical height serves as the baseline scale reference to compute dimensional pixel-to-centimeter ratios.
            </p>
          </div>

          <div className="space-y-2 pt-2">
            <label className="text-xs font-semibold text-[#141413] block">
              Accurate Standing Height (Centimeters)
            </label>
            <div className="relative">
              <input
                type="number"
                step="0.5"
                value={heightInput}
                onChange={(e) => {
                  setHeightInput(e.target.value);
                  setHeightError(null);
                }}
                placeholder="e.g. 178"
                className="w-full px-4 py-3 rounded-xl border border-[#E8E4DC] bg-white text-base font-mono text-[#141413] focus:outline-hidden focus:border-[#141413]"
              />
              <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-xs text-[#8A857B] font-mono">
                cm
              </div>
            </div>
            {heightError && (
              <p className="text-xs text-[#A04030] flex items-center gap-1">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{heightError}</span>
              </p>
            )}
          </div>

          <div className="p-3.5 bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl text-xs text-[#78716C] leading-normal">
            💡 <em>Tip:</em> Measure barefoot against a vertical flat wall. An incorrect height reference will scale all estimated sleeve and shoulder dimensions proportionally.
          </div>

          <div className="flex items-center justify-between gap-4 pt-4 border-t border-[#F0ECE1]">
            <button
              type="button"
              onClick={() => setStage("intro")}
              className="px-5 py-2.5 rounded-full border border-[#DDD6C8] text-xs font-semibold text-[#5C574F] hover:bg-[#FAF8F5] transition-colors"
            >
              Back
            </button>

            <button
              type="button"
              onClick={() => {
                const val = parseFloat(heightInput);
                if (isNaN(val) || val < 100 || val > 250) {
                  setHeightError("Please enter a realistic height between 100 cm and 250 cm.");
                  return;
                }
                setStage("front_capture");
                startCamera();
              }}
              className="px-6 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors flex items-center gap-2 cursor-pointer"
            >
              <Camera className="w-4 h-4 text-[#CFC8BC]" />
              <span>Start Camera Scan</span>
            </button>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 3 & 4. STAGE: CAMERA CAPTURE (FRONT & SIDE)                         */}
      {/* ==================================================================== */}
      {(stage === "front_capture" || stage === "side_capture") && (
        <div className="space-y-6">
          {/* Header Banner */}
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-4 sm:p-6 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <span className="text-[11px] font-semibold uppercase tracking-wider text-[#967046]">
                {stage === "front_capture" ? "Step 1: Front Silhouette" : "Step 2: Side Profile Silhouette"}
              </span>
              <h2 className="text-xl font-serif font-bold text-[#141413]">
                {stage === "front_capture" ? "Stand Facing the Camera" : "Turn 90° Sideways"}
              </h2>
            </div>

            <div className="flex items-center gap-3">
              {stage === "side_capture" && (
                <>
                  <button
                    type="button"
                    onClick={retakeFront}
                    className="px-4 py-2 rounded-full border border-[#DDD6C8] text-xs font-semibold text-[#5C574F] hover:bg-[#FAF8F5] transition-colors"
                  >
                    Retake Front
                  </button>
                  <button
                    type="button"
                    onClick={skipSideCapture}
                    className="px-4 py-2 rounded-full border border-[#DDD6C8] text-xs font-semibold text-[#5C574F] hover:bg-[#FAF8F5] transition-colors"
                  >
                    Skip Side View
                  </button>
                </>
              )}

              <button
                type="button"
                onClick={toggleCamera}
                className="px-4 py-2 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-xs font-semibold text-[#141413] hover:bg-[#EFECE5] transition-colors flex items-center gap-1.5 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Switch Camera</span>
              </button>
            </div>
          </div>

          {/* Camera Viewport Container */}
          <div className="relative w-full aspect-[3/4] sm:aspect-[4/3] max-w-2xl mx-auto rounded-3xl overflow-hidden bg-[#141413] shadow-2xl border-4 border-[#2A2926]">
            {/* Live Video */}
            <video
              ref={videoRef}
              playsInline
              muted
              className="absolute inset-0 w-full h-full object-cover"
            />

            {/* Pose Overlay Canvas */}
            <canvas
              ref={canvasRef}
              className="absolute inset-0 w-full h-full object-cover pointer-events-none"
            />

            {/* Loading Indicator */}
            {isModelLoading && (
              <div className="absolute inset-0 bg-[#141413]/80 backdrop-blur-xs flex flex-col items-center justify-center text-white gap-3 p-6 text-center">
                <div className="w-8 h-8 border-2 border-white/20 border-t-white rounded-full animate-spin" />
                <p className="text-sm font-medium">Initializing Computer Vision Pipeline...</p>
                <p className="text-xs text-[#A8A29E]">Loading MediaPipe Pose Landmarker models locally</p>
              </div>
            )}

            {/* Camera Error Display */}
            {cameraError && (
              <div className="absolute inset-0 bg-[#141413]/90 flex flex-col items-center justify-center text-white p-6 text-center space-y-4">
                <div className="w-12 h-12 rounded-full bg-[#A04030]/20 border border-[#A04030] text-[#E06050] flex items-center justify-center text-xl">
                  ⚠️
                </div>
                <div className="max-w-md space-y-1">
                  <h3 className="text-base font-serif font-bold">Camera Unavailable</h3>
                  <p className="text-xs text-[#D6D3D1] leading-relaxed">{cameraError}</p>
                </div>
                <div className="flex gap-3">
                  <button
                    type="button"
                    onClick={() => startCamera()}
                    className="px-5 py-2.5 rounded-full bg-white text-[#141413] text-xs font-semibold hover:bg-[#F5F2EB]"
                  >
                    Try Again
                  </button>
                  <Link
                    href="/dashboard/body-profile/edit"
                    className="px-5 py-2.5 rounded-full bg-[#2A2926] text-white text-xs font-semibold hover:bg-[#383733]"
                  >
                    Enter Manually
                  </Link>
                </div>
              </div>
            )}

            {/* Real-time Stance Feedback Pill */}
            {!cameraError && !isModelLoading && (
              <div className="absolute top-4 inset-x-4 flex justify-center pointer-events-none">
                <div
                  className={`px-4 py-2 rounded-full backdrop-blur-md text-xs font-medium transition-all shadow-md flex items-center gap-2 ${
                    isPoseReady
                      ? "bg-[#2E7D32]/85 text-white border border-[#4CAF50]"
                      : "bg-[#141413]/75 text-white border border-white/20"
                  }`}
                >
                  <span
                    className={`w-2 h-2 rounded-full ${
                      isPoseReady ? "bg-[#81C784] animate-ping" : "bg-[#FFA726]"
                    }`}
                  />
                  <span>{currentFeedback}</span>
                </div>
              </div>
            )}

            {/* Countdown Overlay */}
            {countdown !== null && (
              <div className="absolute inset-0 bg-[#141413]/50 backdrop-blur-xs flex items-center justify-center pointer-events-none animate-in zoom-in-75">
                <span className="text-8xl font-serif font-bold text-white drop-shadow-2xl">
                  {countdown}
                </span>
              </div>
            )}

            {/* Bottom Controls Bar */}
            <div className="absolute bottom-6 inset-x-0 flex items-center justify-center gap-4 px-6">
              <button
                type="button"
                onClick={triggerCapture}
                disabled={!isPoseReady || countdown !== null}
                className={`px-8 py-3.5 rounded-full text-xs font-semibold tracking-wider uppercase transition-all shadow-xl flex items-center gap-2.5 ${
                  isPoseReady && countdown === null
                    ? "bg-white text-[#141413] hover:bg-[#FAF8F5] scale-105 cursor-pointer ring-4 ring-white/30"
                    : "bg-white/40 text-white/60 cursor-not-allowed"
                }`}
              >
                <Camera className="w-4 h-4 text-[#967046]" />
                <span>
                  {stage === "front_capture" ? "Capture Front View" : "Capture Side View"}
                </span>
              </button>
            </div>
          </div>

          {/* Stance Guidance Note */}
          <div className="max-w-xl mx-auto text-center text-xs text-[#78716C] space-y-1">
            <p>
              {stage === "front_capture"
                ? "Align your head inside the top oval and feet within the bottom bracket. Keep arms slightly apart."
                : "Rotate your entire body 90 degrees to profile view. Keep hands relaxed at your side seams."}
            </p>
          </div>
        </div>
      )}

      {/* ==================================================================== */}
      {/* 5. STAGE: PROCESSING ESTIMATES                                       */}
      {/* ==================================================================== */}
      {stage === "processing" && (
        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-12 shadow-xs text-center max-w-md mx-auto space-y-4 animate-in fade-in">
          <div className="w-14 h-14 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] mx-auto flex items-center justify-center text-[#967046]">
            <Sparkles className="w-7 h-7 animate-spin" />
          </div>
          <h3 className="text-xl font-serif font-bold text-[#141413]">
            Analyzing Proportions
          </h3>
          <p className="text-xs text-[#5C574F] leading-relaxed">
            Correlating detected landmarks with your height calibration datum, assessing pose confidence, and computing anatomical dimensions...
          </p>
        </div>
      )}
    </div>
  );
}
