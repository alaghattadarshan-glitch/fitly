"use client";

import React, { useState } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  MeasurementKey,
  MeasurementUnit,
  BodyMeasurementsRecord,
} from "@/types";
import {
  CORE_MEASUREMENT_KEYS,
  ADDITIONAL_MEASUREMENT_KEYS,
  MEASUREMENT_CATALOGUE,
  formatMeasurementValue,
  calculateProfileCompletion,
} from "@/lib/measurements";
import { BodySilhouette } from "./BodySilhouette";
import { MeasurementGuidanceModal } from "./MeasurementGuidanceModal";
import { DeleteProfileModal } from "./DeleteProfileModal";
import { deleteBodyMeasurementsAction } from "@/app/actions/measurements";
import {
  Ruler,
  Calendar,
  History,
  Edit3,
  Trash2,
  HelpCircle,
  ArrowRight,
  ShieldCheck,
  Camera,
  Sparkles,
} from "lucide-react";

interface BodyProfileViewProps {
  initialMeasurements: Partial<Record<MeasurementKey, number | null>> | null;
  rawRecord?: BodyMeasurementsRecord | null;
  lastUpdatedText?: string | null;
  initialUnit?: MeasurementUnit;
  isDemo?: boolean;
}

export function BodyProfileView({
  initialMeasurements,
  lastUpdatedText,
  initialUnit = "cm",
  isDemo = false,
}: BodyProfileViewProps) {
  const router = useRouter();
  const [unit, setUnit] = useState<MeasurementUnit>(initialUnit);
  const [measurements, setMeasurements] = useState<Partial<Record<MeasurementKey, number | null>>>(
    initialMeasurements || {}
  );
  const [selectedGuidanceKey, setSelectedGuidanceKey] = useState<MeasurementKey | null>(null);
  const [isDeleteModalOpen, setIsDeleteModalOpen] = useState(false);
  const [deleteNotice, setDeleteNotice] = useState<string | null>(null);

  const completion = calculateProfileCompletion(measurements);

  async function handleConfirmDelete() {
    if (isDemo) {
      setMeasurements({});
      setIsDeleteModalOpen(false);
      setDeleteNotice("Profile reset (Demo Mode).");
      return;
    }

    const res = await deleteBodyMeasurementsAction();
    if (res.success) {
      setMeasurements({});
      setIsDeleteModalOpen(false);
      router.refresh();
    } else {
      alert(res.error || "Failed to delete measurements.");
    }
  }

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      {/* 1. Header with Stats & Actions */}
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col lg:flex-row lg:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FAF8F5] border border-[#E8E4DC] rounded-full text-xs font-mono text-[#967046]">
            <span className="w-1.5 h-1.5 rounded-full bg-[#967046]" />
            Universal Fit Identity
          </div>
          <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413]">
            Your Body Profile
          </h1>
          <p className="text-sm text-[#5C574F] max-w-xl leading-relaxed">
            Your measurements, your fit identity. One profile for every brand.
          </p>
        </div>

        {/* Right side widgets: Unit toggle + Scan CTA + Manual Edit */}
        <div className="flex flex-wrap items-center gap-3">
          {/* Unit Toggle Pill */}
          <div className="bg-[#FAF8F5] p-1 rounded-xl border border-[#E8E4DC] flex items-center">
            <button
              type="button"
              onClick={() => setUnit("cm")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                unit === "cm"
                  ? "bg-[#141413] text-white shadow-xs"
                  : "text-[#5C574F] hover:text-[#141413]"
              }`}
            >
              Metric (cm)
            </button>
            <button
              type="button"
              onClick={() => setUnit("in")}
              className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
                unit === "in"
                  ? "bg-[#141413] text-white shadow-xs"
                  : "text-[#5C574F] hover:text-[#141413]"
              }`}
            >
              Imperial (in)
            </button>
          </div>

          {/* Primary CTA: Scan My Body */}
          <Link
            href="/dashboard/body-profile/scanner"
            className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-all shadow-sm hover:scale-[1.02]"
          >
            <Camera className="w-3.5 h-3.5 text-[#CFC8BC]" />
            <span>Scan My Body</span>
          </Link>

          {/* Secondary CTA: Enter Measurements Manually */}
          <Link
            href="/dashboard/body-profile/edit"
            className="inline-flex items-center gap-2 px-4 py-2.5 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-xs font-semibold text-[#141413] hover:bg-[#F0ECE1] transition-colors"
          >
            <Edit3 className="w-3.5 h-3.5 text-[#5C574F]" />
            <span>Enter Measurements Manually</span>
          </Link>

          {/* Version History Link */}
          <Link
            href="/dashboard/body-profile/history"
            className="inline-flex items-center gap-1.5 px-3.5 py-2.5 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-xs font-semibold text-[#5C574F] hover:bg-[#F0ECE1] hover:text-[#141413] transition-colors"
            title="Inspect measurement versions"
          >
            <History className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">History</span>
          </Link>
        </div>
      </div>

      {deleteNotice && (
        <div className="p-4 bg-[#ECFDF5] border border-[#A7F3D0] rounded-xl text-xs text-[#065F46] flex items-center justify-between">
          <span>{deleteNotice}</span>
          <button
            onClick={() => setDeleteNotice(null)}
            className="text-xs font-bold underline"
          >
            Dismiss
          </button>
        </div>
      )}

      {/* 2. Key Metrics Card Row */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        {/* Metric 1: Completion */}
        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-[#8A857B] block font-medium">Profile Calibration</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-serif font-bold text-[#141413]">
                {completion.percentage}%
              </span>
              <span className="text-[11px] text-[#5C574F]">
                {completion.isReadyForMatching ? "Ready for matching" : "Core required"}
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] flex items-center justify-center text-[#967046] font-mono font-bold text-xs">
            {completion.totalCompletedCount}/12
          </div>
        </div>

        {/* Metric 2: Core Measurements */}
        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-[#8A857B] block font-medium">Core Measurements</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-2xl font-serif font-bold text-[#141413]">
                {completion.coreCompletedCount} / 5
              </span>
              <span className="text-[11px] text-[#5C574F]">
                {completion.coreCompletedCount === 5 ? "All captured" : `${5 - completion.coreCompletedCount} missing`}
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] flex items-center justify-center text-[#141413]">
            <Ruler className="w-4 h-4" />
          </div>
        </div>

        {/* Metric 3: Active Unit */}
        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-[#8A857B] block font-medium">Active Unit System</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-xl font-serif font-bold text-[#141413]">
                {unit === "cm" ? "Metric (cm / kg)" : "Imperial (in / lbs)"}
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] flex items-center justify-center text-[#141413] text-xs font-mono font-bold">
            {unit}
          </div>
        </div>

        {/* Metric 4: Last Updated */}
        <div className="bg-white border border-[#E8E4DC] rounded-xl p-5 shadow-xs flex items-center justify-between">
          <div>
            <span className="text-xs text-[#8A857B] block font-medium">Last Measured</span>
            <div className="flex items-baseline gap-2 mt-1">
              <span className="text-sm font-semibold text-[#141413] truncate max-w-[150px]">
                {lastUpdatedText || "Never updated"}
              </span>
            </div>
          </div>
          <div className="w-10 h-10 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] flex items-center justify-center text-[#141413]">
            <Calendar className="w-4 h-4" />
          </div>
        </div>
      </div>

      {/* AI Body Scanner Promo / Direct Entry Banner */}
      <div className="bg-gradient-to-r from-[#141413] to-[#262421] text-white rounded-2xl p-6 sm:p-7 shadow-md flex flex-col md:flex-row md:items-center justify-between gap-6 border border-[#3A3833]">
        <div className="space-y-2 max-w-xl">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-white/10 rounded-full text-xs font-mono text-[#E8DCC8]">
            <Sparkles className="w-3.5 h-3.5 text-[#CFC8BC]" />
            <span>AI Optical Body Scanner</span>
          </div>
          <h2 className="text-xl sm:text-2xl font-serif font-bold text-white">
            Skip the tape measure with dual-view camera scanning.
          </h2>
          <p className="text-xs sm:text-sm text-[#CFC8BC] leading-relaxed">
            Take guided front and side views in your browser. MediaPipe computer vision detects anatomical landmarks and estimates key garment dimensions with full uncertainty disclosure.
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-3 shrink-0">
          <Link
            href="/dashboard/body-profile/scanner"
            className="px-6 py-3 rounded-full bg-white text-[#141413] text-xs font-semibold hover:bg-[#FAF8F5] transition-all flex items-center gap-2 shadow-xs cursor-pointer"
          >
            <Camera className="w-4 h-4 text-[#967046]" />
            <span>Launch Scanner</span>
          </Link>
          <Link
            href="/dashboard/body-profile/edit"
            className="px-5 py-3 rounded-full bg-white/10 text-white text-xs font-semibold hover:bg-white/20 transition-all border border-white/20"
          >
            <span>Manual Entry</span>
          </Link>
        </div>
      </div>

      {/* 3. Visual Silhouette Anatomy Section */}
      <section className="space-y-4">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              Body Overview & Visual Mapping
            </h2>
            <p className="text-xs text-[#5C574F]">
              Click on any anatomical hotspot to view placement rules and measured specifications.
            </p>
          </div>
        </div>

        <BodySilhouette
          measurements={measurements}
          unit={unit}
          onSelectPoint={(key) => setSelectedGuidanceKey(key)}
        />
      </section>

      {/* 4. Complete Measurement Breakdown Tabs/Cards */}
      <section className="space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-2 border-b border-[#E8E4DC]">
          <div>
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              Measurement Specifications
            </h2>
            <p className="text-xs text-[#5C574F]">
              All measurements are stored in high-precision canonical metric units. Displayed in {unit === "cm" ? "centimeters" : "inches"}.
            </p>
          </div>

          <Link
            href="/dashboard/body-profile/edit"
            className="text-xs font-semibold text-[#967046] hover:underline flex items-center gap-1 self-start sm:self-auto"
          >
            <span>Update Values</span>
            <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {/* Core Measurements Grid */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#967046]" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#141413]">
              Required Core Dimensions (70% Fit Impact)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {CORE_MEASUREMENT_KEYS.map((key) => {
              const guidance = MEASUREMENT_CATALOGUE[key];
              const rawVal = measurements[key];
              const isRecorded = rawVal !== null && rawVal !== undefined;

              return (
                <div
                  key={key}
                  className={`bg-white border rounded-xl p-5 transition-all shadow-xs flex flex-col justify-between ${
                    isRecorded ? "border-[#E8E4DC]" : "border-[#E8E4DC] border-dashed bg-[#FAF8F5]/50"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#967046]">
                        Core
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedGuidanceKey(key)}
                        aria-label={`Guidance for ${guidance.label}`}
                        className="text-[#8A857B] hover:text-[#141413] transition-colors"
                      >
                        <HelpCircle className="w-4 h-4" />
                      </button>
                    </div>

                    <h4 className="text-base font-serif font-bold text-[#141413] mt-1">
                      {guidance.label}
                    </h4>
                    <p className="text-xs text-[#5C574F] mt-1 line-clamp-2">
                      {guidance.shortDescription}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-[#F0ECE1] flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-[#8A857B] block">Recorded Spec</span>
                      <span className={`text-base font-mono font-bold ${isRecorded ? "text-[#141413]" : "text-[#A8A29E] italic"}`}>
                        {formatMeasurementValue(rawVal, key, unit)}
                      </span>
                    </div>

                    <Link
                      href="/dashboard/body-profile/edit"
                      className="text-xs text-[#5C574F] hover:text-[#141413] font-medium underline"
                    >
                      {isRecorded ? "Edit" : "+ Add"}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Additional Tailoring Dimensions Grid */}
        <div className="space-y-3 pt-6">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#141413]" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#141413]">
              Additional Tailoring Dimensions (Optional)
            </h3>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {ADDITIONAL_MEASUREMENT_KEYS.map((key) => {
              const guidance = MEASUREMENT_CATALOGUE[key];
              const rawVal = measurements[key];
              const isRecorded = rawVal !== null && rawVal !== undefined;

              return (
                <div
                  key={key}
                  className={`bg-white border rounded-xl p-5 transition-all shadow-xs flex flex-col justify-between ${
                    isRecorded ? "border-[#E8E4DC]" : "border-[#E8E4DC] border-dashed bg-[#FAF8F5]/50"
                  }`}
                >
                  <div>
                    <div className="flex items-start justify-between gap-2">
                      <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A857B]">
                        Tailoring
                      </span>
                      <button
                        type="button"
                        onClick={() => setSelectedGuidanceKey(key)}
                        aria-label={`Guidance for ${guidance.label}`}
                        className="text-[#8A857B] hover:text-[#141413] transition-colors"
                      >
                        <HelpCircle className="w-4 h-4" />
                      </button>
                    </div>

                    <h4 className="text-base font-serif font-bold text-[#141413] mt-1">
                      {guidance.label}
                    </h4>
                    <p className="text-xs text-[#5C574F] mt-1 line-clamp-2">
                      {guidance.shortDescription}
                    </p>
                  </div>

                  <div className="mt-5 pt-3 border-t border-[#F0ECE1] flex items-center justify-between">
                    <div>
                      <span className="text-[11px] text-[#8A857B] block">Recorded Spec</span>
                      <span className={`text-base font-mono font-bold ${isRecorded ? "text-[#141413]" : "text-[#A8A29E] italic"}`}>
                        {formatMeasurementValue(rawVal, key, unit)}
                      </span>
                    </div>

                    <Link
                      href="/dashboard/body-profile/edit"
                      className="text-xs text-[#5C574F] hover:text-[#141413] font-medium underline"
                    >
                      {isRecorded ? "Edit" : "+ Add"}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Optional Biometrics (Weight) */}
        <div className="space-y-3 pt-6">
          <div className="flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-[#78716C]" />
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#141413]">
              Optional Biometric Context
            </h3>
          </div>

          <div className="max-w-md bg-white border border-[#E8E4DC] rounded-xl p-5 shadow-xs flex flex-col justify-between">
            <div>
              <div className="flex items-start justify-between gap-2">
                <span className="text-[11px] font-semibold uppercase tracking-wider text-[#8A857B]">
                  Biometric
                </span>
                <button
                  type="button"
                  onClick={() => setSelectedGuidanceKey("weight_kg")}
                  aria-label="Guidance for Weight"
                  className="text-[#8A857B] hover:text-[#141413] transition-colors"
                >
                  <HelpCircle className="w-4 h-4" />
                </button>
              </div>

              <h4 className="text-base font-serif font-bold text-[#141413] mt-1">
                Body Weight
              </h4>
              <p className="text-xs text-[#5C574F] mt-1">
                Optional reference. Weight is never substituted for actual garment circumference measurements.
              </p>
            </div>

            <div className="mt-5 pt-3 border-t border-[#F0ECE1] flex items-center justify-between">
              <div>
                <span className="text-[11px] text-[#8A857B] block">Recorded Weight</span>
                <span className="text-base font-mono font-bold text-[#141413]">
                  {formatMeasurementValue(measurements.weight_kg, "weight_kg", unit)}
                </span>
              </div>

              <Link
                href="/dashboard/body-profile/edit"
                className="text-xs text-[#5C574F] hover:text-[#141413] font-medium underline"
              >
                {measurements.weight_kg ? "Edit" : "+ Add"}
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* 5. Privacy, Security & Deletion Footer */}
      <div className="pt-8 border-t border-[#E8E4DC] flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#78716C]">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-[#967046]" />
          <span>
            Protected by PostgreSQL Row Level Security. Only your authenticated user ID can access these records.
          </span>
        </div>

        <button
          type="button"
          onClick={() => setIsDeleteModalOpen(true)}
          className="text-[#A04030] hover:text-[#883528] hover:underline flex items-center gap-1.5 font-medium cursor-pointer"
        >
          <Trash2 className="w-3.5 h-3.5" />
          <span>Delete Body Profile</span>
        </button>
      </div>

      {/* Guidance Modal */}
      <MeasurementGuidanceModal
        measurementKey={selectedGuidanceKey}
        unit={unit}
        isOpen={Boolean(selectedGuidanceKey)}
        onClose={() => setSelectedGuidanceKey(null)}
      />

      {/* Delete Confirmation Modal */}
      <DeleteProfileModal
        isOpen={isDeleteModalOpen}
        onClose={() => setIsDeleteModalOpen(false)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
