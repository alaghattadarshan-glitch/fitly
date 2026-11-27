"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Brand, ClothingCategory, Product, MeasurementUnit } from "@/types";
import { MEASUREMENT_TYPE_LABELS } from "@/lib/sizing/constants";
import {
  ArrowLeft,
  Globe,
  ShieldCheck,
  ExternalLink,
  Search,
  CheckCircle2,
  Clock,
  Layers,
  Sparkles,
} from "lucide-react";
import { ProductRecommendationCard } from "@/components/recommendations/ProductRecommendationCard";

interface BrandDetailViewProps {
  brand: Brand;
  categories: ClothingCategory[];
  products: Product[];
  isAuthenticated?: boolean;
  userFitPreference?: string | null;
}

export function BrandDetailView({
  brand,
  categories,
  products,
  isAuthenticated = false,
  userFitPreference = null,
}: BrandDetailViewProps) {
  const [selectedCategorySlug, setSelectedCategorySlug] = useState<string>("All");
  const [searchQuery, setSearchQuery] = useState("");
  const [unit, setUnit] = useState<MeasurementUnit>("cm");

  // Active categories present in products
  const categoryFilters = useMemo(() => {
    return ["All", ...categories.map((c) => c.name)];
  }, [categories]);

  const filteredProducts = useMemo(() => {
    return products.filter((prod) => {
      const matchesCategory =
        selectedCategorySlug === "All" ||
        prod.category?.name === selectedCategorySlug ||
        categories.find((c) => c.id === prod.categoryId)?.name === selectedCategorySlug;

      const matchesSearch =
        prod.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (prod.productCode && prod.productCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (prod.fitType && prod.fitType.toLowerCase().includes(searchQuery.toLowerCase()));

      return matchesCategory && matchesSearch;
    });
  }, [products, selectedCategorySlug, searchQuery, categories]);

  const verifiedCount = products.filter((p) => p.verificationStatus === "verified").length;

  return (
    <div className="space-y-10 animate-in fade-in duration-300">
      {/* Back Breadcrumb */}
      <div className="flex items-center justify-between pb-4 border-b border-[#E8E4DC]">
        <Link
          href="/brands"
          className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C574F] hover:text-[#141413] transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to All Brands</span>
        </Link>

        {/* Global Unit Switcher */}
        <div className="inline-flex rounded-full bg-[#FAF8F5] border border-[#E8E4DC] p-0.5 text-xs font-medium">
          <button
            type="button"
            onClick={() => setUnit("cm")}
            className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
              unit === "cm"
                ? "bg-[#141413] text-white shadow-xs font-semibold"
                : "text-[#78716C] hover:text-[#141413]"
            }`}
          >
            Metric (cm)
          </button>
          <button
            type="button"
            onClick={() => setUnit("in")}
            className={`px-3 py-1 rounded-full transition-colors cursor-pointer ${
              unit === "in"
                ? "bg-[#141413] text-white shadow-xs font-semibold"
                : "text-[#78716C] hover:text-[#141413]"
            }`}
          >
            Imperial (in)
          </button>
        </div>
      </div>

      {/* Brand Hero Card */}
      <div className="bg-white border border-[#E8E4DC] rounded-3xl p-8 sm:p-10 shadow-xs space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-6">
          <div className="space-y-3 max-w-2xl">
            <div className="flex flex-wrap items-center gap-2">
              <span className="px-3 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-xs font-mono font-bold text-[#967046]">
                Brand Sizing Profile
              </span>
              {brand.countryOfOrigin && (
                <span className="px-3 py-0.5 rounded-full bg-white border border-[#E8E4DC] text-xs text-[#5C574F] flex items-center gap-1.5">
                  <Globe className="w-3.5 h-3.5 text-[#967046]" />
                  <span>{brand.countryOfOrigin}</span>
                </span>
              )}
            </div>

            <h1 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413]">
              {brand.name}
            </h1>

            <p className="text-sm text-[#5C574F] leading-relaxed">
              {brand.description ||
                "Standardized sizing specifications and garment measurement tables cataloged for universal fit comparison."}
            </p>
          </div>

          <div className="flex flex-col gap-3 shrink-0">
            {brand.websiteUrl && (
              <a
                href={brand.websiteUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="px-5 py-2.5 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-xs font-semibold text-[#141413] hover:bg-[#F2EFE9] transition-colors flex items-center gap-2"
              >
                <span>Visit Official Store</span>
                <ExternalLink className="w-3.5 h-3.5 text-[#78716C]" />
              </a>
            )}

            <div className="p-3 bg-[#FAF8F5] rounded-2xl border border-[#E8E4DC]/80 text-center">
              <span className="text-[10px] uppercase text-[#8A857B] block font-semibold">
                Verified Coverage
              </span>
              <span className="font-mono font-bold text-sm text-[#2E7D32]">
                {verifiedCount} Verified Garments
              </span>
            </div>
          </div>
        </div>

        {/* Categories Pills & Search Filter */}
        <div className="pt-6 border-t border-[#F0ECE1] space-y-4">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A857B]" />
              <input
                type="text"
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                placeholder={`Search ${brand.name} garments by name, fit, or product code...`}
                className="w-full pl-10 pr-4 py-2.5 rounded-full border border-[#DDD6C8] bg-white text-xs text-[#141413] placeholder-[#8A857B] focus:outline-hidden focus:border-[#141413]"
              />
            </div>

            <div className="flex items-center gap-1.5 overflow-x-auto pb-1 sm:pb-0 scrollbar-none">
              {categoryFilters.map((catName) => (
                <button
                  key={catName}
                  type="button"
                  onClick={() => setSelectedCategorySlug(catName)}
                  className={`px-3.5 py-2 rounded-full text-xs font-medium whitespace-nowrap transition-colors cursor-pointer ${
                    selectedCategorySlug === catName
                      ? "bg-[#141413] text-white"
                      : "bg-[#FAF8F5] border border-[#E8E4DC] text-[#5C574F] hover:bg-[#F2EFE9]"
                  }`}
                >
                  {catName}
                </button>
              ))}
            </div>
          </div>
        </div>
      </div>

      {/* Product Catalog List */}
      <div className="space-y-6">
        <div className="flex items-center justify-between text-xs text-[#78716C] px-1">
          <span>
            {filteredProducts.length} {filteredProducts.length === 1 ? "Garment" : "Garments"} cataloged for {brand.name}
          </span>
          <span className="font-mono text-[11px]">Unit: {unit.toUpperCase()}</span>
        </div>

        {filteredProducts.length === 0 ? (
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-12 text-center space-y-4">
            <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] flex items-center justify-center mx-auto text-xl">
              📐
            </div>
            <div className="space-y-1 max-w-md mx-auto">
              <h3 className="text-base font-serif font-bold text-[#141413]">
                No Verified Specifications Found
              </h3>
              <p className="text-xs text-[#78716C] leading-relaxed">
                Garment measurements for this category are currently pending physical tailor verification or manufacturer ingestion.
              </p>
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {filteredProducts.map((product) => {
              const isVerified = product.verificationStatus === "verified";

              return (
                <div
                  key={product.id}
                  className="bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-8 shadow-xs space-y-6"
                >
                  {/* Product Header */}
                  <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                    <div className="space-y-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-[10px] font-mono font-bold uppercase text-[#967046]">
                          {product.category?.name || "Apparel"}
                        </span>
                        {product.fitType && (
                          <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E8E4DC] text-[10px] font-semibold text-[#5C574F]">
                            {product.fitType} Fit
                          </span>
                        )}
                        {product.stretchLevel && (
                          <span className="px-2.5 py-0.5 rounded-full bg-white border border-[#E8E4DC] text-[10px] font-semibold text-[#5C574F]">
                            Stretch: {product.stretchLevel}
                          </span>
                        )}
                      </div>

                      <h2 className="text-xl font-serif font-bold text-[#141413]">
                        {product.productName}
                      </h2>

                      {product.productDescription && (
                        <p className="text-xs text-[#5C574F] leading-relaxed max-w-2xl pt-1">
                          {product.productDescription}
                        </p>
                      )}
                    </div>

                    {/* Verification Status Badge */}
                    <div className="flex flex-col sm:items-end gap-1.5 shrink-0">
                      <div
                        className={`inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-mono font-bold uppercase border ${
                          isVerified
                            ? "bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]"
                            : product.verificationStatus === "pending_review"
                            ? "bg-[#FFF8E1] text-[#B78103] border-[#FFE082]"
                            : "bg-[#FAF8F5] text-[#78716C] border-[#E8E4DC]"
                        }`}
                      >
                        {isVerified ? (
                          <CheckCircle2 className="w-3.5 h-3.5" />
                        ) : (
                          <Clock className="w-3.5 h-3.5" />
                        )}
                        <span>{product.verificationStatus.replace(/_/g, " ")}</span>
                      </div>

                      {product.dataSource && (
                        <span className="text-[10px] text-[#8A857B]">
                          Source: {product.dataSource}
                        </span>
                      )}
                    </div>
                  </div>

                  {/* Sizing & Measurements Matrix */}
                  <div className="space-y-3 pt-2">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-serif font-bold text-[#141413] flex items-center gap-1.5">
                        <Layers className="w-3.5 h-3.5 text-[#967046]" />
                        <span>Garment Measurement Specifications</span>
                      </span>

                      <span className="text-[11px] text-[#78716C] italic">
                        Values in {unit === "cm" ? "centimeters" : "inches"}
                      </span>
                    </div>

                    {/* Table View */}
                    <div className="overflow-x-auto border border-[#E8E4DC] rounded-xl">
                      <table className="w-full text-left border-collapse text-xs">
                        <thead>
                          <tr className="bg-[#FAF8F5] border-b border-[#E8E4DC] text-[#78716C] text-[11px]">
                            <th className="py-2.5 px-4 font-semibold">Size</th>
                            <th className="py-2.5 px-4 font-semibold">Measurement Type</th>
                            <th className="py-2.5 px-4 font-semibold">Chest</th>
                            <th className="py-2.5 px-4 font-semibold">Waist</th>
                            <th className="py-2.5 px-4 font-semibold">Hips</th>
                            <th className="py-2.5 px-4 font-semibold">Shoulders</th>
                            <th className="py-2.5 px-4 font-semibold">Length</th>
                            <th className="py-2.5 px-4 font-semibold">Sleeve</th>
                            <th className="py-2.5 px-4 font-semibold">Inseam</th>
                          </tr>
                        </thead>
                        <tbody className="divide-y divide-[#F0ECE1] bg-white font-mono">
                          {product.sizes && product.sizes.length > 0 ? (
                            product.sizes.map((sz) => {
                              const m = sz.measurements;
                              const formatVal = (cmVal: number | null | undefined) => {
                                if (cmVal === null || cmVal === undefined) return "—";
                                if (unit === "in") {
                                  return (cmVal / 2.54).toFixed(1);
                                }
                                return cmVal.toFixed(1);
                              };

                              const mType = m?.measurementType || "garment_circumference";
                              const typeInfo = MEASUREMENT_TYPE_LABELS[mType];

                              return (
                                <tr key={sz.id} className="hover:bg-[#FAF8F5]/50 transition-colors">
                                  <td className="py-3 px-4 font-bold text-[#141413]">
                                    {sz.sizeLabel}
                                  </td>
                                  <td className="py-3 px-4 text-[11px] font-sans text-[#78716C]">
                                    <span
                                      title={typeInfo?.explanation}
                                      className="px-2 py-0.5 rounded-md bg-[#FAF8F5] border border-[#E8E4DC] whitespace-nowrap"
                                    >
                                      {typeInfo?.title || mType}
                                    </span>
                                  </td>
                                  <td className="py-3 px-4 text-[#141413]">{formatVal(m?.chestCm)}</td>
                                  <td className="py-3 px-4 text-[#141413]">{formatVal(m?.waistCm)}</td>
                                  <td className="py-3 px-4 text-[#141413]">{formatVal(m?.hipCm)}</td>
                                  <td className="py-3 px-4 text-[#141413]">{formatVal(m?.shoulderWidthCm)}</td>
                                  <td className="py-3 px-4 text-[#141413]">{formatVal(m?.garmentLengthCm)}</td>
                                  <td className="py-3 px-4 text-[#141413]">{formatVal(m?.sleeveLengthCm)}</td>
                                  <td className="py-3 px-4 text-[#141413]">{formatVal(m?.inseamCm)}</td>
                                </tr>
                              );
                            })
                          ) : (
                            <tr>
                              <td colSpan={9} className="py-4 px-4 text-center text-[#78716C] font-sans text-xs">
                                No size dimensions recorded for this garment yet.
                              </td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Data Source Provenance Card */}
                    {product.dataSources && product.dataSources.length > 0 && (
                      <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC] text-[11px] text-[#78716C] flex flex-wrap items-center justify-between gap-2">
                        <div className="flex items-center gap-1.5">
                          <ShieldCheck className="w-3.5 h-3.5 text-[#2E7D32]" />
                          <span>
                            Sizing Provenance: <strong>{product.dataSources[0].sourceName}</strong> ({product.dataSources[0].sourceType})
                          </span>
                        </div>
                        {product.dataSources[0].lastVerifiedAt && (
                          <span>
                            Last Verified: {new Date(product.dataSources[0].lastVerifiedAt).toLocaleDateString()}
                          </span>
                        )}
                      </div>
                    )}
                  </div>

                  {/* FITLY Size Recommendation */}
                  <div className="pt-2 border-t border-[#F0ECE1]">
                    <ProductRecommendationCard
                      product={product}
                      brandName={brand.name}
                      isAuthenticated={isAuthenticated}
                      userFitPreference={userFitPreference}
                    />
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </div>

      {/* CTA Box */}
      <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-3xl p-8 sm:p-10 text-center space-y-4">
        <div className="w-10 h-10 rounded-full bg-white border border-[#E8E4DC] flex items-center justify-center mx-auto text-[#967046]">
          <Sparkles className="w-5 h-5" />
        </div>
        <div className="max-w-md mx-auto space-y-1">
          <h3 className="text-xl font-serif font-bold text-[#141413]">
            Know exactly how these garments fit you
          </h3>
          <p className="text-xs text-[#78716C] leading-relaxed">
            Record your body measurements once to automatically compare against these verified garment specifications.
          </p>
        </div>
        <div className="pt-2 flex justify-center gap-3">
          <Link
            href="/dashboard/body-profile"
            className="px-6 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors"
          >
            Open My Fit Profile
          </Link>
          <Link
            href="/dashboard/body-profile/edit"
            className="px-6 py-2.5 rounded-full border border-[#DDD6C8] text-xs font-semibold text-[#5C574F] hover:bg-white transition-colors"
          >
            Update Body Measurements
          </Link>
        </div>
      </div>
    </div>
  );
}
