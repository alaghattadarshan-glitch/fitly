"use client";

import React, { useState, useMemo } from "react";
import {
  Search,
  Filter,
  ShieldCheck,
  AlertTriangle,
} from "lucide-react";
import { ProductFitAnalyticsItem } from "@/types";

interface BrandProductsViewProps {
  initialProducts: ProductFitAnalyticsItem[];
  brandName?: string;
}

export function BrandProductsView({
  initialProducts,
}: BrandProductsViewProps) {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState("all");

  const categories = useMemo(() => {
    const set = new Set(initialProducts.map((p) => p.categoryName));
    return ["all", ...Array.from(set)];
  }, [initialProducts]);

  const filtered = useMemo(() => {
    return initialProducts.filter((p) => {
      const matchSearch =
        p.productName.toLowerCase().includes(searchTerm.toLowerCase()) ||
        (p.styleCode && p.styleCode.toLowerCase().includes(searchTerm.toLowerCase()));
      const matchCategory =
        categoryFilter === "all" || p.categoryName === categoryFilter;
      return matchSearch && matchCategory;
    });
  }, [initialProducts, searchTerm, categoryFilter]);

  return (
    <div className="space-y-6">
      {/* Search and Filters Bar */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 flex flex-col sm:flex-row gap-3 items-center justify-between shadow-xs">
        <div className="relative w-full sm:w-80">
          <Search className="w-4 h-4 text-[#8C857B] absolute left-3 top-1/2 -translate-y-1/2" />
          <input
            type="text"
            placeholder="Search by product name or style code..."
            value={searchTerm}
            onChange={(e) => setSearchTerm(e.target.value)}
            className="w-full pl-9 pr-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs text-[#141413] placeholder-[#8C857B]"
          />
        </div>

        <div className="flex items-center gap-2 w-full sm:w-auto">
          <Filter className="w-3.5 h-3.5 text-[#8C857B]" />
          <span className="text-xs text-[#66615A] font-medium">Category:</span>
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs text-[#141413]"
          >
            {categories.map((c) => (
              <option key={c} value={c}>
                {c === "all" ? "All Categories" : c}
              </option>
            ))}
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#FAF8F5] border-b border-[#E8E3D9] text-[11px] font-semibold uppercase tracking-wider text-[#66615A]">
                <th className="py-3 px-4">Product Details</th>
                <th className="py-3 px-4">Sizes</th>
                <th className="py-3 px-4 text-center">Recs</th>
                <th className="py-3 px-4 text-center">Feedback</th>
                <th className="py-3 px-4 text-center">Satisfaction</th>
                <th className="py-3 px-4 text-center">Return Rate</th>
                <th className="py-3 px-4">Complaint Signals</th>
                <th className="py-3 px-4 text-right">Privacy Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0EDE7] text-xs">
              {filtered.length === 0 ? (
                <tr>
                  <td colSpan={8} className="py-12 text-center text-xs text-[#8C857B]">
                    No products found matching your search criteria.
                  </td>
                </tr>
              ) : (
                filtered.map((prod) => (
                  <tr key={prod.productId} className="hover:bg-[#FAF8F5]/60 transition-colors">
                    {/* Product Name & Category */}
                    <td className="py-3.5 px-4 space-y-0.5">
                      <p className="font-bold text-[#141413]">{prod.productName}</p>
                      <div className="flex items-center gap-1.5 text-[10px] text-[#8C857B]">
                        <span>{prod.categoryName}</span>
                        {prod.styleCode && (
                          <>
                            <span>·</span>
                            <span className="font-mono">{prod.styleCode}</span>
                          </>
                        )}
                      </div>
                    </td>

                    {/* Available Sizes */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1 max-w-[120px]">
                        {prod.availableSizes.map((s) => (
                          <span
                            key={s}
                            className="px-1.5 py-0.5 bg-[#FAF8F5] border border-[#E8E3D9] rounded text-[10px] font-mono text-[#66615A]"
                          >
                            {s}
                          </span>
                        ))}
                      </div>
                    </td>

                    {/* Recommendations Count */}
                    <td className="py-3.5 px-4 text-center font-mono font-medium text-[#141413]">
                      {prod.recommendationsCount}
                    </td>

                    {/* Feedback Count */}
                    <td className="py-3.5 px-4 text-center font-mono font-medium text-[#141413]">
                      {prod.feedbackCount}
                    </td>

                    {/* Satisfaction Rate */}
                    <td className="py-3.5 px-4 text-center">
                      {prod.isPrivacySuppressed ? (
                        <span className="text-[10px] text-[#8C857B] italic">Suppressed</span>
                      ) : prod.satisfactionRate !== null ? (
                        <span
                          className={`font-semibold font-serif ${
                            prod.satisfactionRate >= 80
                              ? "text-emerald-800"
                              : prod.satisfactionRate >= 60
                              ? "text-amber-800"
                              : "text-rose-700"
                          }`}
                        >
                          {prod.satisfactionRate}%
                        </span>
                      ) : (
                        <span className="text-[#8C857B]">—</span>
                      )}
                    </td>

                    {/* Return Rate */}
                    <td className="py-3.5 px-4 text-center">
                      {prod.isPrivacySuppressed ? (
                        <span className="text-[10px] text-[#8C857B] italic">Suppressed</span>
                      ) : prod.returnRate !== null ? (
                        <span
                          className={`font-semibold font-serif ${
                            prod.returnRate > 15 ? "text-rose-700 font-bold" : "text-[#141413]"
                          }`}
                        >
                          {prod.returnRate}%
                        </span>
                      ) : (
                        <span className="text-[#8C857B]">—</span>
                      )}
                    </td>

                    {/* Complaint Dimensions */}
                    <td className="py-3.5 px-4">
                      <div className="flex flex-wrap gap-1.5">
                        {prod.topTightDimension && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-amber-50 text-amber-900 border border-amber-200">
                            Tight: {prod.topTightDimension}
                          </span>
                        )}
                        {prod.topLooseDimension && (
                          <span className="px-2 py-0.5 rounded-md text-[10px] font-semibold bg-sky-50 text-sky-900 border border-sky-200">
                            Loose: {prod.topLooseDimension}
                          </span>
                        )}
                        {!prod.topTightDimension && !prod.topLooseDimension && (
                          <span className="text-[10px] text-[#8C857B]">Balanced drape</span>
                        )}
                      </div>
                    </td>

                    {/* Privacy Status */}
                    <td className="py-3.5 px-4 text-right">
                      {prod.isPrivacySuppressed ? (
                        <span className="inline-flex items-center gap-1 text-[10px] text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                          <AlertTriangle className="w-3 h-3" />
                          Cohort &lt; 20
                        </span>
                      ) : (
                        <span className="inline-flex items-center gap-1 text-[10px] text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                          <ShieldCheck className="w-3 h-3" />
                          Compliant
                        </span>
                      )}
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
