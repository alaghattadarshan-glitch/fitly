"use client";

import React, { useState, useSyncExternalStore } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MeasurementKey,
  MeasurementUnit,
  ScanSessionResult,
  EstimatedDimension,
  BodyMeasurementsRecord,
} from "@/types";
import {
  ALL_MEASUREMENT_KEYS,
  CORE_MEASUREMENT_KEYS,
  canonicalToDisplay,
  displayToCanonical,
  formatMeasurementValue,
  validateMeasurementField,
} from "@/lib/measurements";
import { saveBodyMeasurementsAction } from "@/app/actions/measurements";
import {
  AlertCircle,
  RotateCcw,
  Sparkles,
  ShieldCheck,
  Check,
} from "lucide-react";

interface MeasurementReviewViewProps {
  existingRecord?: BodyMeasurementsRecord | null;
  initialUnit?: MeasurementUnit;
  isDemo?: boolean;
}

interface FieldDecisionState {
  adoptedValueCm: number | null;
  manualInput: string;
  source: "ai" | "existing" | "manual" | "none";
}

function getExistingMetric(
  record: BodyMeasurementsRecord | null | undefined,
  key: MeasurementKey
): number | null {
  if (!record) return null;
  switch (key) {
    case "height_cm":
      return record.heightCm;
    case "chest_cm":
      return record.chestCm;
    case "waist_cm":
      return record.waistCm;
    case "hips_cm":
      return record.hipsCm;
    case "shoulder_width_cm":
      return record.shoulderWidthCm;
    case "neck_cm":
      return record.neckCm;
    case "upper_arm_cm":
      return record.upperArmCm;
    case "sleeve_length_cm":
      return record.sleeveLengthCm;
    case "inseam_cm":
      return record.inseamCm;
    case "thigh_cm":
      return record.thighCm;
    case "outseam_cm":
      return record.outseamCm;
    case "weight_kg":
      return record.weightKg;
    default:
      return null;
  }
}

const emptySubscribe = () => () => {};

export function MeasurementReviewView({
  existingRecord,
  initialUnit = "cm",
  isDemo = false,
}: MeasurementReviewViewProps) {
  const router = useRouter();
  const isClient = useSyncExternalStore(
    emptySubscribe,
    () => true,
    () => false
  );

  const [unit, setUnit] = useState<MeasurementUnit>(initialUnit);

  // Retrieve scan result synchronously on initial client render
  const [scanResult] = useState<ScanSessionResult | null>(() => {
    if (typeof window === "undefined") return null;
    try {
      const stored = sessionStorage.getItem("fitly_scanner_results");
      return stored ? JSON.parse(stored) : null;
    } catch {
      return null;
    }
  });

  // User decision state per measurement key
  // Tracks user's active value (either from AI estimate, existing verified, or manual correction)
  const [measurementStates, setMeasurementStates] = useState<
    Record<MeasurementKey, FieldDecisionState>
  >(() => {
    let parsed: ScanSessionResult | null = null;
    if (typeof window !== "undefined") {
      try {
        const stored = sessionStorage.getItem("fitly_scanner_results");
        if (stored) parsed = JSON.parse(stored);
      } catch {
        // ignore
      }
    }

    const initialStates = {} as Record<MeasurementKey, FieldDecisionState>;

    for (const key of ALL_MEASUREMENT_KEYS) {
      const estimate = parsed?.estimates?.[key];
      const existingMetric = getExistingMetric(existingRecord, key);

      if (existingMetric !== null && existingMetric !== undefined) {
        // Protect existing verified values by default
        initialStates[key] = {
          adoptedValueCm: existingMetric,
          manualInput: String(canonicalToDisplay(existingMetric, key, initialUnit) ?? ""),
          source: "existing",
        };
      } else if (estimate && estimate.estimatedValueCm !== null) {
        // Adopt AI estimate if no existing value
        initialStates[key] = {
          adoptedValueCm: estimate.estimatedValueCm,
          manualInput: String(canonicalToDisplay(estimate.estimatedValueCm, key, initialUnit) ?? ""),
          source: "ai",
        };
      } else {
        initialStates[key] = {
          adoptedValueCm: null,
          manualInput: "",
          source: "none",
        };
      }
    }

    return initialStates;
  });

  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // Handle manual correction change for a field
  const handleManualInputChange = (key: MeasurementKey, valStr: string) => {
    const num = parseFloat(valStr);
    const canonical = !isNaN(num) && num > 0 ? displayToCanonical(num, key, unit) : null;

    setMeasurementStates((prev) => ({
      ...prev,
      [key]: {
        adoptedValueCm: canonical,
        manualInput: valStr,
        source: valStr.trim() === "" ? "none" : "manual",
      },
    }));
  };

  // Quick action: Select AI estimate
  const adoptEstimate = (key: MeasurementKey, estValueCm: number | null) => {
    if (estValueCm === null) return;
    const displayVal = canonicalToDisplay(estValueCm, key, unit);
    setMeasurementStates((prev) => ({
      ...prev,
      [key]: {
        adoptedValueCm: estValueCm,
        manualInput: displayVal !== null ? String(displayVal) : "",
        source: "ai",
      },
    }));
  };

  // Quick action: Revert to existing profile value
  const revertToExisting = (key: MeasurementKey, existingCm: number | null) => {
    if (existingCm === null) return;
    const displayVal = canonicalToDisplay(existingCm, key, unit);
    setMeasurementStates((prev) => ({
      ...prev,
      [key]: {
        adoptedValueCm: existingCm,
        manualInput: displayVal !== null ? String(displayVal) : "",
        source: "existing",
      },
    }));
  };

  // Switch display unit
  const handleUnitSwitch = (newUnit: MeasurementUnit) => {
    if (newUnit === unit) return;

    // Re-format all display input strings based on canonical metric value
    const updatedStates = { ...measurementStates };
    (ALL_MEASUREMENT_KEYS as readonly MeasurementKey[]).forEach((key) => {
      const state = updatedStates[key];
      if (state && state.adoptedValueCm !== null) {
        const displayVal = canonicalToDisplay(state.adoptedValueCm, key, newUnit);
        updatedStates[key] = {
          ...state,
          manualInput: displayVal !== null ? String(displayVal) : "",
        };
      }
    });

    setUnit(newUnit);
    setMeasurementStates(updatedStates);
  };

  // Confirm and persist to database
  const handleConfirmAndSave = async () => {
    try {
      setIsSaving(true);
      setSaveError(null);

      // Validate all non-empty fields
      const valuesToSave: Record<string, number | null> = {};

      for (const key of ALL_MEASUREMENT_KEYS) {
        const state = measurementStates[key];
        const val = state?.adoptedValueCm ?? null;

        if (val !== null) {
          const valRes = validateMeasurementField(key, val, "cm");
          if (!valRes.isValid && valRes.error) {
            setSaveError(`Invalid value for ${key.replace(/_/g, " ")}: ${valRes.error}`);
            setIsSaving(false);
            return;
          }
          valuesToSave[key] = val;
        } else {
          valuesToSave[key] = null;
        }
      }

      if (isDemo) {
        setTimeout(() => {
          setIsSaving(false);
          router.push("/dashboard/body-profile");
        }, 500);
        return;
      }

      const res = await saveBodyMeasurementsAction({
        unit,
        values: valuesToSave,
        method: "assisted",
        confidence: "verified",
        scannerVersion: "fitly-cv-1.0",
        metadata: {
          scannedAt: scanResult?.scannedAt || new Date().toISOString(),
          frontQualityScore: scanResult?.frontQualityScore || 85,
          sideQualityScore: scanResult?.sideQualityScore || 0,
          calibratedHeightCm: scanResult?.heightCm || 175,
        },
      });

      if (res.success) {
        // Clear session storage upon success
        try {
          sessionStorage.removeItem("fitly_scanner_results");
        } catch {}
        router.push("/dashboard/body-profile");
      } else {
        setSaveError(res.error || "Failed to persist measurements.");
        setIsSaving(false);
      }
    } catch (err: unknown) {
      const errMsg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setSaveError(errMsg);
      setIsSaving(false);
    }
  };

  if (!isClient) {
    return (
      <div className="py-20 text-center space-y-3">
        <div className="w-8 h-8 border-2 border-[#141413]/30 border-t-[#141413] rounded-full animate-spin mx-auto" />
        <p className="text-xs text-[#78716C]">Loading scan analysis...</p>
      </div>
    );
  }

  // Fallback if user navigated directly without scanning
  if (!scanResult) {
    return (
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-8 sm:p-12 text-center space-y-6 max-w-xl mx-auto shadow-xs">
        <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] flex items-center justify-center mx-auto text-xl">
          📐
        </div>
        <div className="space-y-2">
          <h2 className="text-2xl font-serif font-bold text-[#141413]">
            No Active Scan Found
          </h2>
          <p className="text-xs text-[#78716C] leading-relaxed max-w-md mx-auto">
            We couldn&apos;t find an active scanning session in this browser window. Please complete a guided front-and-side camera scan first.
          </p>
        </div>
        <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
          <Link
            href="/dashboard/body-profile/scanner"
            className="w-full sm:w-auto px-6 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors"
          >
            Launch Camera Scanner
          </Link>
          <Link
            href="/dashboard/body-profile"
            className="w-full sm:w-auto px-6 py-2.5 rounded-full border border-[#DDD6C8] text-xs font-semibold text-[#5C574F] hover:bg-[#FAF8F5] transition-colors"
          >
            Return to Profile
          </Link>
        </div>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E8E4DC]">
        <div>
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FAF8F5] border border-[#E8E4DC] rounded-full text-xs font-mono text-[#967046] mb-2">
            <Sparkles className="w-3.5 h-3.5" />
            Computer Vision Analysis Complete
          </div>
          <h1 className="text-3xl font-serif font-bold text-[#141413]">
            Review &amp; Confirm Measurements
          </h1>
          <p className="text-xs text-[#78716C] mt-1 max-w-xl leading-relaxed">
            Examine the AI estimates against your saved profile. Every measurement can be adopted, retained, or manually adjusted before saving.
          </p>
        </div>

        {/* Action Controls */}
        <div className="flex items-center gap-3">
          {/* Unit Toggle */}
          <div className="inline-flex rounded-full bg-[#FAF8F5] border border-[#E8E4DC] p-0.5 text-xs font-medium">
            <button
              type="button"
              onClick={() => handleUnitSwitch("cm")}
              className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                unit === "cm"
                  ? "bg-[#141413] text-white shadow-xs font-semibold"
                  : "text-[#78716C] hover:text-[#141413]"
              }`}
            >
              cm / kg
            </button>
            <button
              type="button"
              onClick={() => handleUnitSwitch("in")}
              className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
                unit === "in"
                  ? "bg-[#141413] text-white shadow-xs font-semibold"
                  : "text-[#78716C] hover:text-[#141413]"
              }`}
            >
              in / lbs
            </button>
          </div>

          <Link
            href="/dashboard/body-profile/scanner"
            className="px-4 py-2 rounded-full border border-[#DDD6C8] text-xs font-semibold text-[#5C574F] hover:bg-[#FAF8F5] transition-colors flex items-center gap-1.5"
          >
            <RotateCcw className="w-3.5 h-3.5" />
            <span>Retake Scan</span>
          </Link>
        </div>
      </div>

      {/* Optical Calibration Provenance Card */}
      <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-2xl p-5 text-xs space-y-3">
        <div className="flex items-center justify-between">
          <span className="font-serif font-bold text-[#141413] text-sm">
            Optical Calibration &amp; Confidence Breakdown
          </span>
          <span className="font-mono text-[11px] text-[#78716C]">
            Model: MediaPipe Tasks Vision v1.0
          </span>
        </div>
        <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 pt-1">
          <div className="p-3 bg-white rounded-xl border border-[#E8E4DC]/80">
            <span className="text-[10px] text-[#8A857B] uppercase block">Reference Height</span>
            <span className="font-mono font-bold text-sm text-[#141413]">
              {scanResult.heightCm} cm
            </span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-[#E8E4DC]/80">
            <span className="text-[10px] text-[#8A857B] uppercase block">Front Silhouette</span>
            <span className="font-mono font-bold text-sm text-[#2E7D32]">
              {Math.round(scanResult.frontQualityScore)}% Confidence
            </span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-[#E8E4DC]/80">
            <span className="text-[10px] text-[#8A857B] uppercase block">Side Silhouette</span>
            <span className="font-mono font-bold text-sm text-[#967046]">
              {scanResult.sideQualityScore > 0
                ? `${Math.round(scanResult.sideQualityScore)}% Confidence`
                : "Skipped (2D Only)"}
            </span>
          </div>
          <div className="p-3 bg-white rounded-xl border border-[#E8E4DC]/80">
            <span className="text-[10px] text-[#8A857B] uppercase block">Spatial Scale</span>
            <span className="font-mono font-bold text-sm text-[#141413]">
              {scanResult.scaleCmPerPixel.toFixed(3)} cm/px
            </span>
          </div>
        </div>
        <p className="text-[11px] text-[#78716C] leading-relaxed italic">
          Disclaimer: Monocular smartphone photographs estimate linear skeletal segments via calibrated pixels. Circumference metrics (chest, waist, hips) represent projected ellipses and should be validated with a physical tape measure before ordering bespoke tailoring.
        </p>
      </div>

      {/* Measurement List Cards */}
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="flex items-center justify-between pb-2 border-b border-[#F0ECE1]">
          <h2 className="text-lg font-serif font-bold text-[#141413]">
            Estimated &amp; Saved Dimensions
          </h2>
          <span className="text-xs text-[#78716C]">
            Unit: {unit === "cm" ? "Centimeters (cm)" : "Inches (in)"}
          </span>
        </div>

        <div className="space-y-4">
          {ALL_MEASUREMENT_KEYS.map((key) => {
            const estimate: EstimatedDimension = scanResult.estimates[key] || {
              key,
              label: key.replace(/_/g, " "),
              estimatedValueCm: null,
              existingValueCm: getExistingMetric(existingRecord, key),
              confidence: "MANUAL MEASUREMENT REQUIRED",
              provenance: "MANUAL MEASUREMENT REQUIRED",
              uncertaintyExplanation: "Dimension not recovered from scan.",
            };

            const state = measurementStates[key] || {
              adoptedValueCm: null,
              manualInput: "",
              source: "none",
            };

            const estDisplay = estimate.estimatedValueCm
              ? formatMeasurementValue(
                  canonicalToDisplay(estimate.estimatedValueCm, key, unit),
                  key,
                  unit
                )
              : null;

            const existingDisplay = estimate.existingValueCm
              ? formatMeasurementValue(
                  canonicalToDisplay(estimate.existingValueCm, key, unit),
                  key,
                  unit
                )
              : null;

            const unitLabel = key === "weight_kg" ? (unit === "in" ? "lbs" : "kg") : unit;

            // Confidence Badge Styling
            let badgeBg = "bg-[#FAF8F5] text-[#78716C] border-[#E8E4DC]";
            if (estimate.confidence === "HIGH CONFIDENCE") {
              badgeBg = "bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]";
            } else if (estimate.confidence === "MODERATE CONFIDENCE") {
              badgeBg = "bg-[#FFF8E1] text-[#B78103] border-[#FFE082]";
            } else if (estimate.confidence === "LOW CONFIDENCE") {
              badgeBg = "bg-[#FFEBEE] text-[#C62828] border-[#FFCDD2]";
            } else if (estimate.confidence === "MANUAL MEASUREMENT REQUIRED") {
              badgeBg = "bg-[#FAF8F5] text-[#78716C] border-[#E8E4DC] border-dashed";
            }

            return (
              <div
                key={key}
                className="p-4 sm:p-5 rounded-xl border border-[#E8E4DC] bg-white transition-all space-y-3"
              >
                {/* Top Row: Label + Badges */}
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <span className="text-sm font-serif font-bold text-[#141413]">
                      {estimate.label}
                    </span>
                    {(CORE_MEASUREMENT_KEYS as readonly string[]).includes(key) && (
                      <span className="text-[10px] font-bold uppercase tracking-wider text-[#967046] px-2 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E8E4DC]">
                        Core
                      </span>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    <span
                      className={`text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full border ${badgeBg}`}
                    >
                      {estimate.confidence}
                    </span>
                    <span className="text-[10px] font-medium text-[#78716C] px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E8E4DC]">
                      {estimate.provenance}
                    </span>
                  </div>
                </div>

                {/* Explanation of Uncertainty */}
                <p className="text-xs text-[#5C574F] leading-relaxed">
                  {estimate.uncertaintyExplanation}
                </p>

                {/* Values & Decision Action Row */}
                <div className="pt-2 flex flex-col md:flex-row md:items-center justify-between gap-4 border-t border-[#F0ECE1]">
                  {/* Left: Sources Comparison */}
                  <div className="flex flex-wrap items-center gap-4 text-xs">
                    {estDisplay !== null && (
                      <div className="flex items-center gap-2">
                        <span className="text-[#8A857B]">AI Estimate:</span>
                        <span className="font-mono font-bold text-[#141413]">
                          {estDisplay} {unitLabel}
                        </span>
                        {state.source !== "ai" && (
                          <button
                            type="button"
                            onClick={() => adoptEstimate(key, estimate.estimatedValueCm)}
                            className="text-[11px] text-[#967046] underline font-medium hover:text-[#141413]"
                          >
                            Use This
                          </button>
                        )}
                      </div>
                    )}

                    {existingDisplay !== null && (
                      <div className="flex items-center gap-2">
                        <span className="text-[#8A857B]">Saved Profile:</span>
                        <span className="font-mono font-bold text-[#141413]">
                          {existingDisplay} {unitLabel}
                        </span>
                        {state.source !== "existing" && (
                          <button
                            type="button"
                            onClick={() => revertToExisting(key, estimate.existingValueCm ?? null)}
                            className="text-[11px] text-[#967046] underline font-medium hover:text-[#141413]"
                          >
                            Keep Saved
                          </button>
                        )}
                      </div>
                    )}
                  </div>

                  {/* Right: Active Confirmed Input */}
                  <div className="flex items-center gap-3">
                    <label className="text-xs text-[#78716C] whitespace-nowrap">
                      Confirmed Value:
                    </label>
                    <div className="relative w-32">
                      <input
                        type="number"
                        step="0.1"
                        value={state.manualInput}
                        onChange={(e) => handleManualInputChange(key, e.target.value)}
                        placeholder="—"
                        className="w-full px-3 py-1.5 text-right rounded-lg border border-[#DDD6C8] bg-white font-mono text-sm font-bold text-[#141413] focus:outline-hidden focus:border-[#141413]"
                      />
                      <span className="absolute inset-y-0 right-2 flex items-center pointer-events-none text-xs text-[#8A857B] font-mono">
                        {unitLabel}
                      </span>
                    </div>
                  </div>
                </div>
              </div>
            );
          })}
        </div>

        {/* Error Alert */}
        {saveError && (
          <div className="p-4 bg-[#FAF0EE] border border-[#F5D8D4] rounded-xl text-xs text-[#A04030] flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{saveError}</span>
          </div>
        )}

        {/* Privacy & Confirmation Footer */}
        <div className="pt-6 border-t border-[#F0ECE1] flex flex-col sm:flex-row items-center justify-between gap-4">
          <div className="flex items-center gap-2 text-xs text-[#78716C]">
            <ShieldCheck className="w-4 h-4 text-[#967046]" />
            <span>
              Values are only updated after you explicitly confirm. Unselected estimates are discarded.
            </span>
          </div>

          <button
            type="button"
            onClick={handleConfirmAndSave}
            disabled={isSaving}
            className="w-full sm:w-auto px-8 py-3 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-all flex items-center justify-center gap-2 shadow-md disabled:opacity-50 cursor-pointer"
          >
            {isSaving ? (
              <>
                <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                <span>Saving Measurements...</span>
              </>
            ) : (
              <>
                <Check className="w-4 h-4 text-[#CFC8BC]" />
                <span>Confirm &amp; Save into Profile</span>
              </>
            )}
          </button>
        </div>
      </div>
    </div>
  );
}
