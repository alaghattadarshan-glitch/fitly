"use client";

import React from "react";
import { ShieldCheck } from "lucide-react";
import { CategoryFitAnalyticsItem } from "@/types";

interface BrandCategoriesViewProps {
  categories: CategoryFitAnalyticsItem[];
  brandName?: string;
}

export function BrandCategoriesView({
  categories,
}: BrandCategoriesViewProps) {
  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
        {categories.map((cat) => {
          const isElevatedReturn = cat.returnRate !== null && cat.returnRate > 15;

          return (
            <div
              key={cat.categoryId}
              className={`bg-white border rounded-xl p-5 space-y-4 hover:border-[#D1C9BE] transition-colors shadow-xs ${
                isElevatedReturn ? "border-amber-300" : "border-[#E8E3D9]"
              }`}
            >
              <div className="flex items-start justify-between gap-2">
                <div>
                  <h3 className="text-base font-bold font-serif text-[#141413]">
                    {cat.categoryName}
                  </h3>
                  <span className="text-[10px] text-[#8C857B] font-mono uppercase">
                    slug: {cat.categorySlug}
                  </span>
                </div>
                {cat.isPrivacySuppressed ? (
                  <span className="text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                    Cohort &lt; 20
                  </span>
                ) : (
                  <span className="text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full flex items-center gap-1">
                    <ShieldCheck className="w-3 h-3" />
                    Compliant
                  </span>
                )}
              </div>

              <div className="grid grid-cols-2 gap-3 py-2 border-t border-b border-[#F0EDE7]">
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
                    Satisfaction
                  </p>
                  <p className="text-xl font-bold font-serif text-[#141413] mt-0.5">
                    {cat.isPrivacySuppressed
                      ? "—"
                      : cat.satisfactionRate !== null
                      ? `${cat.satisfactionRate}%`
                      : "—"}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase tracking-wider text-[#66615A]">
                    Return Rate
                  </p>
                  <p
                    className={`text-xl font-bold font-serif mt-0.5 ${
                      isElevatedReturn ? "text-rose-700 font-bold" : "text-[#141413]"
                    }`}
                  >
                    {cat.isPrivacySuppressed
                      ? "—"
                      : cat.returnRate !== null
                      ? `${cat.returnRate}%`
                      : "—"}
                  </p>
                </div>
              </div>

              <div className="flex items-center justify-between text-xs text-[#66615A]">
                <span>{cat.recommendationsCount} recommendations</span>
                <span>{cat.feedbackCount} wearer reviews</span>
              </div>
            </div>
          );
        })}
      </div>
    </div>
  );
}
