"use client";

import React from "react";
import Link from "next/link";
import {
  Link2,
  ExternalLink,
  Clock,
  Sparkles,
  ShieldCheck,
  AlertTriangle,
  ArrowRight,
} from "lucide-react";
import { ProductLinkAnalysis } from "@/types";

interface ProductSearchHistoryViewProps {
  history: ProductLinkAnalysis[];
}

export function ProductSearchHistoryView({ history }: ProductSearchHistoryViewProps) {
  if (history.length === 0) {
    return (
      <div className="bg-white border border-[#E8E3D9] rounded-2xl p-8 sm:p-12 text-center space-y-4">
        <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center mx-auto text-[#967046]">
          <Link2 className="w-6 h-6" />
        </div>
        <h3 className="text-lg font-bold font-serif text-[#141413]">No Product Links Analyzed Yet</h3>
        <p className="text-xs text-[#66615A] max-w-sm mx-auto leading-relaxed">
          Paste any clothing product link from Zara, H&M, Nike, Adidas, Uniqlo, or Levi&apos;s to discover your true anatomical fit.
        </p>
        <Link
          href="/find-my-size"
          className="inline-flex items-center gap-2 px-5 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-xl hover:bg-[#2C2B29] transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Find My Size Now
        </Link>
      </div>
    );
  }

  return (
    <div className="space-y-4">
      <div className="flex items-center justify-between">
        <span className="text-xs font-bold uppercase tracking-wider text-[#66615A]">
          {history.length} Analyzed {history.length === 1 ? "Product" : "Products"}
        </span>
        <Link
          href="/find-my-size"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#141413] hover:text-[#967046] transition-colors"
        >
          Analyze new link →
        </Link>
      </div>

      <div className="bg-white border border-[#E8E3D9] rounded-2xl divide-y divide-[#E8E3D9] overflow-hidden shadow-xs">
        {history.map((item) => {
          const dateStr = new Date(item.createdAt).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          });
          const meta = item.extractedMetadata;
          const isExact = item.matchingStatus === "exact_match";
          const isMatched = item.matchingStatus !== "no_match";

          return (
            <div
              key={item.id}
              className="p-5 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 hover:bg-[#FAF8F5] transition-colors"
            >
              <div className="space-y-1.5 min-w-0 flex-1">
                <div className="flex items-center gap-2 flex-wrap">
                  <span className="text-xs font-bold uppercase tracking-wider text-[#967046]">
                    {meta.brandName ?? item.retailerDomain}
                  </span>
                  <span className="text-[10px] px-2 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E8E3D9] text-[#66615A] font-medium">
                    {item.retailerDomain}
                  </span>
                  {isExact ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200">
                      <ShieldCheck className="w-3 h-3 text-emerald-600" />
                      Verified Match
                    </span>
                  ) : isMatched ? (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-blue-50 text-blue-800 border border-blue-200">
                      Partial Match
                    </span>
                  ) : (
                    <span className="inline-flex items-center gap-1 text-[10px] font-semibold px-2 py-0.5 rounded-full bg-amber-50 text-amber-800 border border-amber-200">
                      <AlertTriangle className="w-3 h-3 text-amber-600" />
                      Unmatched Link
                    </span>
                  )}
                </div>

                <h4 className="text-sm font-bold text-[#141413] truncate">
                  {meta.productName ?? "Detected Garment"}
                </h4>

                <div className="flex items-center gap-3 text-[11px] text-[#8C857B]">
                  <span className="flex items-center gap-1">
                    <Clock className="w-3 h-3" />
                    {dateStr}
                  </span>
                  <a
                    href={item.submittedUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="flex items-center gap-1 hover:text-[#141413] truncate max-w-xs"
                  >
                    <ExternalLink className="w-3 h-3 shrink-0" />
                    <span className="truncate">{item.submittedUrl}</span>
                  </a>
                </div>
              </div>

              <div className="flex items-center gap-3 self-end sm:self-center shrink-0">
                <Link
                  href={`/find-my-size/results/${item.id}`}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-[#FAF8F5] border border-[#E8E3D9] hover:bg-[#141413] hover:text-white hover:border-[#141413] text-xs font-semibold text-[#141413] rounded-xl transition-all"
                >
                  View Result
                  <ArrowRight className="w-3.5 h-3.5" />
                </Link>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
