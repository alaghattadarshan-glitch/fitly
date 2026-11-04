"use client";

import React from "react";
import Link from "next/link";
import {
  ShieldCheck,
  Sliders,
  Scale,
  ArrowRight,
} from "lucide-react";
import { FitInsightsSummary } from "@/app/actions/fitFeedbackActions";
import { PersonalizationConfidence } from "@/types";

interface FitInsightsViewProps {
  insights: FitInsightsSummary;
}

export function FitInsightsView({ insights }: FitInsightsViewProps) {
  const {
    totalFeedbackCount,
    confirmedPurchases,
    returnedCount,
    exchangedCount,
    overallSatisfactionRate,
    commonTightDimensions,
    commonLooseDimensions,
    activeAdjustments,
  } = insights;

  return (
    <div className="space-y-8">
      {/* Overview Cards */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-1">
          <p className="text-[11px] font-semibold text-[#66615A] uppercase tracking-wider">Satisfaction Rate</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-serif text-[#141413]">
              {totalFeedbackCount > 0 ? `${overallSatisfactionRate}%` : "—"}
            </span>
            <span className="text-xs text-emerald-700 font-medium">positive fit</span>
          </div>
          <p className="text-[11px] text-[#66615A] pt-1">Across all rated garments</p>
        </div>

        <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-1">
          <p className="text-[11px] font-semibold text-[#66615A] uppercase tracking-wider">Total Submissions</p>
          <p className="text-3xl font-bold font-serif text-[#141413]">{totalFeedbackCount}</p>
          <p className="text-[11px] text-[#66615A] pt-1">{confirmedPurchases} verified purchases</p>
        </div>

        <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-1">
          <p className="text-[11px] font-semibold text-[#66615A] uppercase tracking-wider">Return / Exchange</p>
          <p className="text-3xl font-bold font-serif text-[#141413]">{returnedCount + exchangedCount}</p>
          <p className="text-[11px] text-[#66615A] pt-1">
            {returnedCount} returned · {exchangedCount} exchanged
          </p>
        </div>

        <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-1">
          <p className="text-[11px] font-semibold text-[#66615A] uppercase tracking-wider">Active Calibrations</p>
          <div className="flex items-baseline gap-2">
            <span className="text-3xl font-bold font-serif text-[#967046]">
              {activeAdjustments.length}
            </span>
            <span className="text-xs text-[#66615A]">dimensions</span>
          </div>
          <p className="text-[11px] text-[#66615A] pt-1">Refining your fit models</p>
        </div>
      </div>

      {/* Active Calibrations Section */}
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="space-y-1 max-w-xl">
            <div className="flex items-center gap-2">
              <Sliders className="w-5 h-5 text-[#967046]" />
              <h2 className="text-lg font-bold font-serif text-[#141413]">Active Sizing Calibrations</h2>
            </div>
            <p className="text-xs text-[#66615A] leading-relaxed">
              When you repeatedly report garments fitting tight or loose, FITLY gently adapts target ease tolerances.
              Your canonical body measurements are never altered.
            </p>
          </div>

          <Link
            href="/dashboard/fit-feedback"
            className="text-xs font-semibold text-[#141413] hover:text-[#967046] flex items-center gap-1 transition-colors"
          >
            View all feedback <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {activeAdjustments.length === 0 ? (
          <div className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#141413]">Baseline Mathematical Recommendations Active</p>
            <p className="text-xs text-[#66615A] max-w-lg mx-auto">
              You haven&apos;t accumulated enough consistent feedback to trigger ease calibrations yet. FITLY requires
              multiple consistent reports before applying adjustments to prevent one-off styling quirks from skewing your profile.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {activeAdjustments.map((adj) => (
              <CalibrationCard key={adj.id} adjustment={adj} />
            ))}
          </div>
        )}
      </div>

      {/* Tendencies & Dimension Trends */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Tightness Trends */}
        <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold font-serif text-[#141413] flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-amber-600 inline-block" />
            Tendency to Fit Snug / Tight
          </h3>
          <p className="text-xs text-[#66615A]">
            Dimensions where you have frequently reported clothing feeling tighter than expected:
          </p>

          {commonTightDimensions.length === 0 ? (
            <p className="text-xs text-[#B3ACA1] italic py-4">No tightness trends detected.</p>
          ) : (
            <div className="space-y-3 pt-2">
              {commonTightDimensions.map((item) => (
                <div key={item.dimension} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#141413]">{item.dimension}</span>
                    <span className="text-[#66615A]">{item.count} report{item.count > 1 ? "s" : ""}</span>
                  </div>
                  <div className="w-full bg-[#FAF8F5] rounded-full h-2 overflow-hidden border border-[#E8E3D9]">
                    <div
                      className="bg-amber-600 h-2 rounded-full"
                      style={{
                        width: `${Math.min(100, Math.round((item.count / Math.max(1, totalFeedbackCount)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Looseness Trends */}
        <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 space-y-4">
          <h3 className="text-sm font-bold font-serif text-[#141413] flex items-center gap-2">
            <span className="w-2 h-2 rounded-full bg-sky-600 inline-block" />
            Tendency to Fit Roomy / Loose
          </h3>
          <p className="text-xs text-[#66615A]">
            Dimensions where you have frequently reported clothing feeling looser than expected:
          </p>

          {commonLooseDimensions.length === 0 ? (
            <p className="text-xs text-[#B3ACA1] italic py-4">No looseness trends detected.</p>
          ) : (
            <div className="space-y-3 pt-2">
              {commonLooseDimensions.map((item) => (
                <div key={item.dimension} className="space-y-1">
                  <div className="flex justify-between text-xs">
                    <span className="font-semibold text-[#141413]">{item.dimension}</span>
                    <span className="text-[#66615A]">{item.count} report{item.count > 1 ? "s" : ""}</span>
                  </div>
                  <div className="w-full bg-[#FAF8F5] rounded-full h-2 overflow-hidden border border-[#E8E3D9]">
                    <div
                      className="bg-sky-600 h-2 rounded-full"
                      style={{
                        width: `${Math.min(100, Math.round((item.count / Math.max(1, totalFeedbackCount)) * 100))}%`,
                      }}
                    />
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Safety & Integrity Guarantee Box */}
      <div className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-2xl p-6 md:p-8 space-y-4">
        <div className="flex items-center gap-2">
          <Scale className="w-5 h-5 text-[#967046]" />
          <h3 className="text-sm font-bold font-serif text-[#141413]">The FITLY Personalization Guarantee</h3>
        </div>
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 text-xs text-[#66615A] leading-relaxed">
          <div className="space-y-1 bg-white p-4 rounded-xl border border-[#E8E3D9]">
            <p className="font-semibold text-[#141413] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Canonical Body Safety
            </p>
            <p>
              Your saved body measurements are never modified by feedback. The tape measure remains your single source of truth.
            </p>
          </div>
          <div className="space-y-1 bg-white p-4 rounded-xl border border-[#E8E3D9]">
            <p className="font-semibold text-[#141413] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Bounded Ease Adjustments
            </p>
            <p>
              Adjustments are clamped to a strict maximum (±3.0 cm for circumferences, ±1.5 cm for linear dimensions) to prevent runaway drifting.
            </p>
          </div>
          <div className="space-y-1 bg-white p-4 rounded-xl border border-[#E8E3D9]">
            <p className="font-semibold text-[#141413] flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-emerald-700" />
              Physics Invariants
            </p>
            <p>
              If a non-stretch garment is physically smaller than your body, personalization will never override physics or recommend an impossible fit.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}

function CalibrationCard({
  adjustment,
}: {
  adjustment: {
    dimension: string;
    adjustmentCm: number;
    supportingFeedbackCount: number;
    confidenceLevel: PersonalizationConfidence;
  };
}) {
  const isPositive = adjustment.adjustmentCm > 0;
  const confBadge = getConfidenceBadge(adjustment.confidenceLevel);

  return (
    <div className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-4 space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold text-[#141413] capitalize">{adjustment.dimension} Ease</span>
        <span className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${confBadge.className}`}>
          {confBadge.label} confidence
        </span>
      </div>

      <div className="flex items-baseline gap-2">
        <span className="text-2xl font-bold font-serif text-[#141413]">
          {isPositive ? `+${adjustment.adjustmentCm.toFixed(1)}` : adjustment.adjustmentCm.toFixed(1)} cm
        </span>
        <span className="text-xs text-[#66615A]">
          {isPositive ? "additional room required" : "reduced ease preference"}
        </span>
      </div>

      <p className="text-[11px] text-[#66615A]">
        Calibrated from {adjustment.supportingFeedbackCount} consistent feedback observation(s).
      </p>
    </div>
  );
}

function getConfidenceBadge(level: PersonalizationConfidence): { label: string; className: string } {
  switch (level) {
    case "high":
      return { label: "High", className: "bg-emerald-100 text-emerald-900 border-emerald-300" };
    case "moderate":
      return { label: "Moderate", className: "bg-amber-100 text-amber-900 border-amber-300" };
    case "low":
      return { label: "Low", className: "bg-blue-100 text-blue-900 border-blue-300" };
    case "insufficient":
    default:
      return { label: "Learning", className: "bg-gray-100 text-gray-800 border-gray-300" };
  }
}
