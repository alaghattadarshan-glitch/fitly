"use client";

import React, { useState, useTransition } from "react";
import { compareBrandsAction, analyzeCustomSizeChartAction } from "@/app/actions/aiBrandActions";
import { FitPreferenceKey } from "@/lib/sizing/recommendationTypes";
import { CrossBrandComparisonRow } from "@/lib/sizing/crossBrandAnalyzer";
import { SizeChartAnalysisResult } from "@/lib/ai/sizeChartAnalyzer";
import { SizeRecommendationResult } from "@/lib/sizing/recommendationTypes";
import { StretchLevel } from "@/types";
import { ArrowRightLeft, FileSpreadsheet, Sparkles, AlertTriangle, CheckCircle2 } from "lucide-react";

const SAMPLE_CHART = `Size | Chest | Length | Shoulder
S | 96 cm | 66 cm | 42 cm
M | 102 cm | 68 cm | 44 cm
L | 108 cm | 70 cm | 46 cm
XL | 114 cm | 72 cm | 48 cm`;

export function CrossBrandComparisonPanel() {
  const [mode, setMode] = useState<"cross-brand" | "custom-chart">("cross-brand");
  const [categorySlug, setCategorySlug] = useState("t-shirts");
  const [fitPreference, setFitPreference] = useState<FitPreferenceKey>("Regular");

  // Cross-brand state
  const [comparisons, setComparisons] = useState<CrossBrandComparisonRow[] | null>(null);
  const [narrative, setNarrative] = useState<string | null>(null);
  const [engineSource, setEngineSource] = useState<"python-fit-engine" | "deterministic-ts" | null>(null);
  const [usingSample, setUsingSample] = useState(false);

  // Custom chart state
  const [brandName, setBrandName] = useState("Example Brand");
  const [productName, setProductName] = useState("Essential Crew Tee");
  const [stretchLevel, setStretchLevel] = useState<StretchLevel>("Low");
  const [rawChartText, setRawChartText] = useState(SAMPLE_CHART);
  const [customResult, setCustomResult] = useState<{
    analysis: SizeChartAnalysisResult;
    recommendation: SizeRecommendationResult | null;
    explanationHeadline: string;
    explanationSummary: string;
  } | null>(null);

  const [isPending, startTransition] = useTransition();

  function runCrossBrand() {
    startTransition(async () => {
      const res = await compareBrandsAction({ categorySlug, fitPreference });
      setComparisons(res.comparisons);
      setNarrative(res.narrativeSummary);
      setEngineSource(res.engineSource);
      setUsingSample(res.usingSampleProfile);
    });
  }

  function runCustomChart(e: React.FormEvent) {
    e.preventDefault();
    startTransition(async () => {
      const res = await analyzeCustomSizeChartAction({
        brandName,
        productName,
        categorySlug,
        rawChartText,
        fitPreference,
        stretchLevel,
      });
      setCustomResult(res);
      setUsingSample(res.usingSampleProfile);
    });
  }

  return (
    <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#F0ECE1] pb-4">
        <div className="space-y-1">
          <h2 className="text-xl font-serif font-bold text-[#141413]">
            AI Brand Size Intelligence
          </h2>
          <p className="text-xs text-[#66615A]">
            Compare brands by actual garment dimensions or paste any unverified size chart for instant analysis.
          </p>
        </div>

        <div className="inline-flex w-full sm:w-auto bg-[#FAF8F5] p-1 rounded-xl border border-[#E8E3D9]">
          <button
            type="button"
            onClick={() => setMode("cross-brand")}
            className={`flex-1 sm:flex-none min-h-[44px] justify-center px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
              mode === "cross-brand" ? "bg-[#141413] text-white" : "text-[#5C574F]"
            }`}
          >
            <ArrowRightLeft className="w-3.5 h-3.5" />
            <span>Cross-Brand Matrix</span>
          </button>
          <button
            type="button"
            onClick={() => setMode("custom-chart")}
            className={`flex-1 sm:flex-none min-h-[44px] justify-center px-3 py-2 rounded-lg text-xs font-semibold flex items-center gap-1.5 cursor-pointer transition-all ${
              mode === "custom-chart" ? "bg-[#141413] text-white" : "text-[#5C574F]"
            }`}
          >
            <FileSpreadsheet className="w-3.5 h-3.5" />
            <span>Analyze Size Chart</span>
          </button>
        </div>
      </div>

      {/* Shared Controls */}
      <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-[#141413]">
            Category
          </label>
          <select
            value={categorySlug}
            onChange={(e) => setCategorySlug(e.target.value)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3D9] bg-[#FAF8F5] text-sm"
          >
            <option value="t-shirts">T-shirts</option>
            <option value="hoodies">Hoodies</option>
            <option value="jeans">Jeans</option>
            <option value="all">All Benchmark Categories</option>
          </select>
        </div>
        <div className="space-y-1">
          <label className="text-xs font-bold uppercase tracking-wider text-[#141413]">
            Desired Fit
          </label>
          <select
            value={fitPreference}
            onChange={(e) => setFitPreference(e.target.value as FitPreferenceKey)}
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3D9] bg-[#FAF8F5] text-sm"
          >
            <option value="Slim">Slim Fit</option>
            <option value="Regular">Regular Fit</option>
            <option value="Relaxed">Relaxed Fit</option>
            <option value="Oversized">Oversized Fit</option>
          </select>
        </div>
      </div>

      {mode === "cross-brand" ? (
        <div className="space-y-5">
          <button
            type="button"
            onClick={runCrossBrand}
            disabled={isPending}
            className="w-full sm:w-auto min-h-[44px] justify-center px-6 py-3 rounded-xl bg-[#141413] text-white text-xs font-semibold hover:bg-[#2C2B29] transition-colors inline-flex items-center gap-2 cursor-pointer disabled:opacity-50"
          >
            <Sparkles className="w-4 h-4 text-[#967046]" />
            <span>{isPending ? "Comparing Brands..." : "Compare Sizes Across Brands"}</span>
          </button>

          {comparisons && (
            <div className="space-y-4">
              {usingSample && (
                <p className="text-xs text-amber-800 bg-amber-50 border border-amber-200 rounded-xl px-3.5 py-2">
                  Showing results using a sample body profile (100cm chest / 84cm waist). Sign in and save your Body Profile for personalized calculations.
                </p>
              )}
              {narrative && (
                <div className="p-4 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9] text-xs sm:text-sm text-[#141413] space-y-1.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <strong className="text-[#967046] uppercase tracking-wider text-[10px]">
                      Cross-Brand Intelligence Summary
                    </strong>
                    {engineSource && (
                      <span className="px-2 py-0.5 rounded-sm bg-white border border-[#E8E3D9] text-[10px] font-mono text-[#5C574F]">
                        {engineSource === "python-fit-engine" ? "Python AI Engine" : "Deterministic Engine"}
                      </span>
                    )}
                  </div>
                  <p>{narrative}</p>
                </div>
              )}
              {/* Desktop Comparison Table */}
              <div className="hidden md:block overflow-x-auto border border-[#E8E3D9] rounded-xl">
                <table className="w-full text-left text-xs">
                  <thead className="bg-[#FAF8F5] border-b border-[#E8E3D9] text-[#5C574F] uppercase">
                    <tr>
                      <th className="px-4 py-3">Brand</th>
                      <th className="px-4 py-3">Product Spec</th>
                      <th className="px-4 py-3">Recommended</th>
                      <th className="px-4 py-3">Compatibility</th>
                      <th className="px-4 py-3">Data Quality</th>
                      <th className="px-4 py-3">Reason</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#F0ECE1]">
                    {comparisons.map((row) => (
                      <tr key={row.productId} className="hover:bg-[#FAF8F5]/60">
                        <td className="px-4 py-3 font-semibold text-[#141413]">{row.brandName}</td>
                        <td className="px-4 py-3 text-[#5C574F]">{row.productName}</td>
                        <td className="px-4 py-3">
                          <span className="px-2.5 py-1 rounded-sm bg-[#141413] text-white font-mono font-bold">
                            {row.recommendedSize || "N/A"}
                          </span>
                        </td>
                        <td className="px-4 py-3 font-mono text-[#141413]">
                          {row.compatibilityScore !== null ? `${row.compatibilityScore}/100` : "—"}
                        </td>
                        <td className="px-4 py-3">
                          <span className="px-2 py-0.5 rounded-sm bg-[#F3EFE9] text-[#5C574F] text-[10px] font-mono uppercase">
                            {row.dataQualityStatus.replace(/_/g, " ")}
                          </span>
                        </td>
                        <td className="px-4 py-3 text-[#5C574F] max-w-xs">{row.reason}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {/* Mobile Card Stack */}
              <div className="md:hidden space-y-3">
                {comparisons.map((row) => (
                  <div key={row.productId} className="p-4 rounded-xl border border-[#E8E3D9] bg-[#FAF8F5] space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div>
                        <span className="text-xs font-bold text-[#141413] block">{row.brandName}</span>
                        <span className="text-[11px] text-[#66615A]">{row.productName}</span>
                      </div>
                      <span className="px-2.5 py-1 rounded-sm bg-[#141413] text-white font-mono text-xs font-bold shrink-0">
                        {row.recommendedSize || "N/A"}
                      </span>
                    </div>
                    <div className="flex items-center justify-between text-[11px] font-mono text-[#5C574F] pt-1 border-t border-[#E8E3D9]">
                      <span>Score: {row.compatibilityScore !== null ? `${row.compatibilityScore}/100` : "—"}</span>
                      <span className="uppercase">{row.dataQualityStatus.replace(/_/g, " ")}</span>
                    </div>
                    <p className="text-xs text-[#5C574F] leading-relaxed">{row.reason}</p>
                  </div>
                ))}
              </div>
            </div>
          )}
        </div>
      ) : (
        <form onSubmit={runCustomChart} className="space-y-4">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="Brand Name"
              className="px-3.5 py-2 rounded-xl border border-[#E8E3D9] text-xs"
            />
            <input
              type="text"
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="Product Name"
              className="px-3.5 py-2 rounded-xl border border-[#E8E3D9] text-xs"
            />
            <select
              value={stretchLevel}
              onChange={(e) => setStretchLevel(e.target.value as StretchLevel)}
              className="px-3.5 py-2 rounded-xl border border-[#E8E3D9] text-xs bg-white"
            >
              <option value="None">Stretch: None</option>
              <option value="Low">Stretch: Low</option>
              <option value="Medium">Stretch: Medium</option>
              <option value="High">Stretch: High</option>
            </select>
          </div>
          <textarea
            rows={5}
            value={rawChartText}
            onChange={(e) => setRawChartText(e.target.value)}
            placeholder="Paste CSV, Markdown table, or plain-text size chart..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E8E3D9] bg-[#FAF8F5] font-mono text-xs"
          />
          <button
            type="submit"
            disabled={isPending}
            className="w-full sm:w-auto min-h-[44px] px-6 py-3 rounded-xl bg-[#141413] text-white text-xs font-semibold hover:bg-[#2C2B29] transition-colors cursor-pointer disabled:opacity-50"
          >
            {isPending ? "Analyzing Chart..." : "Extract & Compute My Size"}
          </button>

          {customResult && (
            <div className="p-5 rounded-xl border border-[#E8E3D9] bg-[#FAF8F5] space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <CheckCircle2 className="w-4 h-4 text-[#967046]" />
                  <span className="text-sm font-serif font-bold text-[#141413]">
                    {customResult.explanationHeadline}
                  </span>
                </div>
                <span className="px-2.5 py-0.5 rounded-full bg-amber-100 text-amber-900 text-[10px] font-semibold">
                  User-Supplied (Unverified) • {customResult.analysis.measurementType.replace(/_/g, " ")}
                </span>
              </div>
              <p className="text-xs text-[#5C574F]">{customResult.explanationSummary}</p>
              {customResult.analysis.qualityWarnings.length > 0 && (
                <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  <div className="font-semibold flex items-center gap-1">
                    <AlertTriangle className="w-3.5 h-3.5" />
                    <span>Data Quality Warnings</span>
                  </div>
                  {customResult.analysis.qualityWarnings.map((w, idx) => (
                    <p key={idx}>• {w}</p>
                  ))}
                </div>
              )}
            </div>
          )}
        </form>
      )}
    </div>
  );
}
