"use client";

import React, { useState, useTransition } from "react";
import { submitBrandSizeChartAction } from "@/app/actions/aiBrandActions";
import { SizeChartSubmissionRow } from "@/lib/db/repositories/aiRepository";
import { SizeChartAnalysisResult } from "@/lib/ai/sizeChartAnalyzer";
import { StretchLevel } from "@/types";
import { FileSpreadsheet, Sparkles, AlertTriangle, CheckCircle2 } from "lucide-react";

interface BrandSizeChartManagerProps {
  initialSubmissions: SizeChartSubmissionRow[];
}

export function BrandSizeChartManager({ initialSubmissions }: BrandSizeChartManagerProps) {
  const [submissions, setSubmissions] = useState<SizeChartSubmissionRow[]>(initialSubmissions);
  const [brandName, setBrandName] = useState("");
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState("t-shirts");
  const [regionalSystem, setRegionalSystem] = useState("US/EU");
  const [fabricComposition, setFabricComposition] = useState("100% Cotton");
  const [stretchLevel, setStretchLevel] = useState<StretchLevel>("Low");
  const [rawChartText, setRawChartText] = useState("");
  const [lastAnalysis, setLastAnalysis] = useState<SizeChartAnalysisResult | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!brandName.trim() || !productName.trim() || !rawChartText.trim()) return;
    startTransition(async () => {
      const res = await submitBrandSizeChartAction({
        brandName,
        productName,
        category,
        regionalSystem,
        rawChartText,
        fabricComposition,
        stretchLevel,
      });
      setSubmissions((prev) => [res.submission, ...prev]);
      setLastAnalysis(res.analysis);
      setRawChartText("");
    });
  }

  return (
    <div className="space-y-8">
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 sm:p-8 shadow-xs space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FAF8F5] border border-[#E8E3D9] rounded-full text-xs font-mono text-[#967046]">
          <FileSpreadsheet className="w-3.5 h-3.5" />
          <span>AI Size Chart Ingestion</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
          Brand Size Chart Management
        </h1>
        <p className="text-sm text-[#66615A] max-w-2xl">
          Paste or upload your garment size tables. FITLY AI normalizes units, distinguishes flat vs. body charts, flags missing dimensions, and queues submissions for administrator verification.
        </p>
      </div>

      <form
        onSubmit={handleSubmit}
        className="bg-white border border-[#E8E3D9] rounded-2xl p-6 space-y-4 shadow-xs"
      >
        <h2 className="text-lg font-serif font-bold text-[#141413] flex items-center gap-2">
          <Sparkles className="w-4 h-4 text-[#967046]" />
          <span>Submit Size Chart for AI Extraction</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <input
            type="text"
            required
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="Brand Name *"
            className="px-3.5 py-2 rounded-xl border border-[#E8E3D9] text-sm"
          />
          <input
            type="text"
            required
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="Product Name *"
            className="px-3.5 py-2 rounded-xl border border-[#E8E3D9] text-sm"
          />
          <select
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#E8E3D9] text-sm bg-white"
          >
            <option value="t-shirts">T-shirts</option>
            <option value="shirts">Shirts</option>
            <option value="hoodies">Hoodies</option>
            <option value="jackets">Jackets</option>
            <option value="jeans">Jeans</option>
            <option value="trousers">Trousers</option>
          </select>
          <input
            type="text"
            value={regionalSystem}
            onChange={(e) => setRegionalSystem(e.target.value)}
            placeholder="Regional System (e.g. US/EU)"
            className="px-3.5 py-2 rounded-xl border border-[#E8E3D9] text-sm"
          />
          <input
            type="text"
            value={fabricComposition}
            onChange={(e) => setFabricComposition(e.target.value)}
            placeholder="Fabric Composition (e.g. 98% Cotton, 2% Elastane)"
            className="px-3.5 py-2 rounded-xl border border-[#E8E3D9] text-sm"
          />
          <select
            value={stretchLevel}
            onChange={(e) => setStretchLevel(e.target.value as StretchLevel)}
            className="px-3.5 py-2 rounded-xl border border-[#E8E3D9] text-sm bg-white"
          >
            <option value="None">Stretch: None</option>
            <option value="Low">Stretch: Low</option>
            <option value="Medium">Stretch: Medium</option>
            <option value="High">Stretch: High</option>
          </select>
        </div>

        <textarea
          required
          rows={6}
          value={rawChartText}
          onChange={(e) => setRawChartText(e.target.value)}
          placeholder="Paste CSV, Markdown table, or size chart text (e.g. Size | Chest | Length | Shoulder)..."
          className="w-full px-4 py-3 rounded-xl border border-[#E8E3D9] bg-[#FAF8F5] font-mono text-xs"
        />

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-md bg-[#141413] text-white text-xs font-semibold hover:bg-[#2C2B29] transition-colors cursor-pointer disabled:opacity-50"
          >
            {isPending ? "Extracting..." : "Extract & Submit for Review"}
          </button>
        </div>
      </form>

      {lastAnalysis && (
        <div className="p-5 rounded-2xl bg-[#FAF8F5] border border-[#E8E3D9] space-y-2">
          <div className="flex items-center gap-2 text-sm font-bold text-[#141413]">
            <CheckCircle2 className="w-4 h-4 text-emerald-700" />
            <span>
              Extracted {lastAnalysis.entries.length} sizes ({lastAnalysis.measurementType.replace(/_/g, " ")}, {lastAnalysis.detectedUnit}) — Queued for Admin Review
            </span>
          </div>
          {lastAnalysis.qualityWarnings.length > 0 && (
            <div className="text-xs text-amber-800 space-y-1">
              {lastAnalysis.qualityWarnings.map((w, i) => (
                <p key={i} className="flex items-center gap-1">
                  <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                  <span>{w}</span>
                </p>
              ))}
            </div>
          )}
        </div>
      )}

      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 space-y-4">
        <h2 className="text-lg font-serif font-bold text-[#141413]">
          Submitted Size Charts ({submissions.length})
        </h2>
        {submissions.length === 0 ? (
          <p className="text-xs text-[#78716C]">No size charts submitted in this session yet.</p>
        ) : (
          <div className="space-y-3">
            {submissions.map((sub) => (
              <div key={sub.id} className="p-4 rounded-xl border border-[#E8E3D9] flex flex-wrap items-center justify-between gap-3">
                <div>
                  <p className="text-sm font-bold text-[#141413]">
                    {sub.brand_name} — {sub.product_name}
                  </p>
                  <p className="text-xs text-[#66615A]">
                    {sub.category} • {sub.measurement_type.replace(/_/g, " ")} • {sub.extracted_entries.length} sizes
                  </p>
                </div>
                <span className="px-3 py-1 rounded-full text-[11px] font-semibold bg-amber-100 text-amber-900">
                  {sub.status.replace(/_/g, " ")}
                </span>
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
}
