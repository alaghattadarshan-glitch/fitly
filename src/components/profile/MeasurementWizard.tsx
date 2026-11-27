"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MeasurementKey,
  MeasurementUnit,
  AdditionalMeasurementKey,
  FitCategoryKey,
  CategoryFitLevel,
  CategoryFitPreferences,
} from "@/types";
import {
  CORE_MEASUREMENT_KEYS,
  ADDITIONAL_MEASUREMENT_KEYS,
  MEASUREMENT_CATALOGUE,
  validateMeasurementField,
  canonicalToDisplay,
  displayToCanonical,
  calculateProfileCompletion,
} from "@/lib/measurements";
import { saveBodyMeasurementsAction } from "@/app/actions/measurements";
import { MeasurementGuidanceModal } from "./MeasurementGuidanceModal";
import {
  ChevronRight,
  ChevronLeft,
  HelpCircle,
  AlertCircle,
  Save,
  Check,
  ArrowLeft,
  Sparkles,
} from "lucide-react";

interface MeasurementWizardProps {
  initialMetricValues: Partial<Record<MeasurementKey, number | null>> | null;
  initialUnit?: MeasurementUnit;
  initialCategoryFitPreferences?: CategoryFitPreferences;
  initialNotes?: string | null;
  isDemo?: boolean;
}

const FIT_CATEGORIES: { key: FitCategoryKey; label: string }[] = [
  { key: "t-shirts", label: "T-shirts" },
  { key: "shirts", label: "Shirts" },
  { key: "hoodies", label: "Hoodies" },
  { key: "jackets", label: "Jackets" },
  { key: "jeans", label: "Jeans" },
  { key: "trousers", label: "Trousers" },
  { key: "shorts", label: "Shorts" },
  { key: "dresses", label: "Dresses" },
  { key: "other", label: "Other Garments" },
];

const FIT_LEVELS: CategoryFitLevel[] = ["Slim", "Regular", "Relaxed", "Oversized"];

export function MeasurementWizard({
  initialMetricValues,
  initialUnit = "cm",
  initialCategoryFitPreferences = {},
  initialNotes = "",
  isDemo = false,
}: MeasurementWizardProps) {
  const router = useRouter();
  const [step, setStep] = useState<number>(1);
  const [unit, setUnit] = useState<MeasurementUnit>(initialUnit);
  const [activeGuidanceKey, setActiveGuidanceKey] = useState<MeasurementKey | null>(null);

  // Store user display inputs as strings to allow natural typing without glitchy decimal formatting
  const [formInputs, setFormInputs] = useState<Record<string, string>>(() => {
    const inputs: Record<string, string> = {};
    if (initialMetricValues) {
      Object.entries(initialMetricValues).forEach(([k, v]) => {
        if (v !== null && v !== undefined) {
          const displayVal = canonicalToDisplay(v, k as MeasurementKey, initialUnit);
          if (displayVal !== null) {
            inputs[k] = String(displayVal);
          }
        }
      });
    }
    return inputs;
  });

  const [fieldErrors, setFieldErrors] = useState<Partial<Record<MeasurementKey, string>>>({});
  const [categoryFitPreferences, setCategoryFitPreferences] = useState<CategoryFitPreferences>(
    initialCategoryFitPreferences
  );
  const [notes, setNotes] = useState<string>(initialNotes || "");
  const [isSaving, setIsSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  // When switching unit, convert active display inputs automatically
  function handleUnitSwitch(newUnit: MeasurementUnit) {
    if (newUnit === unit) return;

    const newInputs: Record<string, string> = {};
    Object.entries(formInputs).forEach(([key, valStr]) => {
      if (!valStr || isNaN(parseFloat(valStr))) return;
      const num = parseFloat(valStr);
      // First convert from current unit to canonical metric
      const canonical = displayToCanonical(num, key as MeasurementKey, unit);
      if (canonical !== null) {
        // Then convert to target unit for display
        const targetDisplay = canonicalToDisplay(canonical, key as MeasurementKey, newUnit);
        if (targetDisplay !== null) {
          newInputs[key] = String(targetDisplay);
        }
      }
    });

    setUnit(newUnit);
    setFormInputs(newInputs);
    // Clear field errors as unit bounds differ
    setFieldErrors({});
  }

  function handleInputChange(key: MeasurementKey, value: string) {
    setFormInputs((prev) => ({ ...prev, [key]: value }));

    // Immediate soft validation
    const validation = validateMeasurementField(key, value, unit);
    setFieldErrors((prev) => {
      const next = { ...prev };
      if (!validation.isValid) {
        next[key] = validation.error;
      } else {
        delete next[key];
      }
      return next;
    });
  }

  // Calculate current completion from inputs
  const currentMetricDraft: Partial<Record<MeasurementKey, number | null>> = {};
  Object.entries(formInputs).forEach(([key, valStr]) => {
    const num = parseFloat(valStr);
    if (!isNaN(num) && num > 0) {
      currentMetricDraft[key as MeasurementKey] = displayToCanonical(num, key as MeasurementKey, unit);
    }
  });
  const completionStats = calculateProfileCompletion(currentMetricDraft);

  // Validate only the current step's fields before proceeding
  function validateCurrentStep(): boolean {
    const errors: Partial<Record<MeasurementKey, string>> = {};
    let stepKeys: MeasurementKey[] = [];

    if (step === 2) stepKeys = ["height_cm", "weight_kg"];
    if (step === 3) stepKeys = ["chest_cm", "shoulder_width_cm", "neck_cm", "upper_arm_cm", "sleeve_length_cm"];
    if (step === 4) stepKeys = ["waist_cm", "hips_cm", "inseam_cm", "thigh_cm", "outseam_cm"];

    for (const key of stepKeys) {
      const val = formInputs[key];
      const res = validateMeasurementField(key, val, unit);
      if (!res.isValid && res.error) {
        errors[key] = res.error;
      }
    }

    setFieldErrors((prev) => ({ ...prev, ...errors }));
    return Object.keys(errors).length === 0;
  }

  function handleNext() {
    if (step > 1 && step < 5) {
      const isValid = validateCurrentStep();
      if (!isValid) return;
    }
    setStep((prev) => Math.min(6, prev + 1));
  }

  function handleBack() {
    setStep((prev) => Math.max(1, prev - 1));
  }

  async function handleSaveProfile() {
    try {
      setIsSaving(true);
      setSaveError(null);

      // Validate all entered fields before save
      const allErrors: Partial<Record<MeasurementKey, string>> = {};
      Object.entries(formInputs).forEach(([k, v]) => {
        const res = validateMeasurementField(k as MeasurementKey, v, unit);
        if (!res.isValid && res.error) {
          allErrors[k as MeasurementKey] = res.error;
        }
      });

      if (Object.keys(allErrors).length > 0) {
        setFieldErrors(allErrors);
        setSaveError("Please resolve invalid measurement values before saving.");
        setIsSaving(false);
        return;
      }

      if (isDemo) {
        // Demo simulation
        setTimeout(() => {
          setIsSaving(false);
          router.push("/dashboard/body-profile");
        }, 600);
        return;
      }

      const res = await saveBodyMeasurementsAction({
        unit,
        values: formInputs,
        notes: notes.trim() || undefined,
        categoryFitPreferences,
      });

      if (res.success) {
        router.push("/dashboard/body-profile");
      } else {
        setSaveError(res.error || "Failed to save profile.");
        if (res.fieldErrors) {
          setFieldErrors(res.fieldErrors);
        }
        setIsSaving(false);
      }
    } catch (err: unknown) {
      const msg = err instanceof Error ? err.message : "An unexpected error occurred.";
      setSaveError(msg);
      setIsSaving(false);
    }
  }

  // Render a measurement input field
  function renderField(key: MeasurementKey, isRequired: boolean = false) {
    const guidance = MEASUREMENT_CATALOGUE[key];
    const isWeight = key === "weight_kg";
    const unitLabel = isWeight ? (unit === "in" ? "lbs" : "kg") : unit;
    const value = formInputs[key] || "";
    const error = fieldErrors[key];

    return (
      <div key={key} className="space-y-1.5">
        <div className="flex items-center justify-between">
          <label className="text-xs font-semibold text-[#141413] flex items-center gap-1.5">
            <span>{guidance.label}</span>
            {isRequired ? (
              <span className="text-[#967046] text-[10px] uppercase font-bold tracking-wider">
                *Required
              </span>
            ) : (
              <span className="text-[#8A857B] text-[10px] uppercase">Optional</span>
            )}
          </label>
          <button
            type="button"
            onClick={() => setActiveGuidanceKey(key)}
            className="text-xs text-[#967046] hover:text-[#141413] inline-flex items-center gap-1 font-medium transition-colors"
          >
            <HelpCircle className="w-3.5 h-3.5" />
            <span>Guide</span>
          </button>
        </div>

        <div className="relative">
          <input
            type="number"
            step="0.1"
            value={value}
            onChange={(e) => handleInputChange(key, e.target.value)}
            placeholder={isWeight ? (unit === "in" ? "e.g. 165" : "e.g. 75") : unit === "in" ? "e.g. 38.5" : "e.g. 98"}
            className={`w-full px-4 py-2.5 rounded-xl border bg-white text-sm font-mono text-[#141413] placeholder-[#A8A29E] transition-all focus:outline-hidden ${
              error
                ? "border-[#A04030] focus:ring-2 focus:ring-[#A04030]/20"
                : "border-[#E8E4DC] focus:border-[#141413] focus:ring-2 focus:ring-[#141413]/10"
            }`}
          />
          <div className="absolute inset-y-0 right-0 pr-4 flex items-center pointer-events-none text-xs text-[#8A857B] font-mono">
            {unitLabel}
          </div>
        </div>

        {error ? (
          <p className="text-xs text-[#A04030] flex items-center gap-1">
            <AlertCircle className="w-3 h-3 shrink-0" />
            <span>{error}</span>
          </p>
        ) : (
          <p className="text-[11px] text-[#78716C] leading-normal">{guidance.shortDescription}</p>
        )}
      </div>
    );
  }

  return (
    <div className="max-w-3xl mx-auto space-y-8 animate-in fade-in duration-300">
      {/* Top Navigation & Unit Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8E4DC]">
        <Link
          href="/dashboard/body-profile"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C574F] hover:text-[#141413] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Exit to Body Profile</span>
        </Link>

        {/* Unit Selector */}
        <div className="flex items-center gap-3">
          <span className="text-xs text-[#78716C]">Preferred Unit:</span>
          <div className="bg-white p-1 rounded-xl border border-[#E8E4DC] flex items-center shadow-xs">
            <button
              type="button"
              onClick={() => handleUnitSwitch("cm")}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                unit === "cm"
                  ? "bg-[#141413] text-white shadow-xs"
                  : "text-[#5C574F] hover:text-[#141413]"
              }`}
            >
              Metric (cm / kg)
            </button>
            <button
              type="button"
              onClick={() => handleUnitSwitch("in")}
              className={`px-3 py-1 text-xs font-semibold rounded-lg transition-all ${
                unit === "in"
                  ? "bg-[#141413] text-white shadow-xs"
                  : "text-[#5C574F] hover:text-[#141413]"
              }`}
            >
              Imperial (in / lbs)
            </button>
          </div>
        </div>
      </div>

      {/* Progress Step Stepper */}
      <div className="bg-white p-4 sm:p-6 rounded-2xl border border-[#E8E4DC] shadow-xs">
        <div className="flex items-center justify-between mb-3">
          <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
            Step {step} of 6
          </span>
          <div className="flex items-center gap-2">
            <span className="text-xs text-[#5C574F]">Profile Progress:</span>
            <span className="text-xs font-mono font-bold text-[#141413]">
              {completionStats.percentage}%
            </span>
          </div>
        </div>

        {/* Progress Bar */}
        <div className="w-full h-2 bg-[#FAF8F5] rounded-full overflow-hidden border border-[#E8E4DC]">
          <div
            className="h-full bg-[#141413] transition-all duration-300 rounded-full"
            style={{ width: `${(step / 6) * 100}%` }}
          />
        </div>

        {/* Step Tabs */}
        <div className="hidden sm:grid grid-cols-6 gap-2 mt-4 text-center text-[11px] font-medium text-[#78716C]">
          <span className={step === 1 ? "text-[#141413] font-bold" : ""}>1. Intro</span>
          <span className={step === 2 ? "text-[#141413] font-bold" : ""}>2. Basics</span>
          <span className={step === 3 ? "text-[#141413] font-bold" : ""}>3. Upper Body</span>
          <span className={step === 4 ? "text-[#141413] font-bold" : ""}>4. Lower Body</span>
          <span className={step === 5 ? "text-[#141413] font-bold" : ""}>5. Review</span>
          <span className={step === 6 ? "text-[#141413] font-bold" : ""}>6. Save</span>
        </div>
      </div>

      {/* Step Content Card */}
      <div className="bg-white p-6 sm:p-10 rounded-2xl border border-[#E8E4DC] shadow-xs">
        {/* STEP 1: Introduction & Preparation Checklist */}
        {step === 1 && (
          <div className="space-y-6 animate-in fade-in">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
                Welcome to Calibration
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
                Let&apos;s get to know your fit.
              </h2>
              <p className="text-sm text-[#5C574F] leading-relaxed">
                Accurate body measurements allow FITLY to compare your physical dimensions directly against official brand garment size charts (Zara, H&M, Nike, and global luxury retailers) to pinpoint your exact size.
              </p>
            </div>

            <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl p-5 space-y-4">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413] flex items-center gap-2">
                <Check className="w-4 h-4 text-[#967046]" />
                Measurement Preparation Checklist
              </h3>
              <ul className="space-y-3 text-xs sm:text-sm text-[#4A4740]">
                <li className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-white border border-[#DDD6C8] flex items-center justify-center text-[10px] font-bold shrink-0">1</span>
                  <span><strong>Flexible Measuring Tape:</strong> Use a standard cloth tailor&apos;s tape (avoid metal construction tapes).</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-white border border-[#DDD6C8] flex items-center justify-center text-[10px] font-bold shrink-0">2</span>
                  <span><strong>Stand Naturally:</strong> Breathe normally and avoid sucking in your stomach or puffing your chest.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-white border border-[#DDD6C8] flex items-center justify-center text-[10px] font-bold shrink-0">3</span>
                  <span><strong>Lightweight Clothing:</strong> Measure against bare skin or lightweight undergarments for true accuracy.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-white border border-[#DDD6C8] flex items-center justify-center text-[10px] font-bold shrink-0">4</span>
                  <span><strong>Snug but Comfortable:</strong> Keep the tape parallel to the floor; do not pull it so tightly that it compresses tissue.</span>
                </li>
                <li className="flex items-start gap-3">
                  <span className="w-5 h-5 rounded-full bg-white border border-[#DDD6C8] flex items-center justify-center text-[10px] font-bold shrink-0">5</span>
                  <span><strong>Ask a Partner if Needed:</strong> Having a friend measure shoulder width and sleeve length ensures the highest accuracy.</span>
                </li>
              </ul>
            </div>

            <p className="text-xs text-[#78716C] italic">
              Note: You can save partially completed profiles at any point. You are never forced to supply optional measurements.
            </p>
          </div>
        )}

        {/* STEP 2: Basic Measurements (Height & Optional Weight) */}
        {step === 2 && (
          <div className="space-y-6 animate-in fade-in">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
                Step 2 — Stature & Mass
              </span>
              <h2 className="text-2xl font-serif font-bold text-[#141413]">
                Basic Measurements
              </h2>
              <p className="text-sm text-[#5C574F]">
                Height is a core baseline for garment lengths and proportions. Weight is optional context.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              {renderField("height_cm", true)}
              {renderField("weight_kg", false)}
            </div>
          </div>
        )}

        {/* STEP 3: Upper Body Measurements */}
        {step === 3 && (
          <div className="space-y-6 animate-in fade-in">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
                Step 3 — Upper Body Specs
              </span>
              <h2 className="text-2xl font-serif font-bold text-[#141413]">
                Upper Body Measurements
              </h2>
              <p className="text-sm text-[#5C574F]">
                Used to determine shirt, jacket, knitwear, and coat sizing.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              {renderField("chest_cm", true)}
              {renderField("shoulder_width_cm", true)}
              {renderField("neck_cm", false)}
              {renderField("upper_arm_cm", false)}
              <div className="sm:col-span-2">
                {renderField("sleeve_length_cm", false)}
              </div>
            </div>
          </div>
        )}

        {/* STEP 4: Lower Body Measurements */}
        {step === 4 && (
          <div className="space-y-6 animate-in fade-in">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
                Step 4 — Lower Body Specs
              </span>
              <h2 className="text-2xl font-serif font-bold text-[#141413]">
                Lower Body Measurements
              </h2>
              <p className="text-sm text-[#5C574F]">
                Used to calibrate jeans, trousers, shorts, and skirt sizing.
              </p>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-6 pt-2">
              {renderField("waist_cm", true)}
              {renderField("hips_cm", true)}
              {renderField("inseam_cm", false)}
              {renderField("thigh_cm", false)}
              {renderField("outseam_cm", false)}
              {renderField("torso_length_cm", false)}
              <div className="sm:col-span-2 space-y-1.5">
                <label className="text-xs font-semibold text-[#141413] flex items-center gap-1.5">
                  <span>Optional Measurement Notes</span>
                  <span className="text-[#8A857B] text-[10px] uppercase">Optional</span>
                </label>
                <textarea
                  value={notes}
                  onChange={(e) => setNotes(e.target.value)}
                  rows={2}
                  placeholder="e.g. Broad shoulders, prefer extra sleeve room, high-waisted trouser preference..."
                  className="w-full px-4 py-2.5 rounded-xl border border-[#E8E4DC] bg-white text-sm text-[#141413] placeholder-[#A8A29E] focus:outline-hidden focus:border-[#141413]"
                />
              </div>
            </div>
          </div>
        )}

        {/* STEP 5: Review All Entered Values */}
        {step === 5 && (
          <div className="space-y-6 animate-in fade-in">
            <div className="space-y-2">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
                Step 5 — Review & Verify
              </span>
              <h2 className="text-2xl font-serif font-bold text-[#141413]">
                Review Your Body Measurements
              </h2>
              <p className="text-sm text-[#5C574F]">
                Review your entered specs in {unit === "cm" ? "centimeters" : "inches"}. Click on any field to adjust.
              </p>
            </div>

            {/* Core Required Section */}
            <div className="space-y-3 pt-2">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#967046]">
                Core Required Measurements (70% Calibrated)
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {CORE_MEASUREMENT_KEYS.map((key) => {
                  const guidance = MEASUREMENT_CATALOGUE[key];
                  const val = formInputs[key];
                  const hasVal = Boolean(val && !isNaN(parseFloat(val)));

                  return (
                    <div
                      key={key}
                      className={`p-3 rounded-xl border flex items-center justify-between ${
                        hasVal ? "bg-white border-[#E8E4DC]" : "bg-[#FAF0EE] border-[#F5D8D4]"
                      }`}
                    >
                      <div>
                        <span className="text-[11px] text-[#78716C] block">{guidance.label}</span>
                        <span className={`text-sm font-mono font-bold ${hasVal ? "text-[#141413]" : "text-[#A04030]"}`}>
                          {hasVal ? `${val} ${unit}` : "Missing (Required)"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (key === "height_cm") setStep(2);
                          else if (key === "chest_cm" || key === "shoulder_width_cm") setStep(3);
                          else setStep(4);
                        }}
                        className="text-xs text-[#967046] hover:underline font-semibold"
                      >
                        Edit
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Additional Measurements Section */}
            <div className="space-y-3 pt-4 border-t border-[#F0ECE1]">
              <h3 className="text-xs font-bold uppercase tracking-wider text-[#5C574F]">
                Additional & Optional Measurements
              </h3>
              <div className="grid grid-cols-1 sm:grid-cols-2 md:grid-cols-3 gap-3">
                {[...ADDITIONAL_MEASUREMENT_KEYS, "weight_kg" as MeasurementKey].map((key) => {
                  const guidance = MEASUREMENT_CATALOGUE[key];
                  const isWeight = key === "weight_kg";
                  const unitLabel = isWeight ? (unit === "in" ? "lbs" : "kg") : unit;
                  const val = formInputs[key];
                  const hasVal = Boolean(val && !isNaN(parseFloat(val)));

                  return (
                    <div
                      key={key}
                      className={`p-3 rounded-xl border flex items-center justify-between ${
                        hasVal ? "bg-white border-[#E8E4DC]" : "bg-[#FAF8F5] border-[#E8E4DC] border-dashed"
                      }`}
                    >
                      <div>
                        <span className="text-[11px] text-[#78716C] block">{guidance.label}</span>
                        <span className="text-sm font-mono font-bold text-[#141413]">
                          {hasVal ? `${val} ${unitLabel}` : "Not recorded"}
                        </span>
                      </div>
                      <button
                        type="button"
                        onClick={() => {
                          if (key === "weight_kg") setStep(2);
                          else if (ADDITIONAL_MEASUREMENT_KEYS.slice(0, 3).includes(key as AdditionalMeasurementKey)) setStep(3);
                          else setStep(4);
                        }}
                        className="text-xs text-[#5C574F] hover:underline font-semibold"
                      >
                        {hasVal ? "Edit" : "+ Add"}
                      </button>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Category-Specific Fit Preferences */}
            <div className="space-y-3 pt-4 border-t border-[#F0ECE1]">
              <div className="space-y-1">
                <h3 className="text-xs font-bold uppercase tracking-wider text-[#967046]">
                  Category-Specific Fit Preferences
                </h3>
                <p className="text-xs text-[#78716C]">
                  Customize your preferred drape independently per garment category (e.g. Oversized T-shirts, Regular Trousers).
                </p>
              </div>
              <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                {FIT_CATEGORIES.map((cat) => {
                  const selected = categoryFitPreferences[cat.key] || "Regular";
                  return (
                    <div
                      key={cat.key}
                      className="p-3 rounded-xl border border-[#E8E4DC] bg-[#FAF8F5] space-y-2"
                    >
                      <span className="text-xs font-semibold text-[#141413] block">
                        {cat.label}
                      </span>
                      <div className="grid grid-cols-4 gap-1">
                        {FIT_LEVELS.map((lvl) => (
                          <button
                            key={lvl}
                            type="button"
                            onClick={() =>
                              setCategoryFitPreferences((prev) => ({
                                ...prev,
                                [cat.key]: lvl,
                              }))
                            }
                            className={`py-1 rounded-md text-[10px] font-semibold transition-all cursor-pointer ${
                              selected === lvl
                                ? "bg-[#141413] text-white"
                                : "bg-white text-[#5C574F] border border-[#E8E4DC] hover:border-[#141413]"
                            }`}
                          >
                            {lvl}
                          </button>
                        ))}
                      </div>
                    </div>
                  );
                })}
              </div>
            </div>

            {/* Missing Measurement Reliability Notice */}
            {!completionStats.isReadyForMatching && (
              <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-start gap-2.5">
                <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-amber-700" />
                <div>
                  <p className="font-semibold">Missing Core Measurements Notice</p>
                  <p className="mt-0.5 text-amber-800">
                    Some core measurements are not entered yet. Recommendations for categories that depend on missing dimensions will be flagged as lower confidence. FITLY never invents missing measurements.
                  </p>
                </div>
              </div>
            )}
          </div>
        )}

        {/* STEP 6: Confirmation & Save Profile */}
        {step === 6 && (
          <div className="space-y-6 text-center py-4 animate-in fade-in">
            <div className="w-16 h-16 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] mx-auto flex items-center justify-center text-[#967046]">
              <Sparkles className="w-8 h-8" />
            </div>

            <div className="space-y-2 max-w-md mx-auto">
              <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
                Ready to Commit
              </span>
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
                Save Your Body Profile
              </h2>
              <p className="text-sm text-[#5C574F] leading-relaxed">
                Your measurements will be saved securely to your personal account. Whenever you update your values in the future, a historical snapshot is automatically catalogued.
              </p>
            </div>

            <div className="max-w-xs mx-auto p-4 bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl text-xs space-y-1">
              <div className="flex justify-between">
                <span className="text-[#78716C]">Profile Completion:</span>
                <span className="font-mono font-bold text-[#141413]">{completionStats.percentage}%</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#78716C]">Measurements Entered:</span>
                <span className="font-mono font-bold text-[#141413]">{completionStats.totalCompletedCount} of 12</span>
              </div>
              <div className="flex justify-between">
                <span className="text-[#78716C]">Sizing Readiness:</span>
                <span className="font-semibold text-[#141413]">
                  {completionStats.isReadyForMatching ? "✅ Ready for Brand Matching" : "⏳ Core Incomplete"}
                </span>
              </div>
            </div>

            {saveError && (
              <div className="max-w-md mx-auto p-3 bg-[#FAF0EE] border border-[#F5D8D4] text-[#A04030] text-xs rounded-xl flex items-center gap-2 text-left">
                <AlertCircle className="w-4 h-4 shrink-0" />
                <span>{saveError}</span>
              </div>
            )}
          </div>
        )}

        {/* Wizard Controls Footer */}
        <div className="mt-10 pt-6 border-t border-[#F0ECE1] flex items-center justify-between gap-4">
          {step > 1 ? (
            <button
              type="button"
              onClick={handleBack}
              disabled={isSaving}
              className="px-5 py-2.5 rounded-full border border-[#DDD6C8] text-xs font-semibold text-[#5C574F] hover:bg-[#FAF8F5] transition-colors flex items-center gap-1.5 cursor-pointer"
            >
              <ChevronLeft className="w-3.5 h-3.5" />
              <span>Back</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-3">
            {step < 6 ? (
              <button
                type="button"
                onClick={handleNext}
                className="px-6 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
              >
                <span>Continue</span>
                <ChevronRight className="w-3.5 h-3.5" />
              </button>
            ) : (
              <button
                type="button"
                onClick={handleSaveProfile}
                disabled={isSaving}
                className="px-7 py-3 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors flex items-center gap-2 shadow-md disabled:opacity-50 cursor-pointer"
              >
                {isSaving ? (
                  <>
                    <div className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    <span>Saving Profile...</span>
                  </>
                ) : (
                  <>
                    <Save className="w-4 h-4 text-[#CFC8BC]" />
                    <span>Save My Body Profile</span>
                  </>
                )}
              </button>
            )}
          </div>
        </div>
      </div>

      {/* Guidance Modal */}
      <MeasurementGuidanceModal
        measurementKey={activeGuidanceKey}
        unit={unit}
        isOpen={Boolean(activeGuidanceKey)}
        onClose={() => setActiveGuidanceKey(null)}
      />
    </div>
  );
}
