"use client";

/**
 * SizeRecommendationPanel
 *
 * Displays the engine's recommendation result for a single product.
 * All data is real — computed from verified garment measurements vs
 * the user's body profile. No fabricated content.
 */

import React from "react";
import {
  AlertTriangle,
  Info,
  XCircle,
  ChevronDown,
  ChevronUp,
  ShieldCheck,
  TrendingUp,
  TrendingDown,
  Minus,
  Zap,
} from "lucide-react";
import { SizeRecommendationResult, DimensionCompatibility, ConfidenceLevel } from "@/lib/sizing/recommendationTypes";

interface SizeRecommendationPanelProps {
  result: SizeRecommendationResult;
  productName: string;
  brandName: string;
  fitType: string | null;
  productImageUrl: string | null;
}

export function SizeRecommendationPanel({
  result,
  productName,
  brandName,
  fitType,
  productImageUrl,
}: SizeRecommendationPanelProps) {
  const [showBreakdown, setShowBreakdown] = React.useState(false);
  const [showAlt, setShowAlt] = React.useState(false);

  return (
    <div className="space-y-4">
      {/* Product Header */}
      <div className="flex items-start gap-4 p-4 bg-white border border-[#E8E3D9] rounded-xl">
        {productImageUrl ? (
          <img
            src={productImageUrl}
            alt={productName}
            className="w-16 h-16 object-cover rounded-lg border border-[#E8E3D9] shrink-0"
          />
        ) : (
          <div className="w-16 h-16 rounded-lg border border-[#E8E3D9] bg-[#F5F2EC] flex items-center justify-center text-[#B3ACA1] text-xs shrink-0">
            No image
          </div>
        )}
        <div className="flex-1 min-w-0">
          <p className="text-xs font-semibold text-[#967046] uppercase tracking-wider">{brandName}</p>
          <h3 className="text-sm font-bold text-[#141413] leading-snug mt-0.5 line-clamp-2">{productName}</h3>
          {fitType && (
            <span className="inline-block mt-1 px-2 py-0.5 bg-[#EFECE5] text-[#66615A] text-xs font-medium rounded-full">
              {fitType} Fit
            </span>
          )}
        </div>
      </div>

      {/* Main Recommendation Result */}
      {!result.isRecommendationPossible ? (
        <NoRecommendationCard
          reason={result.confidenceExplanation}
          missing={result.missingBodyMeasurements}
          notes={result.dataQualityNotes}
        />
      ) : result.primaryRecommendation ? (
        <>
          {/* Primary Size Card */}
          <PrimaryRecommendationCard
            recommendation={result.primaryRecommendation}
            fitPreference={result.fitPreference}
          />

          {/* Confidence Badge */}
          <ConfidenceCard
            level={result.confidenceLevel}
            explanation={result.confidenceExplanation}
            notes={result.dataQualityNotes}
          />

          {/* Measurement Breakdown */}
          <div className="border border-[#E8E3D9] rounded-xl overflow-hidden">
            <button
              type="button"
              onClick={() => setShowBreakdown(!showBreakdown)}
              className="w-full flex items-center justify-between px-4 py-3 bg-[#F5F2EC] hover:bg-[#EFECE5] transition-colors cursor-pointer"
            >
              <span className="text-xs font-bold text-[#141413] uppercase tracking-wider">
                Measurement Breakdown
              </span>
              {showBreakdown ? <ChevronUp className="w-4 h-4 text-[#66615A]" /> : <ChevronDown className="w-4 h-4 text-[#66615A]" />}
            </button>
            {showBreakdown && (
              <div className="divide-y divide-[#F0EDE7]">
                {result.primaryRecommendation.dimensions.map((dim) => (
                  <DimensionRow key={dim.dimensionKey} dim={dim} />
                ))}
              </div>
            )}
          </div>

          {/* Alternative Size */}
          {result.alternativeRecommendation && (
            <div className="border border-[#E8E3D9] rounded-xl overflow-hidden">
              <button
                type="button"
                onClick={() => setShowAlt(!showAlt)}
                className="w-full flex items-center justify-between px-4 py-3 bg-[#F5F2EC] hover:bg-[#EFECE5] transition-colors cursor-pointer"
              >
                <span className="text-xs font-bold text-[#141413] uppercase tracking-wider">
                  Alternative: Size {result.alternativeRecommendation.sizeLabel}
                </span>
                {showAlt ? <ChevronUp className="w-4 h-4 text-[#66615A]" /> : <ChevronDown className="w-4 h-4 text-[#66615A]" />}
              </button>
              {showAlt && (
                <div className="p-4 space-y-3">
                  <p className="text-xs text-[#66615A] leading-relaxed">
                    {result.alternativeRecommendation.tradeOffExplanation}
                  </p>
                  <div className="divide-y divide-[#F0EDE7] border border-[#E8E3D9] rounded-lg overflow-hidden">
                    {result.alternativeRecommendation.dimensions.map((dim) => (
                      <DimensionRow key={dim.dimensionKey} dim={dim} />
                    ))}
                  </div>
                </div>
              )}
            </div>
          )}

          {/* Disclaimer */}
          <p className="text-[10px] text-[#B3ACA1] leading-relaxed px-1">
            Compatibility scores are indicators based on mathematical comparison of your body measurements
            and documented garment measurements. They do not guarantee a perfect fit. Results may differ
            based on personal preference, body shape, and garment construction not captured in the available data.
            Algorithm version: {result.algorithmVersion}.
          </p>
        </>
      ) : null}
    </div>
  );
}

// ====================================================================
// Sub-components
// ====================================================================

function PrimaryRecommendationCard({
  recommendation,
  fitPreference,
}: {
  recommendation: NonNullable<SizeRecommendationResult["primaryRecommendation"]>;
  fitPreference: string;
}) {
  const score = recommendation.compatibilityScore;
  const scoreColour =
    score >= 80 ? "text-emerald-700" :
    score >= 60 ? "text-amber-700" :
    "text-rose-700";
  const scoreRingColour =
    score >= 80 ? "bg-emerald-50 border-emerald-200" :
    score >= 60 ? "bg-amber-50 border-amber-200" :
    "bg-rose-50 border-rose-200";

  return (
    <div className="bg-[#141413] text-[#FAF8F5] rounded-xl p-5 space-y-3">
      <div className="flex items-start justify-between gap-3">
        <div>
          <p className="text-xs font-semibold text-[#B3ACA1] uppercase tracking-wider">Your FITLY Size</p>
          <p className="text-5xl font-bold font-serif mt-1">{recommendation.sizeLabel}</p>
          <p className="text-sm text-[#B3ACA1] mt-1">{recommendation.predictedFit}</p>
        </div>
        <div className={`shrink-0 w-14 h-14 rounded-full border-2 flex flex-col items-center justify-center ${scoreRingColour}`}>
          <span className={`text-lg font-bold ${scoreColour}`}>{score.toFixed(0)}</span>
          <span className="text-[9px] text-[#66615A] font-medium">/ 100</span>
        </div>
      </div>

      <p className="text-xs text-[#CFCBC4] leading-relaxed">{recommendation.explanation}</p>

      <div className="pt-1 text-[10px] text-[#78716C]">
        Preference: {fitPreference} fit
      </div>
    </div>
  );
}

function ConfidenceCard({
  level,
  explanation,
  notes,
}: {
  level: ConfidenceLevel;
  explanation: string;
  notes: string[];
}) {
  const config = {
    high: { icon: ShieldCheck, colour: "text-emerald-700", bg: "bg-emerald-50 border-emerald-200", label: "High Confidence" },
    moderate: { icon: Info, colour: "text-amber-700", bg: "bg-amber-50 border-amber-200", label: "Moderate Confidence" },
    low: { icon: AlertTriangle, colour: "text-rose-700", bg: "bg-rose-50 border-rose-200", label: "Low Confidence" },
    no_recommendation: { icon: XCircle, colour: "text-[#66615A]", bg: "bg-[#F5F2EC] border-[#E8E3D9]", label: "No Recommendation" },
  }[level];

  const Icon = config.icon;

  return (
    <div className={`border rounded-xl p-4 space-y-2 ${config.bg}`}>
      <div className="flex items-center gap-2">
        <Icon className={`w-4 h-4 shrink-0 ${config.colour}`} />
        <span className={`text-xs font-bold ${config.colour}`}>{config.label}</span>
      </div>
      <p className="text-xs text-[#66615A] leading-relaxed">{explanation}</p>
      {notes.length > 0 && (
        <ul className="text-[11px] text-[#78716C] space-y-1 pl-3 list-disc">
          {notes.map((n, i) => <li key={i}>{n}</li>)}
        </ul>
      )}
    </div>
  );
}

function DimensionRow({ dim }: { dim: DimensionCompatibility }) {
  const assessmentConfig = {
    excellent:                 { colour: "text-emerald-700", bg: "bg-emerald-50", label: "Excellent" },
    good:                      { colour: "text-emerald-600", bg: "bg-emerald-50", label: "Good" },
    borderline_tight:          { colour: "text-amber-700",   bg: "bg-amber-50",   label: "Slightly Tight" },
    borderline_loose:          { colour: "text-amber-600",   bg: "bg-amber-50",   label: "Slightly Loose" },
    too_tight:                 { colour: "text-rose-700",    bg: "bg-rose-50",    label: "Too Tight" },
    too_loose:                 { colour: "text-rose-600",    bg: "bg-rose-50",    label: "Too Loose" },
    dimension_missing_garment: { colour: "text-[#78716C]",  bg: "bg-[#F5F2EC]", label: "Not Documented" },
    dimension_missing_body:    { colour: "text-[#78716C]",  bg: "bg-[#F5F2EC]", label: "Not Entered" },
    incompatible_type:         { colour: "text-[#78716C]",  bg: "bg-[#F5F2EC]", label: "Incompatible" },
  }[dim.assessment] ?? { colour: "text-[#66615A]", bg: "bg-[#F5F2EC]", label: dim.assessment };

  const EaseIcon =
    dim.easeCm === null ? null :
    dim.easeCm > 0 ? TrendingUp :
    dim.easeCm < 0 ? TrendingDown : Minus;

  return (
    <div className="px-4 py-3 flex items-start justify-between gap-3 bg-white">
      <div className="flex-1 min-w-0">
        <p className="text-xs font-semibold text-[#141413]">{dim.dimensionLabel}</p>
        {dim.bodyValueCm !== null && dim.garmentValueCm !== null ? (
          <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-0.5 text-[11px] text-[#66615A]">
            <span>Body: <strong>{dim.bodyValueCm.toFixed(1)} cm</strong></span>
            <span>Garment: <strong>{dim.garmentValueCm.toFixed(1)} cm</strong></span>
            {dim.easeCm !== null && EaseIcon && (
              <span className="flex items-center gap-0.5">
                <EaseIcon className="w-3 h-3" />
                {dim.easeCm >= 0 ? "+" : ""}{dim.easeCm.toFixed(1)} cm ease
              </span>
            )}
          </div>
        ) : (
          <p className="mt-1 text-[11px] text-[#78716C]">{dim.assessmentNote}</p>
        )}
        {dim.bodyValueCm !== null && dim.garmentValueCm !== null && (
          <p className="mt-0.5 text-[11px] text-[#78716C] leading-snug">{dim.assessmentNote}</p>
        )}
      </div>
      <div className="shrink-0 flex flex-col items-end gap-1">
        <span className={`px-2 py-0.5 rounded-full text-[10px] font-semibold ${assessmentConfig.colour} ${assessmentConfig.bg}`}>
          {assessmentConfig.label}
        </span>
        {dim.dimensionScore !== null && (
          <span className="text-[10px] text-[#B3ACA1]">{dim.dimensionScore.toFixed(0)}/100</span>
        )}
      </div>
    </div>
  );
}

function NoRecommendationCard({
  reason,
  missing,
  notes,
}: {
  reason: string;
  missing: string[];
  notes: string[];
}) {
  const missingRequired = missing.filter(m => !m.includes("(optional"));
  const missingOptional = missing.filter(m => m.includes("(optional"));

  return (
    <div className="border border-[#E8E3D9] rounded-xl p-5 bg-[#FAF8F5] space-y-3">
      <div className="flex items-center gap-2 text-[#78716C]">
        <XCircle className="w-5 h-5 shrink-0" />
        <p className="text-sm font-semibold text-[#141413]">No Recommendation Available</p>
      </div>
      <p className="text-xs text-[#66615A] leading-relaxed">{reason}</p>

      {missingRequired.length > 0 && (
        <div className="bg-rose-50 border border-rose-200 rounded-lg p-3 space-y-1">
          <p className="text-xs font-semibold text-rose-700">Required Measurements Missing</p>
          <ul className="text-xs text-rose-700 space-y-0.5 pl-4 list-disc">
            {missingRequired.map((m, i) => <li key={i}>{m}</li>)}
          </ul>
        </div>
      )}

      {missingOptional.length > 0 && (
        <div className="bg-amber-50 border border-amber-200 rounded-lg p-3 space-y-1">
          <p className="text-xs font-semibold text-amber-700">Optional Measurements (Improve Accuracy)</p>
          <ul className="text-xs text-amber-700 space-y-0.5 pl-4 list-disc">
            {missingOptional.map((m, i) => (
              <li key={i}>{m.replace(" (optional — improves accuracy)", "")}</li>
            ))}
          </ul>
        </div>
      )}

      {notes.length > 0 && (
        <div className="bg-[#F5F2EC] border border-[#E8E3D9] rounded-lg p-3 space-y-1">
          <p className="text-xs font-semibold text-[#66615A]">Data Quality Notes</p>
          <ul className="text-xs text-[#78716C] space-y-0.5 pl-4 list-disc">
            {notes.map((n, i) => <li key={i}>{n}</li>)}
          </ul>
        </div>
      )}

      <div className="pt-1">
        <a
          href="/dashboard/body-profile/edit"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] hover:text-[#967046] transition-colors"
        >
          <Zap className="w-3.5 h-3.5" />
          Complete your body profile →
        </a>
      </div>
    </div>
  );
}

