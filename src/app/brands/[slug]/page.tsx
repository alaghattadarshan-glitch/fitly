import React from "react";
import { Metadata } from "next";
import { notFound } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { SEED_BRANDS, SEED_CATEGORIES, DEMO_PRODUCTS } from "@/lib/sizing/constants";
import { Brand, Product, ClothingCategory, GarmentSize, GarmentMeasurement, SizingDataSource } from "@/types";
import { Database } from "@/lib/supabase/types";
import { BrandDetailView } from "@/components/brands/BrandDetailView";

interface BrandPageProps {
  params: Promise<{ slug: string }>;
}

export function generateStaticParams() {
  return SEED_BRANDS.map((b) => ({ slug: b.slug }));
}

export async function generateMetadata({ params }: BrandPageProps): Promise<Metadata> {
  const { slug } = await params;
  const brand = SEED_BRANDS.find((b) => b.slug === slug);
  return {
    title: brand ? `${brand.name} Garment Sizing Specifications — FITLY` : "Brand Sizing Profile — FITLY",
    description: brand
      ? `Explore verified actual garment measurements and size charts for ${brand.name}.`
      : "Detailed fashion brand sizing intelligence.",
  };
}

export default async function BrandSlugPage({ params }: BrandPageProps) {
  const { slug } = await params;

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let brand: Brand | null = null;
  let categories: ClothingCategory[] = SEED_CATEGORIES;
  let products: Product[] = [];
  let isAuthenticated = false;
  let userFitPreference: string | null = null;

  if (isConfigured) {
    try {
      const supabase = await createClient();

      // Fetch auth state for recommendation functionality
      const { data: { user } } = await supabase.auth.getUser();
      isAuthenticated = Boolean(user);
      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("fit_preferences")
          .eq("id", user.id)
          .maybeSingle();
        userFitPreference = profile?.fit_preferences?.[0] ?? null;
      }

      const { data: dbBrand } = await supabase
        .from("brands")
        .select("*")
        .eq("slug", slug)
        .maybeSingle();

      if (dbBrand) {
        brand = {
          id: dbBrand.id,
          name: dbBrand.name,
          slug: dbBrand.slug,
          websiteUrl: dbBrand.website_url,
          logoUrl: dbBrand.logo_url,
          countryOfOrigin: dbBrand.country_of_origin,
          description: dbBrand.description,
          isActive: dbBrand.is_active,
          createdAt: dbBrand.created_at,
          updatedAt: dbBrand.updated_at,
        };

        // Fetch categories
        const { data: dbCats } = await supabase.from("clothing_categories").select("*");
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

        // Fetch products for this brand
        const { data: dbProds } = await supabase
          .from("products")
          .select(`
            *,
            clothing_categories (*),
            garment_sizes (*, garment_measurements (*)),
            sizing_data_sources (*)
          `)
          .eq("brand_id", dbBrand.id)
          .eq("is_active", true);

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
      }
    } catch {
      // Fallback below
    }
  }

  // Fallback / Demonstration data
  if (!brand) {
    brand = SEED_BRANDS.find((b) => b.slug === slug) || null;
    if (brand) {
      products = DEMO_PRODUCTS.filter((p) => p.brandId === brand!.id);
    }
  }

  if (!brand) {
    notFound();
  }

  return (
    <main className="min-h-screen bg-[#FAF8F5] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-7xl mx-auto">
        <BrandDetailView brand={brand} categories={categories} products={products} isAuthenticated={isAuthenticated} userFitPreference={userFitPreference} />
      </div>
    </main>
  );
}
