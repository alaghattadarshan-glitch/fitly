"use client";

import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  RotateCcw,
  ArrowRight,
  Sparkles,
  Sliders,
} from "lucide-react";
import {
  BrandAnalyticsKPIs,
  ReturnsAnalyticsBreakdown,
  BrandInsightRecommendation,
} from "@/types";

interface BrandOverviewViewProps {
  brandName: string;
  kpis: BrandAnalyticsKPIs;
  returnsData: ReturnsAnalyticsBreakdown;
  insights: BrandInsightRecommendation[];
}

export function BrandOverviewView({
  brandName,
  kpis,
  returnsData,
  insights,
}: BrandOverviewViewProps) {
  return (
    <div className="space-y-8">
      {/* Privacy Notice Banner if Cohort is Small */}
      {kpis.isPrivacySuppressed && (
        <div className="bg-amber-50 border border-amber-200 rounded-xl p-4 flex items-start gap-3">
          <AlertTriangle className="w-5 h-5 text-amber-700 shrink-0 mt-0.5" />
          <div className="space-y-1">
            <h4 className="text-xs font-bold text-amber-900 uppercase tracking-wider">
              Privacy Suppression Active (Small Cohort Threshold)
            </h4>
            <p className="text-xs text-amber-800 leading-relaxed">
              {kpis.dataLimitationsNotice ??
                `This brand cohort currently has ${kpis.distinctShopperCohortSize} distinct shopper(s). FITLY requires a minimum of 20 distinct customers to disclose granular return rate percentages without risking customer re-identification.`}
            </p>
          </div>
        </div>
      )}

      {/* Primary KPI Grid */}
      <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
        {/* Metric 1 */}
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
            Recommendations
          </p>
          <p className="text-2xl font-bold font-serif text-[#141413]">
            {kpis.totalRecommendations.toLocaleString()}
          </p>
          <p className="text-[10px] text-[#8C857B]">Shopper sizing queries</p>
        </div>

        {/* Metric 2 */}
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
            Customer Feedback
          </p>
          <p className="text-2xl font-bold font-serif text-[#141413]">
            {kpis.totalFeedbackSubmissions}
          </p>
          <p className="text-[10px] text-[#8C857B]">
            {kpis.feedbackResponseRate !== null ? `${kpis.feedbackResponseRate}% response rate` : "Verified reviews"}
          </p>
        </div>

        {/* Metric 3 */}
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
            Confirmed Orders
          </p>
          <p className="text-2xl font-bold font-serif text-[#141413]">
            {kpis.confirmedPurchases}
          </p>
          <p className="text-[10px] text-emerald-700 font-medium">Verified deliveries</p>
        </div>

        {/* Metric 4 */}
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
            Fit Satisfaction
          </p>
          <p className="text-2xl font-bold font-serif text-emerald-800">
            {kpis.overallSatisfactionRate !== null ? `${kpis.overallSatisfactionRate}%` : "—"}
          </p>
          <p className="text-[10px] text-[#8C857B]">Positive drape ratings</p>
        </div>

        {/* Metric 5 */}
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
            Fit Return Rate
          </p>
          <p className="text-2xl font-bold font-serif text-amber-800">
            {kpis.fitRelatedReturnRate !== null ? `${kpis.fitRelatedReturnRate}%` : "—"}
          </p>
          <p className="text-[10px] text-[#8C857B]" title="Fit returns divided by confirmed purchases with known outcomes">
            Known outcome base
          </p>
        </div>

        {/* Metric 6 */}
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
            Active Shoppers
          </p>
          <p className="text-2xl font-bold font-serif text-[#967046]">
            {kpis.distinctShopperCohortSize}
          </p>
          <p className="text-[10px] text-[#8C857B]">Unique anonymized IDs</p>
        </div>
      </div>

      {/* Actionable Engineering Insights Section */}
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 md:p-8 space-y-6">
        <div className="flex items-start justify-between flex-wrap gap-4">
          <div className="space-y-1 max-w-xl">
            <div className="flex items-center gap-2">
              <Sparkles className="w-5 h-5 text-[#967046]" />
              <h2 className="text-lg font-bold font-serif text-[#141413]">
                Actionable Sizing & Pattern Guidance
              </h2>
            </div>
            <p className="text-xs text-[#66615A] leading-relaxed">
              Derived from verified customer outcomes, return pattern clustering, and garment dimensional tolerances.
              Changes must be independently verified by technical pattern makers.
            </p>
          </div>
          <Link
            href="/brand-portal/reports"
            className="text-xs font-semibold text-[#141413] hover:text-[#967046] flex items-center gap-1 transition-colors"
          >
            Export Full Intelligence Report <ArrowRight className="w-3.5 h-3.5" />
          </Link>
        </div>

        {insights.length === 0 ? (
          <div className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-6 text-center space-y-2">
            <p className="text-sm font-semibold text-[#141413]">No Pattern Anomalies Detected</p>
            <p className="text-xs text-[#66615A] max-w-md mx-auto">
              Garments are performing within balanced satisfaction tolerances. FITLY continuously monitors incoming wearer reviews.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {insights.map((insight) => (
              <div
                key={insight.id}
                className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-5 space-y-3 flex flex-col justify-between"
              >
                <div className="space-y-2">
                  <div className="flex items-center justify-between gap-2">
                    <span className="text-[10px] font-bold uppercase tracking-wider px-2 py-0.5 rounded-full bg-white border border-[#E8E3D9] text-[#66615A]">
                      {insight.category.replace("_", " ")}
                    </span>
                    <span
                      className={`text-[10px] font-semibold px-2 py-0.5 rounded-full border ${
                        insight.confidenceLevel === "high"
                          ? "bg-emerald-50 text-emerald-800 border-emerald-200"
                          : insight.confidenceLevel === "moderate"
                          ? "bg-amber-50 text-amber-800 border-amber-200"
                          : "bg-gray-100 text-gray-700 border-gray-200"
                      }`}
                    >
                      {insight.confidenceLevel} confidence ({insight.observationCount} obs)
                    </span>
                  </div>
                  <h3 className="text-sm font-bold text-[#141413] font-serif">{insight.title}</h3>
                  <p className="text-xs text-[#66615A] leading-relaxed">
                    <span className="font-semibold text-[#141413]">Evidence:</span> {insight.supportingMetric}
                  </p>
                  <p className="text-xs text-[#141413] bg-white p-3 rounded-lg border border-[#E8E3D9] leading-relaxed">
                    <span className="font-semibold text-[#967046]">Suggested Action:</span>{" "}
                    {insight.suggestedAction}
                  </p>
                </div>

                <p className="text-[10px] text-[#8C857B] italic border-t border-[#E8E3D9] pt-2">
                  Limitations: {insight.dataLimitations}
                </p>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Returns & Dimensional Discrepancy Preview */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
        {/* Dimensional Tightness vs Looseness */}
        <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold font-serif text-[#141413] flex items-center gap-2">
              <Sliders className="w-4 h-4 text-[#967046]" />
              Anatomical Dimension Discrepancies
            </h3>
            <Link
              href="/brand-portal/returns"
              className="text-[11px] font-semibold text-[#66615A] hover:text-[#141413]"
            >
              Details →
            </Link>
          </div>
          <p className="text-xs text-[#66615A]">
            Reported tightness vs. looseness across core body dimensions for {brandName}:
          </p>

          <div className="space-y-3 pt-2">
            {returnsData.dimensionDiscrepancies.map((d) => (
              <div key={d.dimension} className="space-y-1">
                <div className="flex justify-between text-xs">
                  <span className="font-semibold text-[#141413]">{d.dimension}</span>
                  <span className="text-[#8C857B] text-[11px]">
                    <span className="text-amber-800 font-semibold">{d.tightCount} tight</span> ·{" "}
                    <span className="text-sky-800 font-semibold">{d.looseCount} loose</span>
                  </span>
                </div>
                <div className="grid grid-cols-2 gap-1 h-2 bg-[#FAF8F5] rounded-full overflow-hidden border border-[#E8E3D9]">
                  <div
                    className="bg-amber-600 h-2 ml-auto rounded-l-full"
                    style={{ width: `${Math.min(100, d.tightCount * 20)}%` }}
                  />
                  <div
                    className="bg-sky-600 h-2 mr-auto rounded-r-full"
                    style={{ width: `${Math.min(100, d.looseCount * 20)}%` }}
                  />
                </div>
              </div>
            ))}
          </div>
        </div>

        {/* Return Reasons Breakdown */}
        <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h3 className="text-sm font-bold font-serif text-[#141413] flex items-center gap-2">
              <RotateCcw className="w-4 h-4 text-[#967046]" />
              Return Reason Taxonomy
            </h3>
            <Link
              href="/brand-portal/returns"
              className="text-[11px] font-semibold text-[#66615A] hover:text-[#141413]"
            >
              Full Analysis →
            </Link>
          </div>
          <p className="text-xs text-[#66615A]">
            Taxonomy classification of all confirmed customer returns and exchanges:
          </p>

          <div className="grid grid-cols-2 gap-2 pt-2">
            {Object.entries(returnsData.reasonDistribution).map(([reason, count]) => (
              <div
                key={reason}
                className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg p-2.5 flex items-center justify-between"
              >
                <span className="text-xs font-medium text-[#141413] capitalize">
                  {reason.replace(/_/g, " ")}
                </span>
                <span className="text-xs font-bold text-[#967046]">{count}</span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
