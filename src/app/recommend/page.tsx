import React from "react";
import { Metadata } from "next";
import { createClient } from "@/lib/supabase/server";
import { SEED_BRANDS, SEED_CATEGORIES, DEMO_PRODUCTS } from "@/lib/sizing/constants";
import { Brand, Product, ClothingCategory, GarmentSize, GarmentMeasurement, SizingDataSource } from "@/types";
import { Database } from "@/lib/supabase/types";
import { ProductDiscoveryView } from "@/components/recommendations/ProductDiscoveryView";
import { Ruler, Search } from "lucide-react";

export const metadata: Metadata = {
  title: "Find Your Size — FITLY",
  description: "Search verified products and get an intelligent size recommendation based on your body measurements.",
};

export default async function RecommendPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let isAuthenticated = false;
  let userFitPreference: string | null = null;
  let brands: Brand[] = SEED_BRANDS;
  let categories: ClothingCategory[] = SEED_CATEGORIES;
  let products: Product[] = DEMO_PRODUCTS;

  if (isConfigured) {
    try {
      const supabase = await createClient();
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

      // Fetch verified active products
      const { data: dbProds } = await supabase
        .from("products")
        .select(`
          *,
          brands(*),
          clothing_categories(*),
          garment_sizes(*, garment_measurements(*)),
          sizing_data_sources(*)
        `)
        .eq("is_active", true)
        .eq("verification_status", "verified")
        .order("created_at", { ascending: false });

      if (dbProds && dbProds.length > 0) {
        products = dbProds.map((p) => mapDbProduct(p));
      }

      // Fetch brands and categories
      const [{ data: dbBrands }, { data: dbCats }] = await Promise.all([
        supabase.from("brands").select("*").eq("is_active", true).order("name"),
        supabase.from("clothing_categories").select("*").order("name"),
      ]);

      if (dbBrands && dbBrands.length > 0) {
        brands = dbBrands.map((b) => ({
          id: b.id, name: b.name, slug: b.slug,
          websiteUrl: b.website_url, logoUrl: b.logo_url,
          countryOfOrigin: b.country_of_origin, description: b.description,
          isActive: b.is_active, createdAt: b.created_at, updatedAt: b.updated_at,
        }));
      }

      if (dbCats && dbCats.length > 0) {
        categories = dbCats.map((c) => ({
          id: c.id, name: c.name, slug: c.slug,
          parentCategoryId: c.parent_category_id,
          description: c.description, createdAt: c.created_at,
        }));
      }
    } catch {
      // Fall through to demo data
    }
  }

  return (
    <main className="min-h-screen bg-[#FAF8F5] py-12 px-4 sm:px-6 lg:px-8">
      <div className="max-w-4xl mx-auto space-y-8">
        {/* Page Header */}
        <div className="space-y-3">
          <div className="flex items-center gap-3">
            <div className="w-9 h-9 rounded-xl bg-[#141413] flex items-center justify-center">
              <Ruler className="w-5 h-5 text-white" />
            </div>
            <div>
              <h1 className="text-2xl font-bold font-serif text-[#141413]">Find Your Size</h1>
              <p className="text-xs text-[#66615A]">
                Intelligent sizing based on verified garment measurements
              </p>
            </div>
          </div>

          <div className="flex items-start gap-2 bg-[#EFECE5] border border-[#E8E3D9] rounded-xl px-4 py-3">
            <Search className="w-4 h-4 text-[#66615A] shrink-0 mt-0.5" />
            <p className="text-xs text-[#66615A] leading-relaxed">
              Browse verified products below. Expand any product and select your fit preference
              to get a mathematically computed size recommendation from your saved body measurements.
              {!isAuthenticated && (
                <> <a href="/login" className="font-semibold text-[#141413] hover:underline">Sign in</a> to unlock personalised recommendations.</>
              )}
            </p>
          </div>
        </div>

        <ProductDiscoveryView
          products={products}
          brands={brands}
          categories={categories}
          isAuthenticated={isAuthenticated}
          userFitPreference={userFitPreference}
        />
      </div>
    </main>
  );
}

// ====================================================================
// DB row mapper (shared between this and other pages)
// ====================================================================
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function mapDbProduct(p: any): Product {
  const cat = p.clothing_categories;
  const brandObj = p.brands;

  const sizes: GarmentSize[] = (p.garment_sizes ?? []).map((rawSize: Database["public"]["Tables"]["garment_sizes"]["Row"] & { garment_measurements?: Database["public"]["Tables"]["garment_measurements"]["Row"] | Database["public"]["Tables"]["garment_measurements"]["Row"][] }) => {
    const rawM = Array.isArray(rawSize.garment_measurements)
      ? rawSize.garment_measurements[0]
      : rawSize.garment_measurements;
    const measurementsObj: GarmentMeasurement | null = rawM ? {
      id: rawM.id, garmentSizeId: rawM.garment_size_id,
      chestCm: rawM.chest_cm, waistCm: rawM.waist_cm, hipCm: rawM.hip_cm,
      shoulderWidthCm: rawM.shoulder_width_cm, garmentLengthCm: rawM.garment_length_cm,
      sleeveLengthCm: rawM.sleeve_length_cm, inseamCm: rawM.inseam_cm,
      thighCm: rawM.thigh_cm, riseCm: rawM.rise_cm, neckCm: rawM.neck_cm,
      measurementType: rawM.measurement_type, measurementNotes: rawM.measurement_notes,
      createdAt: rawM.created_at, updatedAt: rawM.updated_at,
    } : null;
    return {
      id: rawSize.id, productId: rawSize.product_id, sizeLabel: rawSize.size_label,
      sizeSystem: rawSize.size_system, sortOrder: rawSize.sort_order,
      isAvailable: rawSize.is_available, createdAt: rawSize.created_at,
      measurements: measurementsObj,
    };
  });

  const dataSources: SizingDataSource[] = (p.sizing_data_sources ?? []).map((ds: Database["public"]["Tables"]["sizing_data_sources"]["Row"]) => ({
    id: ds.id, productId: ds.product_id, sourceName: ds.source_name,
    sourceUrl: ds.source_url, sourceType: ds.source_type,
    verificationStatus: ds.verification_status, collectedAt: ds.collected_at,
    lastVerifiedAt: ds.last_verified_at, notes: ds.notes, createdAt: ds.created_at,
  }));

  return {
    id: p.id, brandId: p.brand_id, categoryId: p.category_id,
    productName: p.product_name, productSlug: p.product_slug,
    productUrl: p.product_url, productImageUrl: p.product_image_url,
    productCode: p.product_code, genderCategory: p.gender_category,
    fitType: p.fit_type, fabricComposition: (p.fabric_composition as Record<string, number | string>) ?? {},
    stretchLevel: p.stretch_level, productDescription: p.product_description,
    dataSource: p.data_source, verificationStatus: p.verification_status,
    isActive: p.is_active, createdAt: p.created_at, updatedAt: p.updated_at,
    brand: brandObj ? {
      id: brandObj.id, name: brandObj.name, slug: brandObj.slug,
      websiteUrl: brandObj.website_url, logoUrl: brandObj.logo_url,
      countryOfOrigin: brandObj.country_of_origin, description: brandObj.description,
      isActive: brandObj.is_active, createdAt: brandObj.created_at, updatedAt: brandObj.updated_at,
    } : undefined,
    category: cat ? {
      id: cat.id, name: cat.name, slug: cat.slug,
      parentCategoryId: cat.parent_category_id, description: cat.description,
      createdAt: cat.created_at,
    } : undefined,
    sizes,
    dataSources,
  };
}

