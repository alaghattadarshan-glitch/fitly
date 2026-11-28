"use client";

import React, { useState, useTransition } from "react";
import { analyzeProductAuthenticityAction } from "@/app/actions/authenticityActions";
import { AuthenticityReport } from "@/lib/authenticity/types";
import { StoredInvestigation } from "@/lib/db/repositories/authenticityRepository";
import {
  ShieldCheck,
  AlertTriangle,
  Search,
  ExternalLink,
  CheckCircle2,
  HelpCircle,
  Ruler,
  Clock,
  Tag,
  RefreshCw,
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

export function AuthenticityHubView({ initialHistory }: AuthenticityHubViewProps) {
  const [url, setUrl] = useState("");
  const [report, setReport] = useState<AuthenticityReport | null>(
    initialHistory[0]?.report || null
  );
  const [history, setHistory] = useState<StoredInvestigation[]>(initialHistory);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function runAnalysis(targetUrl: string) {
    setError(null);
    startTransition(async () => {
      const res = await analyzeProductAuthenticityAction({ url: targetUrl });
      if (!res.success || !res.report) {
        setError(res.error || "Unable to analyze product URL.");
        return;
      }
      setReport(res.report);
      setHistory((prev) => [
        { id: res.report!.investigationId, userId: null, report: res.report!, createdAt: res.report!.createdAt },
        ...prev,
      ]);
    });
  }

  function handleAnalyze(e: React.FormEvent) {
    e.preventDefault();
    runAnalysis(url);
  }

  return (
    <div className="space-y-8">
      {/* Header & URL-Only Input Card */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 sm:p-8 shadow-xs space-y-6">
        <div className="space-y-2">
          <span className="inline-flex items-center gap-2 text-[10px] font-mono uppercase tracking-[0.2em] text-[#967046]">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>FITLY Before You Buy &middot; Product, Seller, Price &amp; Size Intelligence</span>
          </span>
          <h1 className="text-2xl sm:text-4xl font-serif font-bold text-[#141413]">
            Is This Product Really Authentic?
          </h1>
          <p className="text-sm text-[#5C574F] max-w-2xl">
            Paste a product URL from Flipkart, Amazon India, Myntra, AJIO, or an official brand storefront. FITLY investigates product identity, seller authorization, MRP &amp; discount anomalies, and size suitability.
          </p>
        </div>

        <form onSubmit={handleAnalyze} className="space-y-3">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
              <input
                type="url"
                required
                value={url}
                onChange={(e) => setUrl(e.target.value)}
                placeholder="Paste an Amazon, Flipkart, Myntra or AJIO product link..."
                className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] text-sm text-[#141413] placeholder-[#A8A29A] focus:outline-none focus:border-[#141413]"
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

          <p className="text-xs text-[#78716C]">
            Supported: Flipkart &middot; Amazon India &middot; Myntra &middot; AJIO &middot; Official Brand Websites
          </p>

          {error && (
            <div className="p-3.5 rounded-lg bg-[#FAF0EE] border border-[#F5D8D4] text-[#A04030] text-xs flex items-start gap-2">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>{error}</span>
            </div>
          )}
        </form>
      </div>

      {/* Unified Investigation Report */}
      {report && (
        <div className="space-y-6">
          {/* Blocked / Incomplete Retrieval Notice with Retry */}
          {report.listing.retrievalStatus === "blocked_or_unavailable" && (
            <div className="p-5 rounded-xl bg-amber-50 border border-amber-200 text-amber-950 text-xs flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="space-y-1">
                <p className="font-bold uppercase tracking-wider text-[11px]">
                  Automatic Marketplace Retrieval Unavailable ({report.listing.marketplaceLabel})
                </p>
                <p>{report.listing.retrievalNote}</p>
              </div>
              <button
                type="button"
                onClick={() => runAnalysis(report.listing.listingUrl)}
                disabled={isPending}
                className="px-4 py-2 rounded-md bg-white border border-amber-300 text-amber-950 font-semibold inline-flex items-center gap-1.5 shrink-0 cursor-pointer"
              >
                <RefreshCw className="w-3.5 h-3.5" />
                <span>Retry URL</span>
              </button>
            </div>
          )}

          {/* Outcome Banner */}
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

          {/* Investigation Stages */}
          <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-3">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413]">
              Investigation Stages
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

          {/* A. PRODUCT IDENTITY & B. SELLER TRUST */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-4">
              <h3 className="text-base font-serif font-bold text-[#141413]">
                A. Product Identity &amp; Official Match
              </h3>
              <dl className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Marketplace</dt>
                  <dd className="font-semibold text-[#141413]">{report.listing.marketplaceLabel}</dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Listing ID / PID</dt>
                  <dd className="font-mono text-[#141413]">
                    {report.listing.marketplaceListingId || "—"} {report.listing.marketplacePid ? `/ ${report.listing.marketplacePid}` : ""}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Brand &amp; Product</dt>
                  <dd className="font-semibold text-[#141413] text-right max-w-xs">
                    {report.listing.brandName || "Unknown"} &middot; {report.listing.productTitle || "Unavailable"}
                  </dd>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Article / Model No.</dt>
                  <dd className="font-mono text-[#141413]">{report.listing.articleNumber || "Not retrieved"}</dd>
                </div>
                <div className="flex justify-between py-1.5">
                  <dt className="text-[#66615A]">Official Match Status</dt>
                  <dd className="font-mono uppercase text-[11px] text-[#967046]">
                    {report.officialComparison.classification.replace(/_/g, " ")}
                  </dd>
                </div>
              </dl>
              {report.officialComparison.matchedProduct?.officialUrl && (
                <a
                  href={report.officialComparison.matchedProduct.officialUrl}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="inline-flex items-center gap-1 text-xs text-[#967046] font-semibold hover:underline"
                >
                  <span>View Official Brand Record</span>
                  <ExternalLink className="w-3 h-3" />
                </a>
              )}
            </div>

            <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-3">
              <h3 className="text-base font-serif font-bold text-[#141413]">B. Seller Trust</h3>
              <span className="inline-block px-2.5 py-1 rounded-sm bg-[#F3EFE9] border border-[#E3DDCF] text-[11px] font-mono text-[#141413]">
                {report.sellerVerification.classificationLabel}
              </span>
              <dl className="space-y-1.5 text-xs pt-1">
                <div className="flex justify-between py-1 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Seller Name</dt>
                  <dd className="font-semibold text-[#141413]">
                    {report.sellerVerification.sellerName || "Unavailable"}
                  </dd>
                </div>
                {report.sellerVerification.sellerIdentifier && (
                  <div className="flex justify-between py-1 border-b border-[#F0ECE4]">
                    <dt className="text-[#66615A]">Seller ID</dt>
                    <dd className="font-mono text-[#141413]">{report.sellerVerification.sellerIdentifier}</dd>
                  </div>
                )}
                {(report.listing.sellerRating || report.listing.sellerTenure) && (
                  <div className="flex justify-between py-1 border-b border-[#F0ECE4]">
                    <dt className="text-[#66615A]">Marketplace Rating / Tenure</dt>
                    <dd className="text-[#141413]">
                      {report.listing.sellerRating ? `${report.listing.sellerRating}★` : "—"}
                      {report.listing.sellerTenure ? ` · ${report.listing.sellerTenure}` : ""}
                    </dd>
                  </div>
                )}
                {report.listing.fulfilmentInfo && (
                  <div className="flex justify-between py-1 border-b border-[#F0ECE4]">
                    <dt className="text-[#66615A]">Fulfilment</dt>
                    <dd className="text-[#141413]">{report.listing.fulfilmentInfo}</dd>
                  </div>
                )}
                {report.listing.returnPolicy && (
                  <div className="flex justify-between py-1 border-b border-[#F0ECE4]">
                    <dt className="text-[#66615A]">Return Policy</dt>
                    <dd className="text-[#141413]">{report.listing.returnPolicy}</dd>
                  </div>
                )}
              </dl>
              <p className="text-xs text-[#5C574F] leading-relaxed">{report.sellerVerification.explanation}</p>
              <p className="text-xs text-[#78716C]">
                <strong>Warranty:</strong> {report.recommendation.warrantyAdvice}
              </p>
            </div>
          </div>

          {/* C. PRICE INTELLIGENCE */}
          <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-4">
            <div className="flex items-center gap-2">
              <Tag className="w-4 h-4 text-[#967046]" />
              <h3 className="text-base font-serif font-bold text-[#141413]">C. Price Intelligence</h3>
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 text-xs">
              <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9]">
                <span className="text-[#66615A] block">Official MRP</span>
                <span className="font-mono font-bold text-sm text-[#141413]">
                  {report.priceIntelligence.officialMrpInr ? `₹${report.priceIntelligence.officialMrpInr}` : "Unavailable"}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9]">
                <span className="text-[#66615A] block">Marketplace Price</span>
                <span className="font-mono font-bold text-sm text-[#141413]">
                  {report.priceIntelligence.marketplaceSellingPriceInr ? `₹${report.priceIntelligence.marketplaceSellingPriceInr}` : "Unavailable"}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9]">
                <span className="text-[#66615A] block">Actual Discount</span>
                <span className="font-mono font-bold text-sm text-[#141413]">
                  {report.priceIntelligence.actualDiscountPercent !== null ? `${report.priceIntelligence.actualDiscountPercent}%` : "—"}
                </span>
              </div>
              <div className="p-3 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9]">
                <span className="text-[#66615A] block">Price Variation</span>
                <span className="font-mono font-bold text-sm text-[#141413]">
                  {report.priceIntelligence.priceVariationPercent !== null ? `${report.priceIntelligence.priceVariationPercent}%` : "—"}
                </span>
              </div>
            </div>
            <p className="text-xs text-[#5C574F]">{report.priceIntelligence.priceExplanationText}</p>
            {report.priceIntelligence.priceAnomalyIndicators.length > 0 && (
              <div className="p-3 rounded-lg bg-amber-50 border border-amber-200 text-xs text-amber-950 space-y-1">
                {report.priceIntelligence.priceAnomalyIndicators.map((a, i) => (
                  <p key={i}>• {a}</p>
                ))}
              </div>
            )}
          </div>

          {/* D. FIT INTELLIGENCE & E. DATA SOURCES AND VERIFICATION */}
          <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
            <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-3">
              <div className="flex items-center gap-2">
                <Ruler className="w-4 h-4 text-[#967046]" />
                <h3 className="text-base font-serif font-bold text-[#141413]">D. Fit Intelligence</h3>
              </div>
              <dl className="space-y-1.5 text-xs">
                <div className="flex justify-between py-1 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Domain</dt>
                  <dd className="capitalize font-semibold text-[#141413]">{report.sizeGuidance.productDomain}</dd>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Chart Source</dt>
                  <dd className="text-[#141413] text-right">{report.sizeGuidance.dataSource}</dd>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F0ECE4]">
                  <dt className="text-[#66615A]">Confidence</dt>
                  <dd className="font-mono text-[#967046]">{report.sizeGuidance.confidence}</dd>
                </div>
              </dl>
              {report.sizeGuidance.available ? (
                <div className="space-y-2 text-xs pt-1">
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
                <p className="text-xs text-[#66615A] pt-1">{report.sizeGuidance.note}</p>
              )}
            </div>

            <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-3">
              <h3 className="text-base font-serif font-bold text-[#141413]">E. Data Sources &amp; Verification</h3>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1 border-b border-[#F0ECE4]">
                  <span className="text-[#66615A]">Listing Retrieval</span>
                  <span className="font-mono text-[#141413] uppercase text-[10px]">
                    {report.listing.retrievalStatus.replace(/_/g, " ")}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F0ECE4]">
                  <span className="text-[#66615A]">Official Catalogue</span>
                  <span className="font-mono text-[#141413] text-[10px]">
                    {report.officialComparison.matchedProduct?.dataOrigin === "seeded_development_data"
                      ? "SEEDED DEV REFERENCE"
                      : report.officialComparison.matchedProduct
                        ? "OFFICIAL BRAND DATA"
                        : "UNAVAILABLE / NO MATCH"}
                  </span>
                </div>
                <div className="flex justify-between py-1 border-b border-[#F0ECE4]">
                  <span className="text-[#66615A]">Price Intelligence</span>
                  <span className="font-mono text-[#141413] text-[10px]">
                    {report.priceIntelligence.marketplaceSellingPriceInr !== null
                      ? "FITLY DERIVED CALCULATION"
                      : "UNAVAILABLE"}
                  </span>
                </div>
                <div className="flex justify-between py-1">
                  <span className="text-[#66615A]">Last Checked</span>
                  <span className="font-mono text-[#78716C] text-[10px]">
                    {new Date(report.listing.lastCheckedAt).toLocaleString()}
                  </span>
                </div>
              </div>
              <div className="space-y-1.5 pt-2 border-t border-[#F0ECE4]">
                {report.evidenceItems.slice(0, 4).map((ev) => (
                  <div key={ev.id} className="p-2.5 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] text-[11px] space-y-0.5">
                    <div className="flex justify-between gap-2">
                      <span className="font-semibold text-[#141413]">{ev.dimension}</span>
                      <span className="font-mono text-[10px] uppercase text-[#967046]">
                        {ev.polarity.replace(/_/g, " ")}
                      </span>
                    </div>
                    <p className="text-[#48443F]">{ev.summary}</p>
                    <p className="text-[10px] text-[#78716C] font-mono">
                      Origin: {(ev.dataOrigin || (ev.isOfficialSource ? "official_brand_data" : "live_marketplace_data")).replace(/_/g, " ")} &middot; {ev.verificationStatus}
                    </p>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* F. FINAL PURCHASE GUIDANCE & DISCLAIMER */}
          <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 space-y-3 text-xs">
            <h3 className="text-base font-serif font-bold text-[#141413]">F. Final Purchase Guidance</h3>
            <ul className="space-y-1 text-[#5C574F]">
              {report.recommendation.prePurchaseChecklist.map((c, i) => (
                <li key={i}>• {c}</li>
              ))}
            </ul>
            <p className="text-[11px] text-[#78716C] pt-3 border-t border-[#F0ECE4]">{report.disclaimer}</p>
          </div>
        </div>
      )}

      {/* Recent Investigations */}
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
