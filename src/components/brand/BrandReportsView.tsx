"use client";

import React, { useState, useTransition } from "react";
import {
  Download,
  ShieldCheck,
  AlertCircle,
} from "lucide-react";
import { BrandReportType } from "@/types";
import { generateBrandReportCsvAction } from "@/app/actions/brandAnalyticsActions";

interface BrandReportsViewProps {
  brandId: string;
  brandName: string;
}

const REPORT_CARDS: Array<{
  type: BrandReportType;
  title: string;
  description: string;
  cadence: string;
}> = [
  {
    type: "monthly_summary",
    title: "Executive Sizing & Returns Summary",
    description:
      "Comprehensive C-level KPI summary of total recommendations, feedback volume, verified purchases, satisfaction rate, and observed returns.",
    cadence: "Monthly / Quarterly",
  },
  {
    type: "products",
    title: "Product Fit Intelligence Report",
    description:
      "Product-by-product breakdown with style codes, satisfaction rates, return rates, and primary tightness/looseness complaint signals.",
    cadence: "Weekly / Continuous",
  },
  {
    type: "categories",
    title: "Category Sizing & Returns Report",
    description:
      "Cross-department comparison across tops, bottoms, outerwear, knitwear, and tailoring silhouette families.",
    cadence: "Seasonal",
  },
  {
    type: "returns",
    title: "Root Cause Returns Taxonomy Report",
    description:
      "Categorical attribution of return events across the 10-point returns taxonomy, separating fit failures from fabric or non-sizing returns.",
    cadence: "Continuous",
  },
  {
    type: "sizes",
    title: "Size-Level Complaint Distribution",
    description:
      "Granular feedback curves across standard size grades (XS–3XL) to identify grading step anomalies.",
    cadence: "Production Review",
  },
];

export function BrandReportsView({
  brandId,
  brandName,
}: BrandReportsViewProps) {
  const [downloadingType, setDownloadingType] = useState<BrandReportType | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleDownload = (reportType: BrandReportType) => {
    setErrorMsg(null);
    setDownloadingType(reportType);

    startTransition(async () => {
      const res = await generateBrandReportCsvAction(brandId, reportType);
      if (res.success && res.csvContent && res.fileName) {
        // Trigger browser download via Blob
        const blob = new Blob([res.csvContent], { type: "text/csv;charset=utf-8;" });
        const url = URL.createObjectURL(blob);
        const link = document.createElement("a");
        link.href = url;
        link.setAttribute("download", res.fileName);
        document.body.appendChild(link);
        link.click();
        document.body.removeChild(link);
        URL.revokeObjectURL(url);
      } else {
        setErrorMsg(res.error ?? "Failed to export report CSV.");
      }
      setDownloadingType(null);
    });
  };

  return (
    <div className="space-y-8">
      {/* Privacy Guarantee Certificate Banner */}
      <div className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-2xl p-6 space-y-3">
        <div className="flex items-center gap-2">
          <ShieldCheck className="w-5 h-5 text-emerald-700" />
          <h2 className="text-sm font-bold font-serif text-[#141413]">
            Export Privacy & Differential Anonymity Protocol
          </h2>
        </div>
        <p className="text-xs text-[#66615A] leading-relaxed max-w-3xl">
          All exported reports for {brandName} contain strictly aggregated business intelligence. In accordance with FITLY&apos;s
          Zero-PII charter and global privacy regulations (GDPR / CCPA), exported files never contain customer names,
          email addresses, individual body measurements, or identifiable user sessions. Granular dimension cells are
          suppressed for cohorts with fewer than 20 distinct customers.
        </p>
      </div>

      {errorMsg && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-xs text-rose-800">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* Reports Grid */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {REPORT_CARDS.map((card) => {
          const isLoading = downloadingType === card.type && isPending;

          return (
            <div
              key={card.type}
              className="bg-white border border-[#E8E3D9] rounded-xl p-6 flex flex-col justify-between space-y-4 hover:border-[#D1C9BE] transition-colors shadow-xs"
            >
              <div className="space-y-2">
                <div className="flex items-center justify-between text-xs">
                  <span className="text-[10px] font-semibold text-[#8C857B] uppercase tracking-wider">
                    {card.cadence}
                  </span>
                  <span className="text-[10px] bg-[#FAF8F5] border border-[#E8E3D9] px-2 py-0.5 rounded text-[#66615A] font-mono">
                    .CSV Format
                  </span>
                </div>
                <h3 className="text-base font-bold font-serif text-[#141413]">
                  {card.title}
                </h3>
                <p className="text-xs text-[#66615A] leading-relaxed">
                  {card.description}
                </p>
              </div>

              <div className="pt-2 border-t border-[#F0EDE7]">
                <button
                  type="button"
                  onClick={() => handleDownload(card.type)}
                  disabled={isLoading}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-3.5 h-3.5" />
                  <span>{isLoading ? "Generating CSV..." : "Download CSV Report"}</span>
                </button>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
