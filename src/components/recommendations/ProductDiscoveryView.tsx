"use client";

/**
 * ProductDiscoveryView
 *
 * Searchable, filterable product catalogue for the /recommend page.
 * Only shows verified active products. No fabricated data.
 */

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Search, Filter, CheckCircle2, Layers, ArrowRight } from "lucide-react";
import { Product, Brand, ClothingCategory } from "@/types";
import { ProductRecommendationCard } from "@/components/recommendations/ProductRecommendationCard";

interface ProductDiscoveryViewProps {
  products: Product[];
  brands: Brand[];
  categories: ClothingCategory[];
  isAuthenticated: boolean;
  userFitPreference?: string | null;
}

export function ProductDiscoveryView({
  products,
  brands,
  categories,
  isAuthenticated,
  userFitPreference,
}: ProductDiscoveryViewProps) {
  const [search, setSearch] = useState("");
  const [selectedBrandId, setSelectedBrandId] = useState<string>("all");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("all");
  const [selectedFitType, setSelectedFitType] = useState<string>("all");
  const [verifiedOnly, setVerifiedOnly] = useState(true);

  const filtered = useMemo(() => {
    return products.filter((p) => {
      const matchBrand = selectedBrandId === "all" || p.brandId === selectedBrandId;
      const matchCat = selectedCategoryId === "all" || p.categoryId === selectedCategoryId;
      const matchFit = selectedFitType === "all" || p.fitType === selectedFitType;
      const matchVerified = !verifiedOnly || p.verificationStatus === "verified";
      const matchSearch =
        !search ||
        p.productName.toLowerCase().includes(search.toLowerCase()) ||
        (p.productCode ?? "").toLowerCase().includes(search.toLowerCase()) ||
        (p.brand?.name ?? "").toLowerCase().includes(search.toLowerCase());
      return matchBrand && matchCat && matchFit && matchVerified && matchSearch;
    });
  }, [products, selectedBrandId, selectedCategoryId, selectedFitType, verifiedOnly, search]);

  const brandMap = useMemo(
    () => Object.fromEntries(brands.map((b) => [b.id, b])),
    [brands]
  );

  const FIT_TYPES = ["Slim", "Regular", "Relaxed", "Oversized", "Athletic", "Tailored"];

  return (
    <div className="space-y-6">
      {/* Filters */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-4 space-y-4">
        {/* Search */}
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[#B3ACA1]" />
          <input
            type="text"
            placeholder="Search products, brands, codes…"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="w-full pl-9 pr-4 py-2.5 text-sm border border-[#E8E3D9] rounded-lg bg-[#FAF8F5] text-[#141413] placeholder:text-[#B3ACA1] focus:outline-none focus:border-[#141413] transition-colors"
          />
        </div>

        {/* Filter chips row */}
        <div className="flex flex-wrap gap-2">
          <div className="flex items-center gap-1 text-xs text-[#66615A]">
            <Filter className="w-3.5 h-3.5" />
            <span className="font-semibold">Filter:</span>
          </div>

          {/* Brand filter */}
          <select
            value={selectedBrandId}
            onChange={(e) => setSelectedBrandId(e.target.value)}
            className="text-xs border border-[#E8E3D9] rounded-lg px-2.5 py-1.5 bg-white text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
          >
            <option value="all">All Brands</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>{b.name}</option>
            ))}
          </select>

          {/* Category filter */}
          <select
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
            className="text-xs border border-[#E8E3D9] rounded-lg px-2.5 py-1.5 bg-white text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
          >
            <option value="all">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>{c.name}</option>
            ))}
          </select>

          {/* Fit type filter */}
          <select
            value={selectedFitType}
            onChange={(e) => setSelectedFitType(e.target.value)}
            className="text-xs border border-[#E8E3D9] rounded-lg px-2.5 py-1.5 bg-white text-[#141413] focus:outline-none focus:border-[#141413] cursor-pointer"
          >
            <option value="all">All Fit Types</option>
            {FIT_TYPES.map((f) => (
              <option key={f} value={f}>{f}</option>
            ))}
          </select>

          {/* Verified toggle */}
          <button
            type="button"
            onClick={() => setVerifiedOnly(!verifiedOnly)}
            className={`flex items-center gap-1.5 text-xs px-2.5 py-1.5 rounded-lg border transition-colors cursor-pointer ${
              verifiedOnly
                ? "bg-emerald-50 border-emerald-200 text-emerald-700"
                : "bg-white border-[#E8E3D9] text-[#66615A]"
            }`}
          >
            <CheckCircle2 className="w-3.5 h-3.5" />
            Verified Only
          </button>
        </div>

        <p className="text-xs text-[#B3ACA1]">
          {filtered.length} product{filtered.length !== 1 ? "s" : ""} found
        </p>
      </div>

      {/* Results */}
      {filtered.length === 0 ? (
        <div className="text-center py-16 space-y-3">
          <Layers className="w-8 h-8 text-[#B3ACA1] mx-auto" />
          <p className="text-sm text-[#66615A]">No products match your filters.</p>
          <button
            type="button"
            onClick={() => {
              setSearch("");
              setSelectedBrandId("all");
              setSelectedCategoryId("all");
              setSelectedFitType("all");
              setVerifiedOnly(false);
            }}
            className="text-xs font-semibold text-[#141413] underline cursor-pointer"
          >
            Clear all filters
          </button>
        </div>
      ) : (
        <div className="space-y-4">
          {filtered.map((product) => {
            const brand = brandMap[product.brandId] ?? product.brand;
            return (
              <div key={product.id} className="space-y-2">
                {/* Product summary header */}
                <div className="flex items-start justify-between gap-2">
                  <div className="flex-1 min-w-0">
                    <p className="text-[10px] font-semibold text-[#967046] uppercase tracking-wider">
                      {brand?.name} · {product.category?.name}
                    </p>
                    <div className="flex items-center gap-2 mt-0.5">
                      <p className="text-sm font-bold text-[#141413] line-clamp-1">{product.productName}</p>
                      {product.verificationStatus === "verified" && (
                        <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                      )}
                    </div>
                    <div className="flex flex-wrap gap-1.5 mt-1">
                      {product.fitType && (
                        <span className="text-[10px] font-medium text-[#66615A] bg-[#EFECE5] px-2 py-0.5 rounded-full">
                          {product.fitType}
                        </span>
                      )}
                      {product.stretchLevel && product.stretchLevel !== "None" && (
                        <span className="text-[10px] font-medium text-blue-600 bg-blue-50 px-2 py-0.5 rounded-full">
                          {product.stretchLevel} stretch
                        </span>
                      )}
                    </div>
                  </div>
                  {brand && (
                    <Link
                      href={`/brands/${brand.slug}`}
                      className="shrink-0 text-[10px] font-semibold text-[#66615A] hover:text-[#141413] flex items-center gap-0.5 transition-colors"
                    >
                      Brand <ArrowRight className="w-3 h-3" />
                    </Link>
                  )}
                </div>

                {/* Recommendation card (expandable) */}
                <ProductRecommendationCard
                  product={product}
                  brandName={brand?.name ?? ""}
                  isAuthenticated={isAuthenticated}
                  userFitPreference={userFitPreference}
                />
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

