import React from "react";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SEED_BRANDS, SEED_CATEGORIES } from "@/lib/sizing/constants";
import { Brand, ClothingCategory } from "@/types";
import { AdminProductEntryView } from "@/components/admin/AdminProductEntryView";

export const metadata: Metadata = {
  title: "New Product Sizing Specification — FITLY Admin",
  description: "Enter actual garment measurements, fit classifications, and sizing provenance.",
};

interface NewProductPageProps {
  searchParams?: Promise<{ tab?: string }>;
}

export default async function AdminNewProductPage({ searchParams }: NewProductPageProps) {
  const resolvedSearchParams = searchParams ? await searchParams : {};
  const defaultTab = resolvedSearchParams.tab === "import" ? "import" : "manual";

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let brands: Brand[] = SEED_BRANDS;
  let categories: ClothingCategory[] = SEED_CATEGORIES;

  if (isConfigured) {
    try {
      const supabase = await createClient();
      const [{ data: dbBrands }, { data: dbCats }] = await Promise.all([
        supabase.from("brands").select("*").eq("is_active", true).order("name", { ascending: true }),
        supabase.from("clothing_categories").select("*").order("name", { ascending: true }),
      ]);

      if (dbBrands && dbBrands.length > 0) {
        brands = dbBrands.map((b) => ({
          id: b.id,
          name: b.name,
          slug: b.slug,
          websiteUrl: b.website_url,
          logoUrl: b.logo_url,
          countryOfOrigin: b.country_of_origin,
          description: b.description,
          isActive: b.is_active,
          createdAt: b.created_at,
          updatedAt: b.updated_at,
        }));
      }

      if (dbCats && dbCats.length > 0) {
        categories = dbCats.map((c) => ({
          id: c.id,
          name: c.name,
          slug: c.slug,
          parentCategoryId: c.parent_category_id,
          description: c.description,
          createdAt: c.created_at,
        }));
      }
    } catch {
      // Fallback to seeds
    }
  }

  return (
    <AdminProductEntryView
      brands={brands}
      categories={categories}
      defaultTab={defaultTab}
    />
  );
}
