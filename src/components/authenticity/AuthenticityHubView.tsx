"use client";

import React, { useState, useTransition } from "react";
import {
  analyzeProductAuthenticityAction,
  submitPhysicalVerificationAction,
  analyzeUploadedImagesAction,
  extractOcrFromImageAction,
} from "@/app/actions/authenticityActions";
import { AuthenticityReport, PhysicalUploadVerification } from "@/lib/authenticity/types";
import { VisionAnalysisResult } from "@/lib/authenticity/visionAnalyzer";
import { StoredInvestigation } from "@/lib/db/repositories/authenticityRepository";
import {
  ShieldCheck,
  AlertTriangle,
  Search,
  ExternalLink,
  CheckCircle2,
  HelpCircle,
  Upload,
  Ruler,
  Clock,
} from "lucide-react";

interface AuthenticityHubViewProps {
  initialHistory: StoredInvestigation[];
  isAuthenticated: boolean;
}

const OUTCOME_STYLES: Record<AuthenticityReport["outcome"], string> = {
  STRONG_SUPPORTING_EVIDENCE: "bg-emerald-50 border-emerald-200 text-emerald-900",
  PARTIAL_SUPPORTING_EVIDENCE: "bg-amber-50 border-amber-200 text-amber-900",
  INSUFFICIENT_EVIDENCE: "bg-[#F3EFE9] border-[#E3DDCF] text-[#141413]",
  POTENTIAL_RISK_INDICATORS: "bg-orange-50 border-orange-200 text-orange-900",
  STRONG_COUNTERFEIT_INDICATORS: "bg-rose-50 border-rose-200 text-rose-900",
};

export function AuthenticityHubView({ initialHistory, isAuthenticated }: AuthenticityHubViewProps) {
  const [url, setUrl] = useState("");
  const [showManualFields, setShowManualFields] = useState(false);
  const [brandName, setBrandName] = useState("");
  const [productTitle, setProductTitle] = useState("");
  const [sellerName, setSellerName] = useState("");
  const [articleNumber, setArticleNumber] = useState("");
  const [colour, setColour] = useState("");

  const [report, setReport] = useState<AuthenticityReport | null>(
    initialHistory[0]?.report || null
  );
  const [history, setHistory] = useState<StoredInvestigation[]>(initialHistory);
  const [error, setError] = useState<string | null>(null);

  // Physical second-stage upload & Vision/OCR state
  const [uploadType, setUploadType] = useState<PhysicalUploadVerification["uploadType"]>("shoe_box");
  const [rawOcrText, setRawOcrText] = useState("");
  const [correctedOcrText, setCorrectedOcrText] = useState("");
  const [visionResult, setVisionResult] = useState<VisionAnalysisResult | null>(null);
  const [ocrStatusNote, setOcrStatusNote] = useState<string | null>(null);

  const [isPending, startTransition] = useTransition();

  function handleImageFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file || !report) return;
    const reader = new FileReader();
    reader.onload = () => {
      const dataUrl = typeof reader.result === "string" ? reader.result : "";
      if (!dataUrl) return;
      startTransition(async () => {
        const [vis, ocr] = await Promise.all([
          analyzeUploadedImagesAction({
            domain: report.listing.productDomain,
            purchasedImageDataUrl: dataUrl,
          }),
          extractOcrFromImageAction(dataUrl),
        ]);
        setVisionResult(vis);
        setOcrStatusNote(ocr.note);
        if (ocr.sanitizedText) {
          setRawOcrText(ocr.sanitizedText);
        }
      });
    };
    reader.readAsDataURL(file);
  }

  function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await analyzeProductAuthenticityAction({
        url,
        manual: {
          brandName: brandName || undefined,
          productTitle: productTitle || undefined,
          sellerName: sellerName || undefined,
          articleNumber: articleNumber || undefined,
          colour: colour || undefined,
        },
      });

      if (!res.success || !res.report) {
        setError(res.error || "Failed to analyze product link.");
        return;
      }

      setReport(res.report);
      setHistory((prev) => [
        { id: res.report!.investigationId, userId: null, report: res.report!, createdAt: res.report!.createdAt },
        ...prev,
      ]);
    });
  }

  function handlePhysicalSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!report) return;
    setError(null);
    startTransition(async () => {
      const res = await submitPhysicalVerificationAction({
        investigationId: report.investigationId,
        uploadType,
        rawOcrText,
        correctedOcrText: correctedOcrText || null,
      });
      if (!res.success || !res.report) {
        setError(res.error || "Failed to verify physical label details.");
        return;
      }
      setReport(res.report);
      setRawOcrText("");
      setCorrectedOcrText("");
    });
  }

  return (
    <div className="space-y-8">
      {/* Header & Input Card */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-[#967046]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>FITLY Authenticity Intelligence &middot; Before you buy. Verify what you buy.</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-serif font-bold text-[#141413]">
            Is This Product Really Authentic?
          </h1>
          <p className="text-sm text-[#5C574F] max-w-2xl">
            Compare marketplace listings with official brand information before you buy. Supports Amazon India, Flipkart, Myntra, AJIO, and official brand storefronts.
          </p>
        </div>

        <form onSubmit={handleAnalyze} className="space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste an Amazon, Flipkart, Myntra or AJIO product link..."
                className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] text-sm text-[#141413] placeholder-[#A8A29E] focus:outline-none focus:border-[#141413]"
              />
            </div>
            <button
              type="submit"
              disabled={isPending}
              className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292623] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
            >
              {isPending ? "Investigating..." : "Analyze Product"}
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 text-xs">
            <span className="text-[#78716C]">
              Supported: Amazon India &middot; Flipkart &middot; Myntra &middot; AJIO &middot; Official Brand Sites
            </span>
            <button
              type="button"
              onClick={() => setShowManualFields(!showManualFields)}
              className="text-[#967046] font-semibold hover:underline cursor-pointer"
            >
              {showManualFields ? "Hide Manual Details" : "+ Add Manual Listing / Seller Details"}
            </button>
          </div>

          {showManualFields && (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3 p-4 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9]">
              <input
                type="text"
                value={brandName}
                onChange={(e) => setBrandName(e.target.value)}
                placeholder="Brand (e.g. Adidas, Nike, Levi's)"
                className="min-h-[42px] px-3 py-2 rounded-md border border-[#E8E3D9] bg-white text-xs"
              />
              <input
                type="text"
                value={productTitle}
                onChange={(e) => setProductTitle(e.target.value)}
                placeholder="Product Title"
                className="min-h-[42px] px-3 py-2 rounded-md border border-[#E8E3D9] bg-white text-xs"
              />
              <input
                type="text"
                value={sellerName}
                onChange={(e) => setSellerName(e.target.value)}
                placeholder="Seller / Merchant Name"
                className="min-h-[42px] px-3 py-2 rounded-md border border-[#E8E3D9] bg-white text-xs"
              />
              <input
                type="text"
                value={articleNumber}
                onChange={(e) => setArticleNumber(e.target.value)}
                placeholder="Article / Model No. (e.g. HQ6339)"
                className="min-h-[42px] px-3 py-2 rounded-md border border-[#E8E3D9] bg-white text-xs font-mono"
              />
              <input
                type="text"
                value={colour}
                onChange={(e) => setColour(e.target.value)}
                placeholder="Colourway (optional)"
                className="min-h-[42px] px-3 py-2 rounded-md border border-[#E8E3D9] bg-white text-xs"
              />
            </div>
          )}

          {error && (
            <div className="p-3.5 rounded-lg bg-[#FAF0EE] border border-[#F5D8D4] text-[#A04030] text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </form>
      </div>

      {/* Investigation Report */}
      {report && (
        <div className="space-y-6">
          {/* Assessment Outcome Banner */}
          <div className={`p-6 rounded-xl border space-y-3 ${OUTCOME_STYLES[report.outcome]}`}>
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="space-y-1">
                <span className="text-[10px] font-mono uppercase tracking-[0.2em] block">
                  {report.outcome.replace(/_/g, " ")}
                </span>
                <h2 className="text-xl sm:text-2xl font-serif font-bold">{report.outcomeHeadline}</h2>
              </div>
              <div className="px-3.5 py-2 rounded-md bg-white/80 border border-current/20 text-right">
                <span className="text-[10px] font-mono uppercase block">Internal Evidence Score</span>
                <span className="text-xl font-mono font-bold">{report.internalEvidenceScore} / 100</span>
              </div>
            </div>
            <p className="text-xs opacity-90">{report.scoreMethodologyNote}</p>
          </div>

          {/* 7-Stage Progress Trace */}
          <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-4">
            <h3 className="text-sm font-bold uppercase tracking-wider text-[#141413]">
              Investigation Stages Executed
            </h3>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
              {report.stagesCompleted.map((s) => (
                <div key={s.stage} className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] flex items-start gap-2.5 text-xs">
                  {s.status === "completed" ? (
                    <CheckCircle2 className="w-4 h-4 text-emerald-700 shrink-0 mt-0.5" />
                  ) : (
                    <HelpCircle className="w-4 h-4 text-amber-700 shrink-0 mt-0.5" />
                  )}
                  <div>
                    <span className="font-semibold text-[#141413] block">{s.stage}</span>
                    <span className="text-[#66615A]">{s.detail}</span>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Product Overview & Official Brand Comparison */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-4">
              <h3 className="text-base font-serif font-bold text-[#141413]">Product Overview</h3>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Marketplace</dt>
                  <dd className="font-semibold text-[#141413]">{report.listing.marketplaceLabel}</dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Brand</dt>
                  <dd className="font-semibold text-[#141413]">{report.listing.brandName || "Not detected"}</dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Product</dt>
                  <dd className="font-semibold text-[#141413] text-right max-w-xs">{report.listing.productTitle || "Not retrieved"}</dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Article / Model No.</dt>
                  <dd className="font-mono text-[#141413]">{report.listing.articleNumber || "Not specified"}</dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-[#66615A]">Retrieval Status</dt>
                  <dd className="font-mono uppercase text-[11px] text-[#967046]">
                    {report.listing.retrievalStatus.replace(/_/g, " ")}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-4">
              <h3 className="text-base font-serif font-bold text-[#141413]">Official Brand Comparison</h3>
              {report.officialComparison.matchedProduct ? (
                <div className="space-y-3 text-xs">
                  <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] space-y-1">
                    <span className="font-semibold text-[#141413] block">
                      {report.officialComparison.matchedProduct.productName}
                    </span>
                    <span className="text-[#66615A] block">
                      Source: {report.officialComparison.matchedProduct.sourceName}
                    </span>
                    {report.officialComparison.matchedProduct.officialUrl && (
                      <a
                        href={report.officialComparison.matchedProduct.officialUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-[#967046] font-semibold hover:underline mt-1"
                      >
                        <span>View Official Product Page</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                  <ul className="space-y-1 text-[#5C574F]">
                    {report.officialComparison.identifierMatches.map((m, i) => (
                      <li key={i}>• {m}</li>
                    ))}
                  </ul>
                </div>
              ) : (
                <p className="text-xs text-[#66615A] leading-relaxed">
                  No exact official brand catalogue record matched the supplied identifiers. Absence of a catalogue match does not mean the item is counterfeit.
                </p>
              )}
              <p className="text-[11px] text-[#78716C] border-t border-[#F0ECE4] pt-3">
                {report.officialComparison.imageComparison.cautionNotice}
              </p>
            </div>
          </div>

          {/* Seller Verification & Separate Size Guidance */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-3">
              <h3 className="text-base font-serif font-bold text-[#141413]">Seller Verification</h3>
              <span className="inline-block px-2.5 py-1 rounded-sm bg-[#F3EFE9] border border-[#E3DDCF] text-[11px] font-mono text-[#141413]">
                {report.sellerVerification.classificationLabel}
              </span>
              <p className="text-xs text-[#5C574F] leading-relaxed">{report.sellerVerification.explanation}</p>
              <p className="text-xs text-[#78716C]">
                <strong>Warranty Advice:</strong> {report.recommendation.warrantyAdvice}
              </p>
            </div>

            <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-[#967046]" />
                <h3 className="text-base font-serif font-bold text-[#141413]">
                  Separate FITLY Size Suitability
                </h3>
              </div>
              {report.sizeGuidance.available ? (
                <div className="space-y-2 text-xs">
                  <div className="flex items-center gap-3">
                    <span className="px-3 py-1 rounded-sm bg-[#141413] text-white font-mono font-bold">
                      Size {report.sizeGuidance.recommendedSize}
                    </span>
                    {report.sizeGuidance.alternativeSize && (
                      <span className="text-[#5C574F]">Alt: {report.sizeGuidance.alternativeSize}</span>
                    )}
                  </div>
                  <p className="text-[#5C574F]">{report.sizeGuidance.note}</p>
                </div>
              ) : (
                <p className="text-xs text-[#66615A]">{report.sizeGuidance.note}</p>
              )}
            </div>
          </div>

          {/* Evidence Provenance Breakdown */}
          <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-4">
            <h3 className="text-base font-serif font-bold text-[#141413]">
              Evidence Provenance &amp; Verification Status
            </h3>
            <div className="space-y-2.5">
              {report.evidenceItems.map((ev) => (
                <div key={ev.id} className="p-3.5 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] space-y-1.5 text-xs">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-semibold text-[#141413]">{ev.dimension}</span>
                    <div className="flex flex-wrap gap-1.5 font-mono text-[10px] uppercase">
                      <span className="px-2 py-0.5 rounded-sm bg-white border border-[#E8E3D9]">
                        {ev.polarity.replace(/_/g, " ")}
                      </span>
                      <span className="px-2 py-0.5 rounded-sm bg-white border border-[#E8E3D9]">
                        {ev.isOfficialSource ? "Official Source" : ev.isSellerSupplied ? "Seller-Supplied" : "User / Independent"}
                      </span>
                    </div>
                  </div>
                  <p className="text-[#48443F]">{ev.summary}</p>
                  <p className="text-[11px] text-[#78716C]">
                    Source: {ev.sourceName} &middot; {ev.confidenceAndLimitations}
                  </p>
                </div>
              ))}
            </div>
          </div>

          {/* Warnings & Second-Stage Physical Verification */}
          {report.warningsAndMissing.length > 0 && (
            <div className="bg-amber-50 border border-amber-200 rounded-xl p-5 space-y-2 text-xs text-amber-950">
              <h3 className="font-bold uppercase tracking-wider text-[11px]">
                Warnings &amp; Missing Information
              </h3>
              <ul className="space-y-1">
                {report.warningsAndMissing.map((w, i) => (
                  <li key={i}>• {w}</li>
                ))}
              </ul>
            </div>
          )}

          {/* Optional Second-Stage Physical Verification */}
          <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Upload className="w-4 h-4 text-[#967046]" />
              <h3 className="text-base font-serif font-bold text-[#141413]">
                Second-Stage Physical Label / Box / Invoice Check (Optional)
              </h3>
            </div>
            <p className="text-xs text-[#66615A]">
              Upload a product/box/label photograph for Vision + OCR analysis, or paste label text directly. You can edit OCR text to fix misreads.
            </p>
            <div className="space-y-2">
              <label className="text-xs font-semibold text-[#141413] block">
                Upload Product / Label Photo (JPEG, PNG, WebP &le; 5MB)
              </label>
              <input
                type="file"
                accept="image/jpeg,image/png,image/webp"
                onChange={handleImageFileUpload}
                className="block w-full text-xs text-[#5C574F] file:mr-3 file:py-2 file:px-4 file:rounded-md file:border file:border-[#E8E3D9] file:text-xs file:font-semibold file:bg-[#FAF8F5] file:text-[#141413]"
              />
              {visionResult && (
                <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] text-xs space-y-1">
                  <span className="font-mono text-[10px] uppercase text-[#967046] block">
                    Vision Analysis Status: {visionResult.status} ({visionResult.provider})
                  </span>
                  <p className="text-[#141413]">{visionResult.visualSimilaritySummary}</p>
                  <p className="text-[11px] text-[#78716C]">{visionResult.cautionNotice}</p>
                </div>
              )}
              {ocrStatusNote && <p className="text-[11px] text-[#78716C]">{ocrStatusNote}</p>}
            </div>
            {!isAuthenticated ? (
              <p className="text-xs text-amber-800">Sign in to attach physical verification evidence privately to your account.</p>
            ) : (
              <form onSubmit={handlePhysicalSubmit} className="space-y-3">
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                  <select
                    value={uploadType}
                    onChange={(e) => setUploadType(e.target.value as PhysicalUploadVerification["uploadType"])}
                    className="min-h-[42px] px-3 py-2 rounded-lg border border-[#E8E3D9] text-xs bg-white"
                  >
                    <option value="shoe_box">Shoe Box Label</option>
                    <option value="article_label">Product Article-Number Label</option>
                    <option value="size_label">Size Label</option>
                    <option value="tag">Brand Hang Tag</option>
                    <option value="invoice">Purchase Invoice</option>
                    <option value="warranty_card">Warranty Card</option>
                  </select>
                  <input
                    type="text"
                    required
                    value={rawOcrText}
                    onChange={(e) => setRawOcrText(e.target.value)}
                    placeholder="Extracted label text (e.g. ART HQ6339)"
                    className="min-h-[42px] px-3 py-2 rounded-lg border border-[#E8E3D9] text-xs font-mono"
                  />
                </div>
                <input
                  type="text"
                  value={correctedOcrText}
                  onChange={(e) => setCorrectedOcrText(e.target.value)}
                  placeholder="Optional corrected OCR text if label was misread"
                  className="w-full min-h-[42px] px-3 py-2 rounded-lg border border-[#E8E3D9] text-xs font-mono"
                />
                <button
                  type="submit"
                  disabled={isPending}
                  className="min-h-[42px] px-5 py-2 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292623] cursor-pointer"
                >
                  Compare Physical Label
                </button>
              </form>
            )}
          </div>

          {/* Legal Disclaimer */}
          <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] text-[11px] text-[#78716C] leading-relaxed">
            {report.disclaimer}
          </div>
        </div>
      )}

      {/* History */}
      {history.length > 0 && (
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-3">
          <h3 className="text-sm font-bold uppercase tracking-wider text-[#141413] flex items-center gap-2">
            <Clock className="w-4 h-4 text-[#967046]" />
            <span>Recent Investigations ({history.length})</span>
          </h3>
          <div className="space-y-2">
            {history.slice(0, 5).map((item) => (
              <button
                key={item.id}
                type="button"
                onClick={() => setReport(item.report)}
                className="w-full text-left p-3 rounded-lg border border-[#E8E3D9] hover:border-[#141413] flex items-center justify-between gap-3 text-xs cursor-pointer"
              >
                <span className="font-semibold text-[#141413] truncate">
                  {item.report.listing.productTitle || item.report.listing.listingUrl}
                </span>
                <span className="font-mono text-[10px] uppercase text-[#967046] shrink-0">
                  {item.report.outcome.replace(/_/g, " ")}
                </span>
              </button>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}
