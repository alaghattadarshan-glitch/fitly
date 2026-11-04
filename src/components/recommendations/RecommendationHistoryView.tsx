"use client";

/**
 * RecommendationHistoryView
 * Displays the user's recommendation history with staleness detection.
 */

import React from "react";
import Link from "next/link";
import {
  Ruler,
  Clock,
  AlertTriangle,
  CheckCircle2,
  ShieldCheck,
  ArrowRight,
  MessageSquareQuote,
} from "lucide-react";
import { RecommendationHistoryItem } from "@/app/actions/recommendations";

interface RecommendationHistoryViewProps {
  items: RecommendationHistoryItem[];
  currentBodyUpdatedAt: string | null;
}

export function RecommendationHistoryView({
  items,
  currentBodyUpdatedAt,
}: RecommendationHistoryViewProps) {
  if (items.length === 0) {
    return (
      <div className="text-center py-16 space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#EFECE5] border border-[#E8E3D9] flex items-center justify-center mx-auto">
          <Ruler className="w-6 h-6 text-[#B3ACA1]" />
        </div>
        <div className="space-y-1">
          <p className="text-sm font-semibold text-[#141413]">No recommendations yet</p>
          <p className="text-xs text-[#66615A]">
            Browse a brand&apos;s product catalogue and tap &ldquo;Get My Size&rdquo; to generate your first recommendation.
          </p>
        </div>
        <Link
          href="/brands"
          className="inline-flex items-center gap-1.5 px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-colors"
        >
          Browse Brands
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-3">
      {currentBodyUpdatedAt && items.some(i => i.isBodyProfileStale) && (
        <div className="flex items-start gap-2.5 bg-amber-50 border border-amber-200 rounded-xl px-4 py-3">
          <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
          <p className="text-xs text-amber-800 leading-relaxed">
            Your body profile has been updated since some of these recommendations were generated.
            Recommendations marked with ⚠ may no longer reflect your current measurements.
          </p>
        </div>
      )}

      {items.map((item) => (
        <RecommendationHistoryCard key={item.id} item={item} />
      ))}
    </div>
  );
}

function RecommendationHistoryCard({ item }: { item: RecommendationHistoryItem }) {
  const confidenceConfig = {
    high:     { icon: ShieldCheck, colour: "text-emerald-700", label: "High" },
    moderate: { icon: CheckCircle2, colour: "text-amber-700",  label: "Moderate" },
    low:      { icon: AlertTriangle, colour: "text-rose-600", label: "Low" },
    no_recommendation: { icon: AlertTriangle, colour: "text-[#78716C]", label: "N/A" },
  }[item.confidenceLevel] ?? { icon: CheckCircle2, colour: "text-[#78716C]", label: item.confidenceLevel };

  const ConfIcon = confidenceConfig.icon;
  const scoreColour =
    (item.compatibilityScore ?? 0) >= 80 ? "text-emerald-700" :
    (item.compatibilityScore ?? 0) >= 60 ? "text-amber-700" :
    "text-rose-700";

  return (
    <div className={`border rounded-xl p-4 bg-white space-y-3 ${item.isBodyProfileStale ? "border-amber-300" : "border-[#E8E3D9]"}`}>
      {item.isBodyProfileStale && (
        <div className="flex items-center gap-1.5 text-amber-700">
          <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
          <p className="text-[11px] font-medium">
            Body profile updated since this recommendation — may be outdated
          </p>
        </div>
      )}

      {/* Product info */}
      {item.product ? (
        <div className="flex items-start justify-between gap-2">
          <div className="flex-1 min-w-0">
            <p className="text-[10px] font-semibold text-[#967046] uppercase tracking-wider">
              {item.product.brand?.name ?? "Brand"} · {item.product.category?.name ?? ""}
            </p>
            <p className="text-sm font-bold text-[#141413] mt-0.5 line-clamp-2">{item.product.productName}</p>
            {item.product.fitType && (
              <span className="inline-block mt-1 text-[10px] font-medium text-[#66615A] bg-[#EFECE5] px-2 py-0.5 rounded-full">
                {item.product.fitType} Fit
              </span>
            )}
          </div>
          {item.product.brand && (
            <Link
              href={`/brands/${item.product.brand.slug}`}
              className="shrink-0 text-[10px] font-semibold text-[#66615A] hover:text-[#141413] flex items-center gap-0.5 transition-colors"
            >
              View <ArrowRight className="w-3 h-3" />
            </Link>
          )}
        </div>
      ) : (
        <p className="text-xs text-[#78716C] italic">Product no longer available</p>
      )}

      {/* Recommendation result row */}
      <div className="grid grid-cols-3 gap-3 py-2 border-t border-b border-[#F0EDE7]">
        <div className="text-center">
          <p className="text-[10px] text-[#78716C] font-medium">Recommended</p>
          <p className="text-2xl font-bold text-[#141413] font-serif">{item.recommendedSize}</p>
        </div>
        {item.alternativeSize && (
          <div className="text-center border-l border-[#F0EDE7]">
            <p className="text-[10px] text-[#78716C] font-medium">Alternative</p>
            <p className="text-lg font-bold text-[#66615A]">{item.alternativeSize}</p>
          </div>
        )}
        <div className={`text-center ${item.alternativeSize ? "border-l border-[#F0EDE7]" : "col-start-3"}`}>
          <p className="text-[10px] text-[#78716C] font-medium">Compatibility</p>
          {item.compatibilityScore !== null ? (
            <p className={`text-2xl font-bold ${scoreColour}`}>{item.compatibilityScore.toFixed(0)}</p>
          ) : (
            <p className="text-sm text-[#B3ACA1]">—</p>
          )}
        </div>
      </div>

      {/* Metadata & Actions row */}
      <div className="flex items-center justify-between flex-wrap gap-2 pt-1 border-t border-[#F0EDE7]">
        <div className="flex items-center gap-3">
          <div className="flex items-center gap-1 text-[11px] text-[#78716C]">
            <Clock className="w-3 h-3" />
            {formatDate(item.createdAt)}
          </div>
          <div className={`flex items-center gap-1 text-[11px] ${confidenceConfig.colour}`}>
            <ConfIcon className="w-3 h-3" />
            {confidenceConfig.label} confidence
          </div>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href={`/dashboard/fit-feedback/new/${item.id}`}
            className="inline-flex items-center gap-1.5 px-3 py-1 bg-[#FAF8F5] border border-[#E8E3D9] text-[#141413] text-xs font-semibold rounded-lg hover:border-[#141413] hover:bg-white transition-colors"
          >
            <MessageSquareQuote className="w-3.5 h-3.5 text-[#967046]" />
            Leave Fit Feedback
          </Link>
          <span className="text-[10px] text-[#B3ACA1] font-mono">v{item.algorithmVersion}</span>
        </div>
      </div>
    </div>
  );
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(iso));
  } catch {
    return iso;
  }
}

