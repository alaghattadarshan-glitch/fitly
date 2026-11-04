"use client";

import React, { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import {
  Sparkles,
  AlertCircle,
  ArrowLeft,
  ShoppingBag,
  RotateCcw,
  RefreshCw,
} from "lucide-react";
import { submitFitFeedbackAction } from "@/app/actions/fitFeedbackActions";
import { FitFeedbackRating, DimensionalFitRating } from "@/types";

interface FitFeedbackFormProps {
  recommendationId?: string;
  productId?: string;
  initialRecommendedSize?: string;
  productName?: string;
  brandName?: string;
}

const OVERALL_OPTIONS: { value: FitFeedbackRating; label: string; desc: string }[] = [
  { value: "Perfect", label: "Perfect Fit", desc: "Drapes exactly as desired" },
  { value: "Slightly tight", label: "Slightly Tight", desc: "A little snug in areas" },
  { value: "Too tight", label: "Too Tight", desc: "Uncomfortable or restrictive" },
  { value: "Slightly loose", label: "Slightly Loose", desc: "A bit roomy or generous" },
  { value: "Too loose", label: "Too Loose", desc: "Baggy, lacks structure" },
  { value: "Unsure", label: "Unsure", desc: "Mixed or uncertain fit" },
];

const DIM_OPTIONS: DimensionalFitRating[] = [
  "Perfect",
  "Slightly tight",
  "Too tight",
  "Slightly loose",
  "Too loose",
  "Not applicable",
];

export function FitFeedbackForm({
  recommendationId,
  productId,
  initialRecommendedSize = "M",
  productName = "Clothing Product",
  brandName = "Fashion Brand",
}: FitFeedbackFormProps) {
  const router = useRouter();
  const [purchasedSize, setPurchasedSize] = useState(initialRecommendedSize);
  const [purchaseConfirmed, setPurchaseConfirmed] = useState(true);
  const [returned, setReturned] = useState(false);
  const [exchanged, setExchanged] = useState(false);

  const [overallFit, setOverallFit] = useState<FitFeedbackRating>("Perfect");
  const [chestFit, setChestFit] = useState<DimensionalFitRating>("Perfect");
  const [shoulderFit, setShoulderFit] = useState<DimensionalFitRating>("Perfect");
  const [waistFit, setWaistFit] = useState<DimensionalFitRating>("Perfect");
  const [lengthFit, setLengthFit] = useState<DimensionalFitRating>("Perfect");
  const [sleeveFit, setSleeveFit] = useState<DimensionalFitRating>("Not applicable");
  const [inseamFit, setInseamFit] = useState<DimensionalFitRating>("Not applicable");

  const [fabricComfort, setFabricComfort] = useState("Comfortable");
  const [feedbackNotes, setFeedbackNotes] = useState("");
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    setErrorMessage(null);

    startTransition(async () => {
      const res = await submitFitFeedbackAction({
        recommendationId,
        productId,
        purchasedSize,
        purchaseConfirmed,
        returned,
        exchanged,
        overallFit,
        chestFit,
        shoulderFit,
        waistFit,
        lengthFit,
        sleeveFit,
        inseamFit,
        fabricComfort,
        feedbackNotes,
      });

      if (res.success) {
        router.push("/dashboard/fit-feedback");
      } else {
        setErrorMessage(res.error ?? "Failed to save feedback.");
      }
    });
  }

  return (
    <div className="max-w-2xl mx-auto space-y-8">
      {/* Editorial Header */}
      <div className="space-y-2">
        <div className="inline-flex items-center gap-1.5 text-xs font-bold uppercase tracking-wider text-[#967046]">
          <Sparkles className="w-3.5 h-3.5" />
          Post-Purchase Fit Experience
        </div>
        <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#141413]">
          How did it actually fit?
        </h1>
        <p className="text-xs sm:text-sm text-[#66615A] leading-relaxed">
          Sharing your real experience calibrates FITLY&apos;s recommendations for your unique preferences.
          Completing this takes under 60 seconds.
        </p>
      </div>

      {/* Target Product Badge */}
      <div className="p-4 bg-white border border-[#E8E3D9] rounded-xl flex items-center justify-between">
        <div>
          <span className="text-[10px] font-bold uppercase tracking-wider text-[#967046]">{brandName}</span>
          <p className="text-sm font-bold text-[#141413]">{productName}</p>
          <p className="text-xs text-[#8C857B]">
            FITLY Recommended Size: <span className="font-semibold text-[#141413]">{initialRecommendedSize}</span>
          </p>
        </div>
        <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#967046]">
          <ShoppingBag className="w-5 h-5" />
        </div>
      </div>

      {/* Main Feedback Form */}
      <form onSubmit={handleSubmit} className="bg-white border border-[#E8E3D9] rounded-2xl p-6 sm:p-8 space-y-6 shadow-sm">
        {/* Section 1: Purchased Size & Status */}
        <div className="space-y-4">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413]">1. Purchase Details</h3>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="space-y-1.5">
              <label htmlFor="purchased-size-input" className="text-xs font-semibold text-[#141413]">Which size did you wear or buy?</label>
              <input
                id="purchased-size-input"
                type="text"
                value={purchasedSize}
                onChange={(e) => setPurchasedSize(e.target.value)}
                required
                placeholder="e.g. S, M, L, 32W"
                className="w-full px-3.5 py-2.5 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl text-xs sm:text-sm text-[#141413]"
              />
            </div>

            <div className="space-y-1.5">
              <span className="text-xs font-semibold text-[#141413] block">Purchase Status</span>
              <label className="flex items-center gap-2 p-2.5 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl text-xs text-[#141413] cursor-pointer">
                <input
                  type="checkbox"
                  checked={purchaseConfirmed}
                  onChange={(e) => setPurchaseConfirmed(e.target.checked)}
                  className="rounded border-[#E8E3D9] text-[#141413] focus:ring-[#141413]"
                />
                <span>I bought or own this item</span>
              </label>
            </div>
          </div>

          {/* Return / Exchange checks */}
          <div className="flex gap-4 flex-wrap">
            <label className="flex items-center gap-2 text-xs text-[#66615A] cursor-pointer">
              <input
                type="checkbox"
                checked={returned}
                onChange={(e) => setReturned(e.target.checked)}
                className="rounded border-[#E8E3D9] text-[#141413]"
              />
              <span className="flex items-center gap-1">
                <RotateCcw className="w-3.5 h-3.5 text-[#967046]" />
                I returned this product due to fit
              </span>
            </label>
            <label className="flex items-center gap-2 text-xs text-[#66615A] cursor-pointer">
              <input
                type="checkbox"
                checked={exchanged}
                onChange={(e) => setExchanged(e.target.checked)}
                className="rounded border-[#E8E3D9] text-[#141413]"
              />
              <span className="flex items-center gap-1">
                <RefreshCw className="w-3.5 h-3.5 text-[#967046]" />
                I exchanged it for a different size
              </span>
            </label>
          </div>
        </div>

        {/* Section 2: Overall Fit */}
        <div className="space-y-3 pt-4 border-t border-[#E8E3D9]">
          <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413]">2. Overall Fit Rating</h3>
          <div className="grid grid-cols-2 sm:grid-cols-3 gap-2.5">
            {OVERALL_OPTIONS.map((opt) => (
              <button
                key={opt.value}
                type="button"
                onClick={() => setOverallFit(opt.value)}
                className={`p-3 rounded-xl border text-left transition-all cursor-pointer ${
                  overallFit === opt.value
                    ? "bg-[#141413] text-white border-[#141413] shadow-xs"
                    : "bg-[#FAF8F5] text-[#5C574F] border-[#E8E3D9] hover:border-[#141413]"
                }`}
              >
                <div className="text-xs font-bold">{opt.label}</div>
                <div className={`text-[10px] mt-0.5 ${overallFit === opt.value ? "text-[#D6D0C5]" : "text-[#8C857B]"}`}>
                  {opt.desc}
                </div>
              </button>
            ))}
          </div>
        </div>

        {/* Section 3: Dimension Breakdown */}
        <div className="space-y-3 pt-4 border-t border-[#E8E3D9]">
          <div className="flex items-center justify-between">
            <h3 className="text-xs font-bold uppercase tracking-wider text-[#141413]">3. Dimensional Fit (Optional)</h3>
            <span className="text-[11px] text-[#8C857B]">Skip any that don&apos;t apply</span>
          </div>

          <div className="space-y-2.5">
            {[
              { label: "Chest / Torso", val: chestFit, set: setChestFit },
              { label: "Shoulder Width", val: shoulderFit, set: setShoulderFit },
              { label: "Waistline", val: waistFit, set: setWaistFit },
              { label: "Garment Length", val: lengthFit, set: setLengthFit },
              { label: "Sleeves", val: sleeveFit, set: setSleeveFit },
              { label: "Inseam (Pants)", val: inseamFit, set: setInseamFit },
            ].map((d) => (
              <div key={d.label} className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 p-2.5 bg-[#FAF8F5] border border-[#E8E3D9]/70 rounded-xl">
                <span className="text-xs font-semibold text-[#141413]">{d.label}</span>
                <select
                  value={d.val}
                  onChange={(e) => d.set(e.target.value as DimensionalFitRating)}
                  className="px-2.5 py-1.5 bg-white border border-[#E8E3D9] rounded-lg text-xs text-[#141413]"
                >
                  {DIM_OPTIONS.map((o) => (
                    <option key={o} value={o}>{o}</option>
                  ))}
                </select>
              </div>
            ))}
          </div>
        </div>

        {/* Section 4: Written Comments & Fabric Feel */}
        <div className="space-y-3 pt-4 border-t border-[#E8E3D9]">
          <div className="space-y-1">
            <label htmlFor="fabric-comfort-select" className="text-xs font-bold uppercase tracking-wider text-[#141413] block">
              4. Fabric Comfort & Feel
            </label>
            <select
              id="fabric-comfort-select"
              value={fabricComfort}
              onChange={(e) => setFabricComfort(e.target.value)}
              className="w-full sm:w-auto px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl text-xs text-[#141413]"
            >
              <option value="Comfortable">Comfortable & True to expectation</option>
              <option value="Stretchy & Forgiving">Stretchy & Forgiving</option>
              <option value="Stiff / Rigid">Stiff / Rigid (No give)</option>
              <option value="Thin / Sheer">Thin / Delicate</option>
              <option value="Shrank after wash">Shrank slightly after wash</option>
            </select>
          </div>

          <div className="space-y-1">
            <label htmlFor="feedback-notes-input" className="text-xs font-bold uppercase tracking-wider text-[#141413] block">
              5. Personal Notes (Optional)
            </label>
            <textarea
              id="feedback-notes-input"
              value={feedbackNotes}
              onChange={(e) => setFeedbackNotes(e.target.value)}
              rows={3}
              placeholder="e.g. Loved the chest fit, but sleeves shrank slightly after first wash. Prefer +1cm extra room next time."
              className="w-full p-3 bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl text-xs text-[#141413] placeholder-[#A8A29A]"
            />
          </div>
        </div>

        {/* Error Notice */}
        {errorMessage && (
          <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-800 text-xs">
            <AlertCircle className="w-4 h-4 text-rose-600 shrink-0" />
            <span>{errorMessage}</span>
          </div>
        )}

        {/* Submit Button */}
        <div className="flex items-center justify-between pt-2">
          <button
            type="button"
            onClick={() => router.back()}
            className="inline-flex items-center gap-1.5 text-xs font-medium text-[#66615A] hover:text-[#141413]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Cancel
          </button>

          <button
            type="submit"
            disabled={isPending}
            className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-xl hover:bg-[#2C2B29] transition-all disabled:opacity-50 cursor-pointer shadow-xs"
          >
            {isPending ? "Calibrating Preferences…" : "Submit Fit Feedback"}
          </button>
        </div>
      </form>
    </div>
  );
}
