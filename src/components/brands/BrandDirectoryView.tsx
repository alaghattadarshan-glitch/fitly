"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Brand } from "@/types";
import { Search, Globe, ShieldCheck, ArrowRight, Sparkles } from "lucide-react";

interface BrandDirectoryViewProps {
  initialBrands: Brand[];
}

export function BrandDirectoryView({ initialBrands }: BrandDirectoryViewProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedCountry, setSelectedCountry] = useState<string>("All");

  const countries = useMemo(() => {
    const list = new Set<string>();
    initialBrands.forEach((b) => {
      if (b.countryOfOrigin) list.add(b.countryOfOrigin);
    });
    return ["All", ...Array.from(list).sort()];
  }, [initialBrands]);

  const filteredBrands = useMemo(() => {
    return initialBrands.filter((brand) => {
      const matchesSearch =
        brand.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
        brand.description?.toLowerCase().includes(searchQuery.toLowerCase());
      const matchesCountry =
        selectedCountry === "All" || brand.countryOfOrigin === selectedCountry;
      return matchesSearch && matchesCountry;
    });
  }, [initialBrands, searchQuery, selectedCountry]);

  return (
    <div className="space-y-10">
      {/* Header Banner */}
      <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-3xl p-8 sm:p-12 relative overflow-hidden shadow-xs">
        <div className="max-w-2xl space-y-4">
          <div className="inline-flex items-center gap-2 px-3.5 py-1 bg-white border border-[#E8E4DC] rounded-full text-xs font-mono text-[#967046]">
            <Sparkles className="w-3.5 h-3.5" />
            Global Sizing Intelligence Database
          </div>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#141413] tracking-tight">
            Brand Sizing Directory
          </h1>
          <p className="text-sm sm:text-base text-[#5C574F] leading-relaxed">
            Explore dimensional standards, actual garment specifications, and verified sizing metrics across premier global fashion retailers.
          </p>
        </div>

        {/* Search & Country Filter Bar */}
        <div className="pt-8 flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A857B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search brands by name, aesthetic, or tailoring profile..."
              className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#DDD6C8] bg-white text-xs text-[#141413] placeholder-[#8A857B] focus:outline-hidden focus:border-[#141413] shadow-xs"
            />
          </div>

          <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
            {countries.map((c) => (
              <button
                key={c}
                type="button"
                onClick={() => setSelectedCountry(c)}
                className={`px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                  selectedCountry === c
                    ? "bg-[#141413] text-white"
                    : "bg-white border border-[#E8E4DC] text-[#5C574F] hover:bg-[#F2EFE9]"
                }`}
              >
                {c}
              </button>
            ))}
          </div>
        </div>
      </div>

      {/* Brand Grid */}
      <div className="space-y-4">
        <div className="flex items-center justify-between text-xs text-[#78716C] px-1">
          <span>Showing {filteredBrands.length} fashion brands</span>
          <span className="font-mono text-[11px]">Independent Sizing Database</span>
        </div>

        {filteredBrands.length === 0 ? (
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-12 text-center space-y-3">
            <p className="text-sm font-serif font-bold text-[#141413]">
              No brands matching your search criteria
            </p>
            <p className="text-xs text-[#78716C]">
              Try adjusting your keyword filter or select &quot;All&quot; countries.
            </p>
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filteredBrands.map((brand) => (
              <div
                key={brand.id}
                className="bg-white border border-[#E8E4DC] rounded-2xl p-6 shadow-xs hover:shadow-md transition-all hover:border-[#141413] flex flex-col justify-between group"
              >
                <div className="space-y-4">
                  {/* Brand Top Row */}
                  <div className="flex items-start justify-between gap-3">
                    <div>
                      <h2 className="text-xl font-serif font-bold text-[#141413] group-hover:text-[#967046] transition-colors">
                        {brand.name}
                      </h2>
                      {brand.countryOfOrigin && (
                        <div className="flex items-center gap-1.5 text-xs text-[#78716C] mt-0.5">
                          <Globe className="w-3 h-3 text-[#967046]" />
                          <span>{brand.countryOfOrigin}</span>
                        </div>
                      )}
                    </div>

                    <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-[10px] font-mono font-bold uppercase tracking-wider text-[#967046]">
                      Active Catalog
                    </span>
                  </div>

                  {/* Brand Description */}
                  <p className="text-xs text-[#5C574F] leading-relaxed line-clamp-3">
                    {brand.description || "Contemporary apparel brand with standardized international sizing."}
                  </p>

                  {/* Sizing Stats */}
                  <div className="pt-3 border-t border-[#F0ECE1] grid grid-cols-2 gap-2 text-[11px]">
                    <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC]/70">
                      <span className="text-[#8A857B] block text-[10px] uppercase">Verified Specs</span>
                      <span className="font-mono font-bold text-[#2E7D32]">
                        {brand.verifiedProductCount ?? 0} Garments
                      </span>
                    </div>
                    <div className="p-2.5 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC]/70">
                      <span className="text-[#8A857B] block text-[10px] uppercase">Total Catalog</span>
                      <span className="font-mono font-bold text-[#141413]">
                        {brand.productCount ?? 0} Styles
                      </span>
                    </div>
                  </div>
                </div>

                {/* Footer Link */}
                <div className="pt-6 mt-6 border-t border-[#F0ECE1] flex items-center justify-between">
                  <div className="flex items-center gap-1.5 text-[11px] text-[#78716C]">
                    <ShieldCheck className="w-3.5 h-3.5 text-[#2E7D32]" />
                    <span>Independent Specs</span>
                  </div>

                  <Link
                    href={`/brands/${brand.slug}`}
                    className="inline-flex items-center gap-1 text-xs font-semibold text-[#141413] group-hover:text-[#967046] transition-colors"
                  >
                    <span>View Sizing</span>
                    <ArrowRight className="w-3.5 h-3.5 group-hover:translate-x-0.5 transition-transform" />
                  </Link>
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Editorial Disclaimer Footer */}
      <div className="p-5 bg-white border border-[#E8E4DC] rounded-2xl text-xs text-[#78716C] leading-relaxed">
        <p>
          <strong className="text-[#141413]">Legal &amp; Trademark Notice:</strong> All brand names, logos, and trademarks displayed in the FITLY Brand Sizing Directory are the property of their respective owners. Their inclusion does not imply affiliation, sponsorship, or official brand partnership. Sizing data is cataloged solely for comparative fit evaluation purposes under fair use.
        </p>
      </div>
    </div>
  );
}
