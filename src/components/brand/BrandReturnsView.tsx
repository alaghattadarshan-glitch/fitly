"use client";

import React from "react";
import { Shirt } from "lucide-react";
import {
  ReturnsAnalyticsBreakdown,
  SizeFitAnalyticsItem,
  ReturnReasonTaxonomy,
} from "@/types";

interface BrandReturnsViewProps {
  returnsData: ReturnsAnalyticsBreakdown;
  sizeData: SizeFitAnalyticsItem[];
  brandName: string;
}

const TAXONOMY_LABELS: Record<ReturnReasonTaxonomy, { label: string; desc: string }> = {
  too_small: { label: "Too Small (Overall)", desc: "Garment is undersized generally" },
  too_large: { label: "Too Large (Overall)", desc: "Garment is oversized generally" },
  too_tight: { label: "Too Tight (Torso/Bust)", desc: "Torso ease is restrictive" },
  too_loose: { label: "Too Loose (Torso/Bust)", desc: "Excessive fabric drape" },
  incorrect_length: { label: "Incorrect Length", desc: "Body or inseam length mismatch" },
  shoulder_mismatch: { label: "Shoulder Mismatch", desc: "Shoulder seam or armhole tight" },
  unexpected_garment_fit: { label: "Unexpected Silhouette", desc: "Did not drape as expected" },
  fabric_comfort: { label: "Fabric Comfort", desc: "Stiff, rigid, or scratchy feel" },
  non_fit_related: { label: "Non-Fit Related", desc: "Returned despite comfortable fit" },
  unknown_reason: { label: "Unknown Reason", desc: "Unspecified customer return" },
};

export function BrandReturnsView({
  returnsData,
  sizeData,
  brandName,
}: BrandReturnsViewProps) {
  const totalReturnEvents =
    returnsData.totalReturns + returnsData.fitRelatedExchanges;

  return (
    <div className="space-y-8">
      {/* KPI Cards Strip */}
      <div className="grid grid-cols-2 md:grid-cols-5 gap-3">
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
            Reported Returns
          </p>
          <p className="text-2xl font-bold font-serif text-[#141413]">
            {returnsData.totalReturns}
          </p>
          <p className="text-[10px] text-[#8C857B]">All confirmed returns</p>
        </div>

        <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
            Fit-Related Returns
          </p>
          <p className="text-2xl font-bold font-serif text-rose-800">
            {returnsData.fitRelatedReturns}
          </p>
          <p className="text-[10px] text-[#8C857B]">Direct sizing dissatisfaction</p>
        </div>

        <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
            Fit-Related Exchanges
          </p>
          <p className="text-2xl font-bold font-serif text-amber-800">
            {returnsData.fitRelatedExchanges}
          </p>
          <p className="text-[10px] text-[#8C857B]">Customer swapped for size</p>
        </div>

        <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
            Non-Fit Returns
          </p>
          <p className="text-2xl font-bold font-serif text-[#141413]">
            {returnsData.nonFitRelatedReturns}
          </p>
          <p className="text-[10px] text-[#8C857B]">Returned with &ldquo;Perfect&rdquo; drape</p>
        </div>

        <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-1">
          <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
            Unknown Reasons
          </p>
          <p className="text-2xl font-bold font-serif text-[#8C857B]">
            {returnsData.unknownReasonReturns}
          </p>
          <p className="text-[10px] text-[#8C857B]">Incomplete outcome survey</p>
        </div>
      </div>

      {/* Returns Reason Taxonomy Grid */}
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 md:p-8 space-y-6">
        <div className="space-y-1">
          <h2 className="text-lg font-bold font-serif text-[#141413]">
            Returns Reason Taxonomy Breakdown
          </h2>
          <p className="text-xs text-[#66615A]">
            Detailed categorical attribution separating anatomical fit failures from styling, fabric, or non-sizing reasons for {brandName}.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {(Object.entries(returnsData.reasonDistribution) as [ReturnReasonTaxonomy, number][]).map(
            ([reasonKey, count]) => {
              const info = TAXONOMY_LABELS[reasonKey] ?? {
                label: reasonKey,
                desc: "",
              };
              const pct = totalReturnEvents > 0 ? Math.round((count / totalReturnEvents) * 100) : 0;

              return (
                <div
                  key={reasonKey}
                  className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-4 space-y-2"
                >
                  <div className="flex items-center justify-between text-xs">
                    <div>
                      <span className="font-bold text-[#141413]">{info.label}</span>
                      <p className="text-[10px] text-[#8C857B]">{info.desc}</p>
                    </div>
                    <div className="text-right">
                      <span className="font-bold font-serif text-[#141413] text-sm">{count}</span>
                      <p className="text-[10px] text-[#8C857B]">{pct}% of cohort</p>
                    </div>
                  </div>

                  <div className="w-full bg-white rounded-full h-1.5 overflow-hidden border border-[#E8E3D9]">
                    <div
                      className="bg-[#967046] h-1.5 rounded-full"
                      style={{ width: `${Math.min(100, pct)}%` }}
                    />
                  </div>
                </div>
              );
            }
          )}
        </div>
      </div>

      {/* Size-Level Distribution Table */}
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 md:p-8 space-y-5">
        <div className="space-y-1">
          <h2 className="text-lg font-bold font-serif text-[#141413] flex items-center gap-2">
            <Shirt className="w-5 h-5 text-[#967046]" />
            Size-Level Complaint Curve
          </h2>
          <p className="text-xs text-[#66615A]">
            Reveals grading anomalies where a specific size triggers disproportionate tightness or looseness complaints.
          </p>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF8F5] border-b border-[#E8E3D9] text-[11px] font-semibold uppercase tracking-wider text-[#66615A]">
                <th className="py-2.5 px-4">Size</th>
                <th className="py-2.5 px-4 text-center">Feedback Submissions</th>
                <th className="py-2.5 px-4 text-center text-amber-800">Tight Complaints</th>
                <th className="py-2.5 px-4 text-center text-sky-800">Loose Complaints</th>
                <th className="py-2.5 px-4 text-center text-emerald-800">Perfect Drape</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EDE7] text-xs font-mono">
              {sizeData.map((s) => (
                <tr key={s.sizeLabel} className="hover:bg-[#FAF8F5]/60 transition-colors">
                  <td className="py-3 px-4 font-bold text-[#141413]">{s.sizeLabel}</td>
                  <td className="py-3 px-4 text-center">{s.feedbackCount}</td>
                  <td className="py-3 px-4 text-center text-amber-900 font-semibold">{s.tightCount}</td>
                  <td className="py-3 px-4 text-center text-sky-900 font-semibold">{s.looseCount}</td>
                  <td className="py-3 px-4 text-center text-emerald-900 font-semibold">{s.perfectCount}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
