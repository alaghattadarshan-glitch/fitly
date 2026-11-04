import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { DEMO_PRODUCTS, SEED_BRANDS, SEED_CATEGORIES } from "@/lib/sizing/constants";
import { Product, GarmentSize, GarmentMeasurement, SizingDataSource } from "@/types";
import { Database } from "@/lib/supabase/types";
import { AdminProductDetailView } from "@/components/admin/AdminProductDetailView";

interface AdminProductPageProps {
  params: Promise<{ id: string }>;
}

export function generateStaticParams() {
  return DEMO_PRODUCTS.map((p) => ({ id: p.id }));
}

export async function generateMetadata({ params }: AdminProductPageProps): Promise<Metadata> {
  const { id } = await params;
  return {
    title: `Product Specifications #${id.slice(0, 8)} — FITLY Admin`,
    description: "Inspect actual garment measurements, provenance, and verification audit logs.",
  };
}

export default async function AdminProductPage({ params }: AdminProductPageProps) {
  const { id } = await params;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let product: Product | null = null;

  if (isConfigured) {
    try {
      const supabase = await createClient();
      const { data: dbProd } = await supabase
        .from("products")
        .select(`
          *,
          brands (*),
          clothing_categories (*),
          garment_sizes (*, garment_measurements (*)),
          sizing_data_sources (*)
        `)
        .eq("id", id)
        .maybeSingle();

      if (dbProd) {
        const sizesList: GarmentSize[] = (dbProd.garment_sizes || []).map((rawSize) => {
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

        const dataSourcesList: SizingDataSource[] = (dbProd.sizing_data_sources || []).map((rawDs) => {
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

        product = {
          id: dbProd.id,
          brandId: dbProd.brand_id,
          categoryId: dbProd.category_id,
          productName: dbProd.product_name,
          productSlug: dbProd.product_slug,
          productUrl: dbProd.product_url,
          productImageUrl: dbProd.product_image_url,
          productCode: dbProd.product_code,
          genderCategory: dbProd.gender_category,
          fitType: dbProd.fit_type,
          fabricComposition: (dbProd.fabric_composition as Record<string, number | string>) || {},
          stretchLevel: dbProd.stretch_level,
          productDescription: dbProd.product_description,
          dataSource: dbProd.data_source,
          verificationStatus: dbProd.verification_status,
          isActive: dbProd.is_active,
          createdAt: dbProd.created_at,
          updatedAt: dbProd.updated_at,
          brand: dbProd.brands
            ? {
                id: dbProd.brands.id,
                name: dbProd.brands.name,
                slug: dbProd.brands.slug,
                websiteUrl: dbProd.brands.website_url,
                logoUrl: dbProd.brands.logo_url,
                countryOfOrigin: dbProd.brands.country_of_origin,
                description: dbProd.brands.description,
                isActive: dbProd.brands.is_active,
                createdAt: dbProd.brands.created_at,
                updatedAt: dbProd.brands.updated_at,
              }
            : undefined,
          category: dbProd.clothing_categories
            ? {
                id: dbProd.clothing_categories.id,
                name: dbProd.clothing_categories.name,
                slug: dbProd.clothing_categories.slug,
                parentCategoryId: dbProd.clothing_categories.parent_category_id,
                description: dbProd.clothing_categories.description,
                createdAt: dbProd.clothing_categories.created_at,
              }
            : undefined,
          sizes: sizesList,
          dataSources: dataSourcesList,
        };
      }
    } catch {
      // fallback
    }
  }

  if (!product) {
    product = DEMO_PRODUCTS.find((p) => p.id === id) || null;
    if (product) {
      product.brand = SEED_BRANDS.find((b) => b.id === product!.brandId);
      product.category = SEED_CATEGORIES.find((c) => c.id === product!.categoryId);
    }
  }

  if (!product) {
    notFound();
  }

  return <AdminProductDetailView product={product} />;
}
