"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  ExternalLink,
  ShieldCheck,
  AlertTriangle,
  ArrowLeft,
  Ruler,
  Package,
  RotateCcw,
  FileEdit,
} from "lucide-react";
import { ProductResolutionResult } from "@/lib/products/productResolver";
import { SizeRecommendationResult } from "@/lib/sizing/recommendationTypes";
import { SizeRecommendationPanel } from "@/components/recommendations/SizeRecommendationPanel";
import { submitManualProductAction } from "@/app/actions/productLinkActions";

interface ProductResultsViewProps {
  analysisId: string;
  initialResolution?: ProductResolutionResult | null;
  initialRecommendation?: SizeRecommendationResult | null;
}

export function ProductResultsView({
  analysisId,
  initialResolution,
  initialRecommendation,
}: ProductResultsViewProps) {
  const [resolution] = useState<ProductResolutionResult | null>(() => {
    if (initialResolution) return initialResolution;
    if (typeof window !== "undefined") {
      try {
        const stored = sessionStorage.getItem(`fitly_analysis_${analysisId}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          return parsed.resolution ?? null;
        }
      } catch {
        return null;
      }
    }
    return null;
  });

  const [recommendation] = useState<SizeRecommendationResult | null>(() => {
    if (initialRecommendation) return initialRecommendation;
    if (typeof window !== "undefined") {
      try {
        const stored = sessionStorage.getItem(`fitly_analysis_${analysisId}`);
        if (stored) {
          const parsed = JSON.parse(stored);
          return parsed.recommendation ?? null;
        }
      } catch {
        return null;
      }
    }
    return null;
  });

  const [showManualModal, setShowManualModal] = useState(false);
  const [manualSubmitted, setManualSubmitted] = useState(false);

  // Form states for manual fallback
  const [manualBrand, setManualBrand] = useState("");
  const [manualTitle, setManualTitle] = useState("");
  const [manualCategory, setManualCategory] = useState("T-shirts");
  const [manualFitType, setManualFitType] = useState("Regular");
  const [manualSizes, setManualSizes] = useState("S, M, L, XL");
  const [manualNotes, setManualNotes] = useState("");
  const [isManualSaving, setIsManualSaving] = useState(false);

  if (!resolution) {
    return (
      <div className="max-w-2xl mx-auto py-16 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center mx-auto text-[#967046]">
          <Ruler className="w-6 h-6" />
        </div>
        <h2 className="text-xl font-bold font-serif text-[#141413]">Product Analysis Not Found</h2>
        <p className="text-xs text-[#66615A]">
          This link analysis could not be located or has expired. Please submit a new product link.
        </p>
        <Link
          href="/find-my-size"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-xl hover:bg-[#2C2B29] transition-colors"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to Find My Size
        </Link>
      </div>
    );
  }

  const extracted = resolution.extractedMetadata;
  const isVerified = resolution.matchedProduct?.verificationStatus === "verified";

  async function handleManualSubmit(e: React.FormEvent) {
    e.preventDefault();
    setIsManualSaving(true);
    try {
      await submitManualProductAction({
        submittedUrl: resolution!.submittedUrl,
        brandName: manualBrand || resolution!.retailerName,
        productName: manualTitle || extracted.productName || "Clothing Item",
        category: manualCategory,
        fitType: manualFitType,
        sizeLabels: manualSizes,
        notes: manualNotes,
      });
      setManualSubmitted(true);
      setShowManualModal(false);
    } finally {
      setIsManualSaving(false);
    }
  }

  return (
    <div className="max-w-4xl mx-auto space-y-8">
      {/* Top Navigation */}
      <div className="flex items-center justify-between">
        <Link
          href="/find-my-size"
          className="inline-flex items-center gap-1.5 text-xs font-medium text-[#66615A] hover:text-[#141413] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          Analyze Another Product
        </Link>
        <span className="text-[11px] text-[#A8A29A]">Analysis ID: {analysisId.slice(0, 16)}</span>
      </div>

      {/* Product Identification Card */}
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
        <div className="flex flex-col sm:flex-row items-start gap-6">
          {/* Product Image */}
          {extracted.imageUrl ? (
            <img
              src={extracted.imageUrl}
              alt={extracted.productName ?? "Product Image"}
              className="w-28 h-28 object-cover rounded-xl border border-[#E8E3D9] shrink-0"
            />
          ) : (
            <div className="w-28 h-28 rounded-xl border border-[#E8E3D9] bg-[#FAF8F5] flex flex-col items-center justify-center text-[#A8A29A] shrink-0">
              <Package className="w-8 h-8" />
              <span className="text-[10px] mt-1">Image Preview</span>
            </div>
          )}

          {/* Details */}
          <div className="flex-1 space-y-3">
            <div className="flex flex-wrap items-center gap-2">
              <span className="text-xs font-bold uppercase tracking-wider text-[#967046]">
                {extracted.brandName ?? resolution.retailerName}
              </span>
              <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E8E3D9] text-[#66615A] font-medium">
                {resolution.retailerDomain}
              </span>
              {resolution.retailerTrustStatus === "official_brand_verified" ? (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  {resolution.retailerTrustLabel ?? `Official ${resolution.retailerName} Domain Verified`}
                </span>
              ) : (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                  <AlertTriangle className="w-3 h-3 text-amber-600" />
                  {resolution.retailerTrustLabel ?? "Unverified Third-Party Domain"}
                </span>
              )}
              {isVerified && (
                <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                  <ShieldCheck className="w-3 h-3 text-emerald-600" />
                  Verified Garment Specifications
                </span>
              )}
            </div>

            <h1 className="text-xl sm:text-2xl font-bold font-serif text-[#141413]">
              {extracted.productName ?? "Detected Retailer Garment"}
            </h1>

            {extracted.description && (
              <p className="text-xs text-[#66615A] line-clamp-2 leading-relaxed">
                {extracted.description}
              </p>
            )}

            <div className="flex items-center gap-4 pt-1">
              <a
                href={resolution.submittedUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] hover:text-[#967046] transition-colors"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                View on {resolution.retailerName} website
              </a>
              <span className="text-[11px] text-[#A8A29A]">
                Source: {extracted.source.replace("_", " ")}
              </span>
            </div>
          </div>
        </div>

        {/* Identification & Matching Status Diagnostics */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 pt-4 border-t border-[#E8E3D9]">
          <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9]/60">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#8C857B] block">
              Product Identification
            </span>
            <span className="text-xs font-bold text-[#141413] capitalize mt-0.5 block">
              {resolution.identificationStatus === "partial"
                ? "Partially Identified"
                : resolution.identificationStatus.replace("_", " ")}
            </span>
            <span className="text-[10px] text-[#66615A] block mt-0.5">
              Title: {resolution.identificationBreakdown?.titleStatus ?? (extracted.productName ? "identified" : "unavailable")}
              {" · "}
              Ref: {resolution.identificationBreakdown?.referenceStatus ?? (extracted.productId || extracted.sku ? "identified" : "unavailable")}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9]/60">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#8C857B] block">
              Metadata Retrieval
            </span>
            <span className="text-xs font-bold text-[#141413] capitalize mt-0.5 block">
              {(resolution.identificationBreakdown?.metadataRetrievalStatus ?? "partially_retrieved").replace(/_/g, " ")}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9]/60">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#8C857B] block">
              Official Catalogue Match
            </span>
            <span className="text-xs font-bold text-[#141413] capitalize mt-0.5 block">
              {(resolution.catalogStatus ?? resolution.matchingStatus).replace(/_/g, " ")}
              {resolution.matchingScore ? ` (${resolution.matchingScore}%)` : ""}
            </span>
          </div>
          <div className="p-3 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9]/60">
            <span className="text-[10px] uppercase tracking-wider font-semibold text-[#8C857B] block">
              Garment Measurements
            </span>
            <span className="text-xs font-bold text-[#141413] mt-0.5 block">
              {isVerified
                ? "Verified Physical Measures"
                : resolution.measurementAvailability?.brandSizeChartAvailable
                  ? "Brand Size Chart Only"
                  : "Garment Specs Unavailable"}
            </span>
          </div>
        </div>
      </div>

      {/* Main Recommendation Section */}
      {recommendation ? (
        <div className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-bold uppercase tracking-wider text-[#141413]">
              Your FITLY Size Recommendation
            </h2>
            <span className="text-xs text-[#967046] font-semibold">
              Computed via Stage 6 Engine v{recommendation.algorithmVersion}
            </span>
          </div>

          <SizeRecommendationPanel
            result={recommendation}
            productName={extracted.productName ?? "Garment"}
            brandName={extracted.brandName ?? resolution.retailerName}
            fitType={extracted.fitType}
            productImageUrl={extracted.imageUrl}
          />

          {resolution.matchedProduct && (
            <div className="flex justify-end gap-3 pt-2">
              <Link
                href={`/recommend/${resolution.matchedProduct.id}`}
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-xl hover:bg-[#2C2B29] transition-colors"
              >
                View Detailed Fit Analysis
                <ExternalLink className="w-3.5 h-3.5" />
              </Link>
            </div>
          )}
        </div>
      ) : (
        /* Unmatched or Unverified Product State */
        <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 sm:p-8 space-y-6 text-center">
          <div className="w-12 h-12 rounded-full bg-amber-50 border border-amber-200 flex items-center justify-center mx-auto text-amber-700">
            <AlertTriangle className="w-6 h-6" />
          </div>
          <div className="space-y-2 max-w-lg mx-auto">
            <h3 className="text-lg font-bold font-serif text-[#141413]">
              {resolution.identificationStatus === "partial"
                ? "Product identified partially"
                : resolution.identificationStatus === "blocked" || !extracted.productName
                  ? "Product Identification Incomplete"
                  : "Garment Specifications Required"}
            </h3>
            <p className="text-xs text-[#66615A] leading-relaxed">
              {resolution.identificationStatus === "partial" && extracted.productName
                ? `We recognised this as a ${resolution.retailerName} product and extracted its title from the supplied URL. However, ${resolution.retailerName} did not provide enough accessible product information to verify its exact article number or match it to an official product record.`
                : resolution.identificationStatus === "blocked" || !extracted.productName
                  ? `We recognized the retailer (${resolution.retailerName}), but could not identify the exact product from the supplied URL.`
                  : "We identified this product, but its product-specific garment measurements are not available in our verified data sources. FITLY cannot provide a reliable garment-level size recommendation yet."}
            </p>
          </div>

          <div className="flex flex-col sm:flex-row items-center justify-center gap-3 pt-2">
            <button
              type="button"
              onClick={() => {
                setManualBrand(extracted.brandName ?? resolution.retailerName);
                setManualTitle(extracted.productName ?? "");
                setShowManualModal(true);
              }}
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-xl hover:bg-[#2C2B29] transition-colors cursor-pointer"
            >
              <FileEdit className="w-4 h-4" />
              Provide Manual Sizing Info
            </button>
            <Link
              href="/find-my-size"
              className="inline-flex items-center gap-2 px-5 py-2.5 bg-white border border-[#E8E3D9] text-[#141413] text-xs font-semibold rounded-xl hover:bg-[#FAF8F5] transition-colors"
            >
              <RotateCcw className="w-4 h-4" />
              Try Another Product Link
            </Link>
          </div>

          {manualSubmitted && (
            <div className="p-3 bg-emerald-50 border border-emerald-200 rounded-xl text-emerald-800 text-xs font-medium">
              Thank you! Your manual product information has been logged for catalog verification.
            </div>
          )}
        </div>
      )}

      {/* Manual Fallback Modal */}
      {showManualModal && (
        <div className="fixed inset-0 z-50 bg-black/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 sm:p-8 max-w-lg w-full space-y-6 shadow-xl animate-in zoom-in-95">
            <div className="flex items-center justify-between border-b border-[#E8E3D9] pb-4">
              <div>
                <h3 className="text-base font-bold font-serif text-[#141413]">Manual Product Submission</h3>
                <p className="text-xs text-[#66615A]">Contribute product details for verification</p>
              </div>
              <button
                type="button"
                onClick={() => setShowManualModal(false)}
                className="text-[#8C857B] hover:text-[#141413] p-1"
              >
                ✕
              </button>
            </div>

            <form onSubmit={handleManualSubmit} className="space-y-4">
              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-[#141413]">Brand Name</label>
                <input
                  type="text"
                  value={manualBrand}
                  onChange={(e) => setManualBrand(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-[#141413]">Product Name</label>
                <input
                  type="text"
                  value={manualTitle}
                  onChange={(e) => setManualTitle(e.target.value)}
                  required
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-[#141413]">Category</label>
                  <select
                    value={manualCategory}
                    onChange={(e) => setManualCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs"
                  >
                    <option value="T-shirts">T-shirts</option>
                    <option value="Shirts">Shirts</option>
                    <option value="Hoodies">Hoodies</option>
                    <option value="Jeans">Jeans</option>
                    <option value="Trousers">Trousers</option>
                    <option value="Jackets">Jackets</option>
                  </select>
                </div>
                <div className="space-y-1">
                  <label className="text-[11px] font-bold uppercase text-[#141413]">Fit Type</label>
                  <select
                    value={manualFitType}
                    onChange={(e) => setManualFitType(e.target.value)}
                    className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs"
                  >
                    <option value="Slim">Slim</option>
                    <option value="Regular">Regular</option>
                    <option value="Relaxed">Relaxed</option>
                    <option value="Oversized">Oversized</option>
                  </select>
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-[#141413]">Available Size Labels</label>
                <input
                  type="text"
                  value={manualSizes}
                  onChange={(e) => setManualSizes(e.target.value)}
                  placeholder="e.g. S, M, L, XL"
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs"
                />
              </div>

              <div className="space-y-1">
                <label className="text-[11px] font-bold uppercase text-[#141413]">Notes or Garment Measures</label>
                <textarea
                  value={manualNotes}
                  onChange={(e) => setManualNotes(e.target.value)}
                  placeholder="Paste any documented size chart measurements from the brand website..."
                  rows={3}
                  className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs"
                />
              </div>

              <div className="p-3 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-[10px] text-[#66615A] leading-relaxed">
                <strong>Provenance Note:</strong> User-submitted measurements are flagged as unverified and will not automatically alter verified production recommendation models.
              </div>

              <div className="flex justify-end gap-2 pt-2">
                <button
                  type="button"
                  onClick={() => setShowManualModal(false)}
                  className="px-4 py-2 border border-[#E8E3D9] rounded-lg text-xs font-semibold hover:bg-[#FAF8F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isManualSaving}
                  className="px-4 py-2 bg-[#141413] text-white rounded-lg text-xs font-semibold hover:bg-[#2C2B29] disabled:opacity-50"
                >
                  {isManualSaving ? "Submitting…" : "Save Product Details"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
