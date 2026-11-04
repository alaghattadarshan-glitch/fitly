"use client";

/**
 * ProductRecommendationCard
 *
 * Shown on the product listing pages and brand detail view.
 * Allows users to select a fit preference and request a recommendation
 * for a specific product.
 */

import React, { useState, useTransition } from "react";
import { Ruler, Sparkles, AlertCircle, ChevronDown } from "lucide-react";
import { Product } from "@/types";
import { FitPreferenceKey, SizeRecommendationResult } from "@/lib/sizing/recommendationTypes";
import { generateSizeRecommendation } from "@/app/actions/recommendations";
import { SizeRecommendationPanel } from "./SizeRecommendationPanel";

interface ProductRecommendationCardProps {
  product: Product;
  brandName: string;
  isAuthenticated: boolean;
  userFitPreference?: string | null;
}

const FIT_OPTIONS: { value: FitPreferenceKey; label: string; description: string }[] = [
  { value: "Slim",     label: "Slim",     description: "Close to the body" },
  { value: "Regular",  label: "Regular",  description: "Standard ease" },
  { value: "Relaxed",  label: "Relaxed",  description: "Comfortable, relaxed" },
  { value: "Oversized", label: "Oversized", description: "Deliberately large" },
];

export function ProductRecommendationCard({
  product,
  brandName,
  isAuthenticated,
  userFitPreference,
}: ProductRecommendationCardProps) {
  const [expanded, setExpanded] = useState(false);
  const [fitPreference, setFitPreference] = useState<FitPreferenceKey>(
    resolveInitialPref(userFitPreference, product.fitType)
  );
  const [result, setResult] = useState<SizeRecommendationResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const canRecommend = product.verificationStatus === "verified" && product.isActive;

  function handleGetRecommendation() {
    setError(null);
    startTransition(async () => {
      const response = await generateSizeRecommendation({
        productId: product.id,
        fitPreference,
      });
      if (response.success && response.recommendation) {
        setResult(response.recommendation);
      } else {
        setError(response.error ?? "An unexpected error occurred.");
      }
    });
  }

  return (
    <div className="border border-[#E8E3D9] rounded-xl overflow-hidden bg-white">
      {/* Card Header — always visible */}
      <button
        type="button"
        onClick={() => setExpanded(!expanded)}
        className="w-full flex items-center justify-between px-4 py-3 hover:bg-[#F5F2EC] transition-colors cursor-pointer"
      >
        <div className="flex items-center gap-2.5">
          <div className="w-7 h-7 rounded-lg bg-[#141413] flex items-center justify-center shrink-0">
            <Ruler className="w-3.5 h-3.5 text-white" />
          </div>
          <div className="text-left">
            <p className="text-xs font-bold text-[#141413]">FITLY Size Recommendation</p>
            <p className="text-[11px] text-[#66615A]">
              {canRecommend ? "Verified garment data available" : "Unverified product"}
            </p>
          </div>
        </div>
        <ChevronDown className={`w-4 h-4 text-[#66615A] transition-transform ${expanded ? "rotate-180" : ""}`} />
      </button>

      {/* Expanded Panel */}
      {expanded && (
        <div className="border-t border-[#E8E3D9] px-4 pb-5 pt-4 space-y-4">
          {!isAuthenticated ? (
            <div className="text-center py-4 space-y-2">
              <p className="text-xs text-[#66615A]">
                Sign in to get a personalised size recommendation based on your body measurements.
              </p>
              <a
                href="/login"
                className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-colors"
              >
                Sign In to Get Your Size
              </a>
            </div>
          ) : !canRecommend ? (
            <div className="flex items-start gap-2 text-[#66615A]">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5" />
              <p className="text-xs">
                This product&apos;s measurements have not been verified. Recommendations are only generated from verified garment data.
              </p>
            </div>
          ) : result ? (
            <SizeRecommendationPanel
              result={result}
              productName={product.productName}
              brandName={brandName}
              fitType={product.fitType}
              productImageUrl={product.productImageUrl}
            />
          ) : (
            <div className="space-y-3">
              {/* Fit preference selector */}
              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#141413]">
                  Preferred Fit
                </label>
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  {FIT_OPTIONS.map((opt) => (
                    <button
                      key={opt.value}
                      type="button"
                      onClick={() => setFitPreference(opt.value)}
                      className={`px-3 py-2 rounded-lg border text-xs font-medium transition-all cursor-pointer text-left ${
                        fitPreference === opt.value
                          ? "bg-[#141413] text-white border-[#141413]"
                          : "bg-white text-[#66615A] border-[#E8E3D9] hover:border-[#141413] hover:text-[#141413]"
                      }`}
                    >
                      <div className="font-semibold">{opt.label}</div>
                      <div className={`text-[10px] ${fitPreference === opt.value ? "text-[#B3ACA1]" : "text-[#B3ACA1]"}`}>
                        {opt.description}
                      </div>
                    </button>
                  ))}
                </div>
              </div>

              {error && (
                <div className="flex items-start gap-2 bg-rose-50 border border-rose-200 rounded-lg px-3 py-2.5">
                  <AlertCircle className="w-4 h-4 text-rose-600 shrink-0 mt-0.5" />
                  <p className="text-xs text-rose-700">{error}</p>
                </div>
              )}

              <button
                type="button"
                onClick={handleGetRecommendation}
                disabled={isPending}
                className="w-full flex items-center justify-center gap-2 px-4 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] disabled:opacity-50 disabled:cursor-not-allowed transition-colors cursor-pointer"
              >
                {isPending ? (
                  <>
                    <span className="w-3.5 h-3.5 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                    Calculating…
                  </>
                ) : (
                  <>
                    <Sparkles className="w-3.5 h-3.5" />
                    Get My Size
                  </>
                )}
              </button>

              <p className="text-[10px] text-[#B3ACA1] leading-relaxed">
                Uses your saved body measurements from your body profile. Results are based on
                mathematical comparison with verified garment measurements.
              </p>
            </div>
          )}

          {result && (
            <button
              type="button"
              onClick={() => setResult(null)}
              className="text-xs text-[#78716C] underline hover:text-[#141413] transition-colors cursor-pointer"
            >
              Change fit preference
            </button>
          )}
        </div>
      )}
    </div>
  );
}

function resolveInitialPref(
  userPref: string | null | undefined,
  productFitType: string | null | undefined
): FitPreferenceKey {
  const valid: FitPreferenceKey[] = ["Slim", "Regular", "Relaxed", "Oversized"];
  if (userPref && valid.includes(userPref as FitPreferenceKey)) {
    return userPref as FitPreferenceKey;
  }
  if (productFitType && valid.includes(productFitType as FitPreferenceKey)) {
    return productFitType as FitPreferenceKey;
  }
  return "Regular";
}

