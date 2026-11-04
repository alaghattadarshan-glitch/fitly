import React from "react";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SEED_BRANDS, SEED_CATEGORIES, DEMO_PRODUCTS } from "@/lib/sizing/constants";
import { Brand, ClothingCategory, Product, GarmentSize, GarmentMeasurement, SizingDataSource } from "@/types";
import { Database } from "@/lib/supabase/types";
import { AdminProductsListView } from "@/components/admin/AdminProductsListView";

export const metadata: Metadata = {
  title: "Products & Sizing Matrix — FITLY Admin",
  description: "Browse, filter, and verify garment measurement specifications across brands.",
};

export default async function AdminProductsPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let brands: Brand[] = SEED_BRANDS;
  let categories: ClothingCategory[] = SEED_CATEGORIES;
  let products: Product[] = DEMO_PRODUCTS;

  if (isConfigured) {
    try {
      const supabase = await createClient();

      const [{ data: dbBrands }, { data: dbCats }, { data: dbProds }] = await Promise.all([
        supabase.from("brands").select("*").order("name", { ascending: true }),
        supabase.from("clothing_categories").select("*").order("name", { ascending: true }),
        supabase.from("products").select(`
          *,
          clothing_categories (*),
          garment_sizes (*, garment_measurements (*)),
          sizing_data_sources (*)
        `).order("created_at", { ascending: false }),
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

      if (dbProds && dbProds.length > 0) {
        products = dbProds.map((p) => {
          const cat = p.clothing_categories;
          const categoryObj: ClothingCategory | undefined = cat
            ? {
                id: cat.id,
                name: cat.name,
                slug: cat.slug,
                parentCategoryId: cat.parent_category_id,
                description: cat.description,
                createdAt: cat.created_at,
              }
            : undefined;

          const sizesList: GarmentSize[] = (p.garment_sizes || []).map((rawSize) => {
            const sz = rawSize as Database["public"]["Tables"]["garment_sizes"]["Row"] & {
              garment_measurements?: Database["public"]["Tables"]["garment_measurements"]["Row"] | Database["public"]["Tables"]["garment_measurements"]["Row"][];
            };
            const rawM = Array.isArray(sz.garment_measurements)
              ? sz.garment_measurements[0]
              : sz.garment_measurements;
            const measurementsObj: GarmentMeasurement | null = rawM
              ? {
                  id: rawM.id,
                  garmentSizeId: rawM.garment_size_id,
                  chestCm: rawM.chest_cm,
                  waistCm: rawM.waist_cm,
                  hipCm: rawM.hip_cm,
                  shoulderWidthCm: rawM.shoulder_width_cm,
                  garmentLengthCm: rawM.garment_length_cm,
                  sleeveLengthCm: rawM.sleeve_length_cm,
                  inseamCm: rawM.inseam_cm,
                  thighCm: rawM.thigh_cm,
                  riseCm: rawM.rise_cm,
                  neckCm: rawM.neck_cm,
                  measurementType: rawM.measurement_type,
                  measurementNotes: rawM.measurement_notes,
                  createdAt: rawM.created_at,
                  updatedAt: rawM.updated_at,
                }
              : null;

            return {
              id: sz.id,
              productId: sz.product_id,
              sizeLabel: sz.size_label,
              sizeSystem: sz.size_system,
              sortOrder: sz.sort_order,
              isAvailable: sz.is_available,
              createdAt: sz.created_at,
              measurements: measurementsObj,
            };
          });

          const dataSourcesList: SizingDataSource[] = (p.sizing_data_sources || []).map((rawDs) => {
            const ds = rawDs as Database["public"]["Tables"]["sizing_data_sources"]["Row"];
            return {
              id: ds.id,
              productId: ds.product_id,
              sourceName: ds.source_name,
              sourceUrl: ds.source_url,
              sourceType: ds.source_type,
              verificationStatus: ds.verification_status,
              collectedAt: ds.collected_at,
              lastVerifiedAt: ds.last_verified_at,
              notes: ds.notes,
              createdAt: ds.created_at,
            };
          });

          return {
            id: p.id,
            brandId: p.brand_id,
            categoryId: p.category_id,
            productName: p.product_name,
            productSlug: p.product_slug,
            productUrl: p.product_url,
            productImageUrl: p.product_image_url,
            productCode: p.product_code,
            genderCategory: p.gender_category,
            fitType: p.fit_type,
            fabricComposition: (p.fabric_composition as Record<string, number | string>) || {},
            stretchLevel: p.stretch_level,
            productDescription: p.product_description,
            dataSource: p.data_source,
            verificationStatus: p.verification_status,
            isActive: p.is_active,
            createdAt: p.created_at,
            updatedAt: p.updated_at,
            category: categoryObj,
            sizes: sizesList,
            dataSources: dataSourcesList,
          };
        });
      }
    } catch {
      // Fallback
    }
  }

  return (
    <AdminProductsListView
      initialProducts={products}
      brands={brands}
      categories={categories}
    />
  );
}
