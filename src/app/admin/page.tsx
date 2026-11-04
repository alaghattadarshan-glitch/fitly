import React from "react";
import Link from "next/link";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SEED_BRANDS, SEED_CATEGORIES, DEMO_PRODUCTS } from "@/lib/sizing/constants";
import {
  Tag,
  FolderTree,
  Layers,
  ShieldCheck,
  Clock,
  PlusCircle,
  Upload,
  ArrowRight,
  Database,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Intelligence Console — FITLY Admin",
  description: "Administrative sizing database overview, verification queues, and catalog health.",
};

export default async function AdminDashboardPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let brandCount = SEED_BRANDS.length;
  let categoryCount = SEED_CATEGORIES.length;
  let productCount = DEMO_PRODUCTS.length;
  let verifiedCount = DEMO_PRODUCTS.filter((p) => p.verificationStatus === "verified").length;
  let pendingCount = DEMO_PRODUCTS.filter((p) => p.verificationStatus === "pending_review").length;

  if (isConfigured) {
    try {
      const supabase = await createClient();

      const [{ count: bCount }, { count: cCount }, { data: prods }] = await Promise.all([
        supabase.from("brands").select("*", { count: "exact", head: true }),
        supabase.from("clothing_categories").select("*", { count: "exact", head: true }),
        supabase.from("products").select("verification_status"),
      ]);

      if (bCount !== null) brandCount = bCount;
      if (cCount !== null) categoryCount = cCount;
      if (prods) {
        productCount = prods.length;
        verifiedCount = prods.filter((p) => p.verification_status === "verified").length;
        pendingCount = prods.filter((p) => p.verification_status === "pending_review").length;
      }
    } catch {
      // Use fallback
    }
  }

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Welcome & Overview Header */}
      <div className="bg-white border border-[#E8E4DC] rounded-3xl p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FAF8F5] border border-[#E8E4DC] rounded-full text-xs font-mono text-[#967046]">
            Database Governance Console
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
            Brand Sizing Intelligence
          </h1>
          <p className="text-xs sm:text-sm text-[#78716C] max-w-xl leading-relaxed">
            Manage brands, garment categories, tech pack specifications, and data verification workflows for the universal fit recommendation engine.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <Link
            href="/admin/products/new"
            className="px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
          >
            <PlusCircle className="w-3.5 h-3.5" />
            <span>Enter Garment Specs</span>
          </Link>
          <Link
            href="/admin/products/new?tab=import"
            className="px-5 py-2.5 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-xs font-semibold text-[#141413] hover:bg-[#EFECE5] transition-colors flex items-center gap-1.5 cursor-pointer"
          >
            <Upload className="w-3.5 h-3.5 text-[#967046]" />
            <span>Batch Import</span>
          </Link>
        </div>
      </div>

      {/* KPI Metrics Grid */}
      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-[#78716C]">
            <span>Active Brands</span>
            <Tag className="w-4 h-4 text-[#967046]" />
          </div>
          <span className="font-mono font-bold text-2xl text-[#141413] block">
            {brandCount}
          </span>
          <span className="text-[10px] text-[#2E7D32] font-medium">100% Active in Directory</span>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-[#78716C]">
            <span>Categories</span>
            <FolderTree className="w-4 h-4 text-[#967046]" />
          </div>
          <span className="font-mono font-bold text-2xl text-[#141413] block">
            {categoryCount}
          </span>
          <span className="text-[10px] text-[#78716C]">Dimensional Rules Active</span>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-[#78716C]">
            <span>Catalog Styles</span>
            <Layers className="w-4 h-4 text-[#967046]" />
          </div>
          <span className="font-mono font-bold text-2xl text-[#141413] block">
            {productCount}
          </span>
          <span className="text-[10px] text-[#78716C]">Across All Brands</span>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs space-y-1">
          <div className="flex items-center justify-between text-xs text-[#78716C]">
            <span>Verified Specs</span>
            <ShieldCheck className="w-4 h-4 text-[#2E7D32]" />
          </div>
          <span className="font-mono font-bold text-2xl text-[#2E7D32] block">
            {verifiedCount}
          </span>
          <span className="text-[10px] text-[#2E7D32] font-medium">Production Recommendation Ready</span>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs space-y-1 col-span-2 lg:col-span-1">
          <div className="flex items-center justify-between text-xs text-[#78716C]">
            <span>Pending Audit</span>
            <Clock className="w-4 h-4 text-[#B78103]" />
          </div>
          <span className="font-mono font-bold text-2xl text-[#B78103] block">
            {pendingCount}
          </span>
          <span className="text-[10px] text-[#78716C]">Awaiting Review</span>
        </div>
      </div>

      {/* Main Governance Sections */}
      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
        {/* Left Column: Fast Action Cards */}
        <div className="lg:col-span-2 space-y-6">
          {/* Quick Management Hub */}
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 shadow-xs space-y-4">
            <h2 className="text-base font-serif font-bold text-[#141413] flex items-center justify-between">
              <span>Catalog Management Modules</span>
              <span className="text-[10px] font-mono text-[#78716C]">v5.0 Core</span>
            </h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
              <Link
                href="/admin/brands"
                className="p-4 rounded-xl border border-[#E8E4DC] hover:border-[#141413] bg-[#FAF8F5]/50 hover:bg-white transition-all space-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-serif font-bold text-[#141413] group-hover:text-[#967046] transition-colors">
                    Brand Registry
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#78716C] group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-[11px] text-[#78716C] leading-relaxed">
                  Register fashion houses, configure origins, and monitor sizing coverage.
                </p>
              </Link>

              <Link
                href="/admin/categories"
                className="p-4 rounded-xl border border-[#E8E4DC] hover:border-[#141413] bg-[#FAF8F5]/50 hover:bg-white transition-all space-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-serif font-bold text-[#141413] group-hover:text-[#967046] transition-colors">
                    Garment Categories
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#78716C] group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-[11px] text-[#78716C] leading-relaxed">
                  Configure required anatomical spans and measurement rules per apparel type.
                </p>
              </Link>

              <Link
                href="/admin/products"
                className="p-4 rounded-xl border border-[#E8E4DC] hover:border-[#141413] bg-[#FAF8F5]/50 hover:bg-white transition-all space-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-serif font-bold text-[#141413] group-hover:text-[#967046] transition-colors">
                    Products &amp; Sizing Matrix
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#78716C] group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-[11px] text-[#78716C] leading-relaxed">
                  Manage individual styles, stretch levels, fits, and multi-size specs.
                </p>
              </Link>

              <Link
                href="/admin/data-sources"
                className="p-4 rounded-xl border border-[#E8E4DC] hover:border-[#141413] bg-[#FAF8F5]/50 hover:bg-white transition-all space-y-1 group"
              >
                <div className="flex items-center justify-between">
                  <span className="text-xs font-serif font-bold text-[#141413] group-hover:text-[#967046] transition-colors">
                    Provenance Audit Log
                  </span>
                  <ArrowRight className="w-3.5 h-3.5 text-[#78716C] group-hover:translate-x-1 transition-transform" />
                </div>
                <p className="text-[11px] text-[#78716C] leading-relaxed">
                  Trace official charts, physical garment measures, and verification timestamps.
                </p>
              </Link>
            </div>
          </div>

          {/* Verification Protocol Banner */}
          <div className="p-5 bg-[#FAF8F5] border border-[#E8E4DC] rounded-2xl text-xs space-y-2">
            <div className="flex items-center gap-2 font-serif font-bold text-[#141413]">
              <ShieldCheck className="w-4 h-4 text-[#2E7D32]" />
              <span>Sizing Data Integrity Mandate</span>
            </div>
            <p className="text-[11px] text-[#5C574F] leading-relaxed">
              FITLY strictly prohibits the fabrication of artificial garment measurements. Only measurements cataloged with verified provenance (official brand tech pack or physical tailor measurement) are flagged as <strong className="text-[#2E7D32]">VERIFIED</strong> and eligible for production size recommendations.
            </p>
          </div>
        </div>

        {/* Right Column: Database Health & Instructions */}
        <div className="space-y-6">
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 shadow-xs space-y-4">
            <h3 className="text-sm font-serif font-bold text-[#141413] flex items-center gap-2">
              <Database className="w-4 h-4 text-[#967046]" />
              <span>Database Architecture</span>
            </h3>

            <div className="space-y-3 text-xs text-[#5C574F]">
              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC]/80 space-y-1">
                <span className="font-mono text-[10px] text-[#8A857B] block uppercase">Canonical Storage</span>
                <span className="font-semibold text-[#141413] block">Metric Centimeters (cm)</span>
                <p className="text-[10px] text-[#78716C]">
                  All garment widths, perimeters, and lengths are stored canonically in metric to prevent repeated rounding drift.
                </p>
              </div>

              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC]/80 space-y-1">
                <span className="font-mono text-[10px] text-[#8A857B] block uppercase">Security Definer</span>
                <span className="font-semibold text-[#141413] block">Row Level Security (RLS)</span>
                <p className="text-[10px] text-[#78716C]">
                  Public reads are limited strictly to verified active garments. All database writes require database-verified admin roles.
                </p>
              </div>

              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC]/80 space-y-1">
                <span className="font-mono text-[10px] text-[#8A857B] block uppercase">Measurement Types</span>
                <span className="font-semibold text-[#141413] block">Circumference vs Flat Width</span>
                <p className="text-[10px] text-[#78716C]">
                  Never conflate 360° perimeters with 2D seam-to-seam flat width measurements.
                </p>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
