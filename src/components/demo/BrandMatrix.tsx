"use client";

import React, { useState } from "react";
import { POPULAR_BRANDS } from "@/lib/constants";
import { Search } from "lucide-react";

export function BrandMatrix() {
  const [searchTerm, setSearchTerm] = useState("");
  const [categoryFilter, setCategoryFilter] = useState<string>("all");

  const filteredBrands = POPULAR_BRANDS.filter((brand) => {
    const matchesSearch =
      brand.name.toLowerCase().includes(searchTerm.toLowerCase()) ||
      brand.country.toLowerCase().includes(searchTerm.toLowerCase());
    const matchesCategory =
      categoryFilter === "all" || brand.category === categoryFilter;
    return matchesSearch && matchesCategory;
  });

  return (
    <div className="bg-white rounded-2xl border border-[#E8E3D9] overflow-hidden shadow-xs">
      {/* Header & Controls */}
      <div className="p-6 sm:p-8 bg-[#FAF8F5] border-b border-[#E8E3D9] flex flex-col md:flex-row md:items-center justify-between gap-4">
        <div>
          <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#141413]">
            Global Brand Sizing Matrix
          </h3>
          <p className="text-xs sm:text-sm text-[#78716C] mt-1">
            How major fashion houses cut patterns differently across international sizing scales.
          </p>
        </div>

        {/* Filters */}
        <div className="flex flex-wrap items-center gap-2.5">
          {/* Search Input */}
          <div className="relative">
            <Search className="w-4 h-4 text-[#888279] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchTerm}
              onChange={(e) => setSearchTerm(e.target.value)}
              placeholder="Filter brand or country..."
              className="pl-9 pr-3.5 py-1.5 text-xs bg-white border border-[#E8E3D9] rounded-lg text-[#141413] placeholder-[#888279] focus:outline-none focus:border-[#141413]"
            />
          </div>

          {/* Category Dropdown */}
          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            className="px-3 py-1.5 text-xs bg-white border border-[#E8E3D9] rounded-lg text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
          >
            <option value="all">All Categories</option>
            <option value="fast_fashion">Fast Fashion</option>
            <option value="athleisure">Athleisure</option>
            <option value="contemporary">Contemporary</option>
            <option value="luxury">Luxury</option>
            <option value="denim">Denim</option>
          </select>
        </div>
      </div>

      {/* Table */}
      <div className="overflow-x-auto">
        <table className="w-full text-left border-collapse">
          <thead>
            <tr className="border-b border-[#E8E3D9] bg-[#F7F4EE] text-[11px] font-semibold text-[#888279] uppercase tracking-wider">
              <th className="py-3.5 px-6">Brand & Origin</th>
              <th className="py-3.5 px-6">Category</th>
              <th className="py-3.5 px-6">Sizing Tendency</th>
              <th className="py-3.5 px-6">Fit Profile & Pattern Nuance</th>
              <th className="py-3.5 px-6">Key Garments</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-[#E8E3D9] text-xs sm:text-sm">
            {filteredBrands.length > 0 ? (
              filteredBrands.map((brand) => (
                <tr
                  key={brand.id}
                  className="hover:bg-[#FAF8F5] transition-colors"
                >
                  <td className="py-4 px-6 font-medium text-[#141413]">
                    <div className="flex items-center gap-2.5">
                      <div className="w-8 h-8 rounded-md bg-[#141413] text-white flex items-center justify-center font-serif font-bold text-sm">
                        {brand.name[0]}
                      </div>
                      <div>
                        <span className="font-semibold block text-[#141413]">
                          {brand.name}
                        </span>
                        <span className="text-[11px] text-[#78716C]">
                          {brand.country}
                        </span>
                      </div>
                    </div>
                  </td>
                  <td className="py-4 px-6 text-[#57534E] capitalize">
                    {brand.category.replace("_", " ")}
                  </td>
                  <td className="py-4 px-6">
                    {brand.sizingTendency === "runs_small" ? (
                      <span className="inline-flex items-center text-xs font-medium text-[#B45309] bg-[#FEF3C7] px-2.5 py-0.5 rounded-full">
                        Runs Small (Order Up)
                      </span>
                    ) : brand.sizingTendency === "runs_large" ? (
                      <span className="inline-flex items-center text-xs font-medium text-[#4338CA] bg-[#EEF2FF] px-2.5 py-0.5 rounded-full">
                        Runs Roomy (Order Down)
                      </span>
                    ) : (
                      <span className="inline-flex items-center text-xs font-medium text-[#15803D] bg-[#DCFCE7] px-2.5 py-0.5 rounded-full">
                        True to Size
                      </span>
                    )}
                  </td>
                  <td className="py-4 px-6 text-[#57534E] max-w-xs leading-relaxed">
                    {brand.description}
                  </td>
                  <td className="py-4 px-6">
                    <div className="flex flex-wrap gap-1">
                      {brand.popularCategories.map((cat) => (
                        <span
                          key={cat}
                          className="bg-[#F0ECE4] text-[#48443F] text-[10px] px-2 py-0.5 rounded"
                        >
                          {cat}
                        </span>
                      ))}
                    </div>
                  </td>
                </tr>
              ))
            ) : (
              <tr>
                <td colSpan={5} className="py-10 text-center text-[#78716C]">
                  No brands match your filter criteria.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>

      <div className="p-4 bg-[#FAF8F5] border-t border-[#E8E3D9] flex items-center justify-between text-xs text-[#78716C]">
        <span>Displaying {filteredBrands.length} of {POPULAR_BRANDS.length} verified benchmark brands</span>
        <span className="text-[#141413] font-medium">Over 250+ additional fashion houses mapped</span>
      </div>
    </div>
  );
}
