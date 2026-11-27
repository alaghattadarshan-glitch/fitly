"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Link2,
  ClipboardPaste,
  Sparkles,
  AlertCircle,
  X,
  Building2,
  ArrowRight,
  ShieldAlert,
} from "lucide-react";
import { SUPPORTED_RETAILERS, SupportedRetailer } from "@/lib/products/urlSecurity";
import { analyzeProductUrlAction } from "@/app/actions/productLinkActions";
import { FitPreferenceKey } from "@/lib/sizing/recommendationTypes";
import { CrossBrandComparisonPanel } from "./CrossBrandComparisonPanel";

interface FindMySizeViewProps {
  isAuthenticated: boolean;
  initialUrl?: string;
}

const FIT_OPTIONS: { value: FitPreferenceKey; label: string; description: string }[] = [
  { value: "Slim", label: "Slim", description: "Snug, contouring" },
  { value: "Regular", label: "Regular", description: "Standard balance" },
  { value: "Relaxed", label: "Relaxed", description: "Easy, loose" },
  { value: "Oversized", label: "Oversized", description: "Generous drape" },
];

export function FindMySizeView({ isAuthenticated, initialUrl = "" }: FindMySizeViewProps) {
  const router = useRouter();
  const [url, setUrl] = useState(initialUrl);
  const [lastSubmittedUrl, setLastSubmittedUrl] = useState<string | null>(null);
  const [fitPreference, setFitPreference] = useState<FitPreferenceKey>("Regular");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [loadingStep, setLoadingStep] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  async function handlePaste() {
    try {
      if (typeof navigator !== "undefined" && navigator.clipboard) {
        const text = await navigator.clipboard.readText();
        if (text) {
          setUrl(text.trim());
          setErrorMessage(null);
        }
      }
    } catch {
      // Clipboard permission denied or unavailable
    }
  }

  function handleSelectExample(retailer: SupportedRetailer) {
    setUrl(retailer.exampleUrl);
    setErrorMessage(null);
  }

  function handleClear() {
    setUrl("");
    setErrorMessage(null);
  }

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!url.trim()) return;

    // Prevent duplicate consecutive submissions
    if (url.trim() === lastSubmittedUrl && !errorMessage) {
      setErrorMessage("This product URL has already been analyzed. Check your results below or enter a different link.");
      return;
    }

    setErrorMessage(null);
    setLoadingStep("Validating link & retailer security…");

    startTransition(async () => {
      try {
        setLoadingStep("Extracting garment specifications…");
        const res = await analyzeProductUrlAction({
          url: url.trim(),
          fitPreference,
        });

        if (!res.success) {
          setErrorMessage(res.error ?? "Failed to analyze product link.");
          setLoadingStep(null);
          return;
        }

        setLastSubmittedUrl(url.trim());
        setLoadingStep("Calculating your exact anatomical fit…");

        // Storing analysis result temporarily in sessionStorage for seamless immediate review
        if (res.resolution) {
          try {
            sessionStorage.setItem(
              `fitly_analysis_${res.analysisId}`,
              JSON.stringify({
                resolution: res.resolution,
                recommendation: res.recommendation,
              })
            );
          } catch {
            // sessionStorage unavailable
          }
        }

        router.push(`/find-my-size/results/${res.analysisId}`);
      } catch (err: unknown) {
        setErrorMessage((err as Error)?.message ?? "An unexpected network error occurred.");
        setLoadingStep(null);
      }
    });
  }

  return (
    <div className="max-w-3xl mx-auto space-y-10">
      {/* Editorial Header */}
      <div className="text-center space-y-3">
        <div className="inline-flex items-center gap-2 px-3 py-1 rounded-full bg-[#EFECE5] text-[#967046] text-xs font-semibold uppercase tracking-wider">
          <Sparkles className="w-3.5 h-3.5" />
          Product Link Intelligence
        </div>
        <h1 className="text-3xl sm:text-4xl font-bold font-serif text-[#141413] tracking-tight">
          Found something you love?
        </h1>
        <p className="text-sm sm:text-base text-[#66615A] max-w-xl mx-auto leading-relaxed">
          Paste a clothing product link. FITLY will help you find the size that fits your body.
        </p>
      </div>

      {/* Main Submission Card */}
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-6 sm:p-8 shadow-sm space-y-6">
        <form onSubmit={handleSubmit} className="space-y-6">
          {/* URL Input */}
          <div className="space-y-2">
            <label htmlFor="product-url-input" className="block text-xs font-bold uppercase tracking-wider text-[#141413]">
              Clothing Product URL
            </label>
            <div className="relative flex items-center">
              <div className="absolute left-3.5 text-[#9E988E] pointer-events-none">
                <Link2 className="w-4 h-4" />
              </div>
              <input
                id="product-url-input"
                type="text"
                value={url}
                onChange={(e) => {
                  setUrl(e.target.value);
                  if (errorMessage) setErrorMessage(null);
                }}
                placeholder="https://www.zara.com/... or https://www.uniqlo.com/..."
                disabled={isPending}
                className="w-full pl-10 pr-24 py-3 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl text-xs sm:text-sm text-[#141413] placeholder-[#A8A29A] focus:outline-none focus:border-[#141413] focus:ring-1 focus:ring-[#141413] transition-all disabled:opacity-50"
              />
              <div className="absolute right-2 flex items-center gap-1">
                {url && (
                  <button
                    type="button"
                    onClick={handleClear}
                    title="Clear URL"
                    className="p-1.5 text-[#9E988E] hover:text-[#141413] transition-colors"
                  >
                    <X className="w-4 h-4" />
                  </button>
                )}
                <button
                  type="button"
                  onClick={handlePaste}
                  className="inline-flex items-center gap-1 px-2.5 py-1.5 bg-white border border-[#E8E3D9] hover:bg-[#F5F2EC] text-[11px] font-semibold text-[#141413] rounded-lg transition-colors cursor-pointer"
                >
                  <ClipboardPaste className="w-3.5 h-3.5" />
                  Paste
                </button>
              </div>
            </div>
          </div>

          {/* Fit Preference Selection */}
          <div className="space-y-2">
            <label className="block text-xs font-bold uppercase tracking-wider text-[#141413]">
              Your Desired Fit Preference
            </label>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2.5">
              {FIT_OPTIONS.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFitPreference(opt.value)}
                  disabled={isPending}
                  className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                    fitPreference === opt.value
                      ? "bg-[#141413] text-white border-[#141413] shadow-sm"
                      : "bg-[#FAF8F5] text-[#5C574F] border-[#E8E3D9] hover:border-[#141413]"
                  }`}
                >
                  <div className="text-xs font-bold">{opt.label}</div>
                  <div className={`text-[10px] mt-0.5 ${fitPreference === opt.value ? "text-[#D6D0C5]" : "text-[#8C857B]"}`}>
                    {opt.description}
                  </div>
                </button>
              ))}
            </div>
          </div>

          {/* Error Notice */}
          {errorMessage && (
            <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl flex items-start gap-3 text-rose-800 text-xs animate-in fade-in">
              <AlertCircle className="w-4 h-4 shrink-0 mt-0.5 text-rose-600" />
              <div className="flex-1 space-y-1">
                <p className="font-semibold">Unable to analyze product link</p>
                <p className="text-rose-700 leading-relaxed">{errorMessage}</p>
              </div>
            </div>
          )}

          {/* Loading State Feedback */}
          {isPending && loadingStep && (
            <div className="p-4 bg-[#F5F2EC] border border-[#E8E3D9] rounded-xl flex items-center gap-3 text-xs text-[#141413]">
              <span className="w-4 h-4 border-2 border-[#141413]/20 border-t-[#141413] rounded-full animate-spin shrink-0" />
              <span className="font-medium">{loadingStep}</span>
            </div>
          )}

          {/* Submit Button */}
          <button
            type="submit"
            disabled={!url.trim() || isPending}
            className="w-full flex items-center justify-center gap-2 py-3.5 px-6 bg-[#141413] hover:bg-[#2C2B29] text-white text-xs sm:text-sm font-semibold rounded-xl disabled:opacity-40 disabled:cursor-not-allowed transition-all shadow-sm cursor-pointer"
          >
            {isPending ? (
              <>
                <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                Analyzing Product Fit…
              </>
            ) : (
              <>
                Find My Size
                <ArrowRight className="w-4 h-4" />
              </>
            )}
          </button>
        </form>

        {/* Auth Notice if guest */}
        {!isAuthenticated && (
          <div className="pt-2 border-t border-[#E8E3D9]/60 text-center">
            <p className="text-xs text-[#66615A]">
              Want permanent fit recommendations saved to your dashboard?{" "}
              <a href="/login" className="font-semibold text-[#141413] hover:underline">
                Sign in
              </a>{" "}
              or{" "}
              <a href="/signup" className="font-semibold text-[#967046] hover:underline">
                create a free account
              </a>.
            </p>
          </div>
        )}
      </div>

      {/* Supported Retailers Section */}
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-2 text-xs font-bold text-[#141413] uppercase tracking-wider">
            <Building2 className="w-4 h-4 text-[#967046]" />
            Supported Retailers & Quick Test Links
          </div>
          <span className="text-[11px] text-[#66615A]">Click any example to test</span>
        </div>

        <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 gap-2.5">
          {SUPPORTED_RETAILERS.map((retailer) => (
            <button
              key={retailer.id}
              type="button"
              onClick={() => handleSelectExample(retailer)}
              className="p-3 bg-white border border-[#E8E3D9] hover:border-[#141413] rounded-xl text-left transition-all group cursor-pointer"
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold text-[#141413] group-hover:text-[#967046] transition-colors">
                  {retailer.name}
                </span>
                <span className="text-[10px] text-[#A8A29A]">Try →</span>
              </div>
              <p className="text-[10px] text-[#8C857B] mt-0.5 truncate">{retailer.primaryDomain}</p>
            </button>
          ))}
        </div>
      </div>

      {/* Cross-Brand Size Intelligence & Custom Size Chart Analysis */}
      <CrossBrandComparisonPanel />

      {/* Security & Provenance Banner */}
      <div className="p-4 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl flex items-start gap-3 text-[11px] text-[#66615A] leading-relaxed">
        <ShieldAlert className="w-4 h-4 text-[#967046] shrink-0 mt-0.5" />
        <div>
          <span className="font-semibold text-[#141413]">FITLY Data Security:</span> URLs are scanned through our
          hardened SSRF-protected proxy with strict redirect re-validation. Only verified garment measurements
          enter the size recommendation engine. We never scrape behind CAPTCHAs or bypass retailer access controls.
        </div>
      </div>
    </div>
  );
}
