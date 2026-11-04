"use client";

import React from "react";
import {
  Users,
  UserCheck,
  Search,
  Sparkles,
  ShoppingBag,
  PackageCheck,
  MessageSquareCheck,
  RotateCcw,
  CheckCircle2,
  AlertTriangle,
  ShieldCheck,
  Info,
} from "lucide-react";
import { PilotKPIs } from "@/lib/analytics/pilotMetrics";

interface BrandPilotMetricsViewProps {
  brandName: string;
  kpis: PilotKPIs;
}

export function BrandPilotMetricsView({ brandName, kpis }: BrandPilotMetricsViewProps) {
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
              {kpis.privacyNotice ||
                `Pilot customer cohort (N=${kpis.distinctShoppersCohortSize}) is below the required differential privacy threshold (N≥20). Outcome percentages are suppressed to prevent individual re-identification.`}
            </p>
          </div>
        </div>
      )}

      {/* Methodology & Data Integrity Disclaimer */}
      <div className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-4 flex items-start gap-3 text-xs text-[#66615A]">
        <Info className="w-4 h-4 text-[#967046] shrink-0 mt-0.5" />
        <div className="space-y-0.5">
          <p className="font-semibold text-[#141413]">Pilot Measurement Principles:</p>
          <p>
            1. Recommendations are recorded separately and never equated to purchases.  
            2. Fit accuracy is evaluated strictly against confirmed delivered garments.  
            3. No return reduction claims are published without verified empirical return data.  
            4. Individual shopper measurements are strictly quarantined and never visible to merchants.
          </p>
        </div>
      </div>

      {/* Section 1: Customer Adoption & Silhouette Funnel */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold font-serif text-[#141413] flex items-center gap-2 border-b border-[#E8E3D9] pb-2">
          <Users className="w-4 h-4 text-[#967046]" />
          1. Customer Adoption & Body Silhouette Funnel
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
          <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-1">
            <div className="flex items-center justify-between text-[#78716C]">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Registered Pilot Customers</span>
              <Users className="w-4 h-4 text-[#967046]" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#141413]">{kpis.registeredPilotCustomers.toLocaleString()}</p>
            <p className="text-[11px] text-[#78716C]">Shoppers with verified pilot accounts</p>
          </div>

          <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-1">
            <div className="flex items-center justify-between text-[#78716C]">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Completed Body Profiles</span>
              <UserCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#141413]">{kpis.completedBodyProfiles.toLocaleString()}</p>
            <p className="text-[11px] text-[#78716C]">Profiles with all core dimensions saved</p>
          </div>

          <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-1">
            <div className="flex items-center justify-between text-[#78716C]">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Product Sizing Searches</span>
              <Search className="w-4 h-4 text-[#967046]" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#141413]">{kpis.productSizingSearches.toLocaleString()}</p>
            <p className="text-[11px] text-[#78716C]">Find My Size URL queries on {brandName}</p>
          </div>
        </div>
      </div>

      {/* Section 2: Recommendation Engine Telemetry */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold font-serif text-[#141413] flex items-center gap-2 border-b border-[#E8E3D9] pb-2">
          <Sparkles className="w-4 h-4 text-[#967046]" />
          2. Recommendations Generated & Confidence Breakdown
        </h2>
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-4">
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
            <div>
              <p className="text-xs text-[#78716C] uppercase tracking-wider font-semibold">Total Recommendations</p>
              <p className="text-3xl font-bold font-serif text-[#141413]">{kpis.recommendationsGenerated.toLocaleString()}</p>
            </div>
            <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-[#FAF8F5] border border-[#E8E3D9] text-[#141413]">
              <ShieldCheck className="w-3.5 h-3.5 text-[#967046]" />
              <span>Independent from Purchase Confirmation</span>
            </span>
          </div>

          {/* Confidence Distribution Bar */}
          <div className="space-y-2 pt-2 border-t border-[#E8E3D9]">
            <p className="text-xs font-semibold text-[#141413]">Recommendations by Confidence Tier:</p>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="bg-emerald-50 border border-emerald-200 rounded-lg p-3">
                <span className="font-semibold text-emerald-900 block">High Confidence</span>
                <span className="text-lg font-bold text-emerald-700">{kpis.recommendationsByConfidence.high}</span>
                <span className="text-[10px] text-emerald-800 block">Complete garment measurements</span>
              </div>
              <div className="bg-blue-50 border border-blue-200 rounded-lg p-3">
                <span className="font-semibold text-blue-900 block">Moderate Confidence</span>
                <span className="text-lg font-bold text-blue-700">{kpis.recommendationsByConfidence.moderate}</span>
                <span className="text-[10px] text-blue-800 block">Core measurements present</span>
              </div>
              <div className="bg-amber-50 border border-amber-200 rounded-lg p-3">
                <span className="font-semibold text-amber-900 block">Low Confidence</span>
                <span className="text-lg font-bold text-amber-700">{kpis.recommendationsByConfidence.low}</span>
                <span className="text-[10px] text-amber-800 block">Estimated ease values</span>
              </div>
              <div className="bg-stone-50 border border-stone-200 rounded-lg p-3">
                <span className="font-semibold text-stone-900 block">No Recommendation</span>
                <span className="text-lg font-bold text-stone-700">{kpis.recommendationsByConfidence.no_recommendation}</span>
                <span className="text-[10px] text-stone-700 block">Unverified or missing data</span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Section 3: Verified Purchase & Delivery Outcomes */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold font-serif text-[#141413] flex items-center gap-2 border-b border-[#E8E3D9] pb-2">
          <ShoppingBag className="w-4 h-4 text-[#967046]" />
          3. Verified Purchase, Delivery & Return Outcomes
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-1">
            <div className="flex items-center justify-between text-[#78716C]">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Confirmed Purchases</span>
              <ShoppingBag className="w-4 h-4 text-[#967046]" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#141413]">{kpis.confirmedPurchases}</p>
            <p className="text-[11px] text-[#78716C]">Verified checkout events</p>
          </div>

          <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-1">
            <div className="flex items-center justify-between text-[#78716C]">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Delivered Garments</span>
              <PackageCheck className="w-4 h-4 text-emerald-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#141413]">{kpis.deliveredPurchases}</p>
            <p className="text-[11px] text-[#78716C]">Confirmed customer deliveries</p>
          </div>

          <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-1">
            <div className="flex items-center justify-between text-[#78716C]">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Fit Feedback Received</span>
              <MessageSquareCheck className="w-4 h-4 text-[#967046]" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#141413]">{kpis.fitFeedbackReceived}</p>
            <p className="text-[11px] text-[#78716C]">Wearer post-delivery evaluations</p>
          </div>

          <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-1">
            <div className="flex items-center justify-between text-[#78716C]">
              <span className="text-[11px] font-semibold uppercase tracking-wider">Confirmed Returns</span>
              <RotateCcw className="w-4 h-4 text-rose-600" />
            </div>
            <p className="text-2xl font-bold font-serif text-[#141413]">{kpis.confirmedReturns}</p>
            <p className="text-[11px] text-[#78716C]">Items returned by pilot shoppers</p>
          </div>
        </div>
      </div>

      {/* Section 4: Return Reasons Breakdown & Sizing Accuracy */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
        {/* Return Reasons Breakdown */}
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold font-serif text-[#141413] flex items-center gap-2">
            <RotateCcw className="w-4 h-4 text-rose-600" />
            Confirmed Return Reasons Taxonomy
          </h3>

          {Object.keys(kpis.returnReasonsBreakdown).length === 0 ? (
            <p className="text-xs text-[#78716C] italic py-4">No returns recorded in this pilot period.</p>
          ) : (
            <div className="space-y-2">
              {Object.entries(kpis.returnReasonsBreakdown).map(([reason, count]) => (
                <div key={reason} className="flex items-center justify-between text-xs py-1.5 border-b border-[#FAF8F5]">
                  <span className="font-mono text-[#141413]">{reason}</span>
                  <span className="font-semibold text-rose-700 bg-rose-50 px-2 py-0.5 rounded border border-rose-200">
                    {count} return(s)
                  </span>
                </div>
              ))}
            </div>
          )}
        </div>

        {/* Empirical Recommendation Accuracy */}
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-4">
          <h3 className="text-sm font-bold font-serif text-[#141413] flex items-center gap-2">
            <CheckCircle2 className="w-4 h-4 text-emerald-600" />
            Outcome-Based Sizing Accuracy
          </h3>

          {kpis.isPrivacySuppressed || !kpis.hasSufficientOutcomeData ? (
            <div className="p-4 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs text-[#78716C] space-y-1">
              <span className="font-semibold text-[#141413] block">Statistical Threshold Pending</span>
              <p>
                Accuracy calculations require verified outcomes from at least 20 delivered purchases.  
                Currently: <strong>{kpis.deliveredPurchases} / 20 delivered orders</strong>.
              </p>
            </div>
          ) : (
            <div className="space-y-4">
              <div className="flex items-baseline gap-2">
                <span className="text-4xl font-bold font-serif text-emerald-700">
                  {kpis.recommendationAccuracyPercent}%
                </span>
                <span className="text-xs text-[#78716C]">garments kept without sizing return</span>
              </div>
              <p className="text-xs text-[#66615A]">
                Calculated strictly from <strong>{kpis.deliveredPurchases} verified customer deliveries</strong>.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}

