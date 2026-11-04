"use server";

/**
 * Server Actions: Product Link Intelligence & Universal Product Import
 *
 * Handles:
 *  - URL submission and SSRF-safe analysis
 *  - Automatic product matching against verified catalog
 *  - Stage 6 recommendation engine invocation
 *  - History persistence with strict Row Level Security
 *  - Manual product fallback submission
 */

import { createClient } from "@/lib/supabase/server";
import { resolveProductFromUrl, ProductResolutionResult } from "@/lib/products/productResolver";
import {
  normaliseBodyMeasurements,
  normaliseGarmentMeasurements,
  computeRecommendation,
  RawBodyMeasurementsRow,
} from "@/lib/sizing/recommendationEngine";
import {
  Product,
  GarmentMeasurement,
  StretchLevel,
  ProductLinkAnalysis,
} from "@/types";
import {
  ALGORITHM_VERSION,
  FitPreferenceKey,
  SizeRecommendationResult,
} from "@/lib/sizing/recommendationTypes";
import { Json } from "@/lib/supabase/types";
import { DEMO_PRODUCTS } from "@/lib/sizing/constants";
import { revalidatePath } from "next/cache";

export interface AnalyzeUrlPayload {
  url: string;
  fitPreference?: FitPreferenceKey;
}

export interface AnalyzeUrlResponse {
  success: boolean;
  error?: string;
  analysisId?: string;
  resolution?: ProductResolutionResult;
  recommendation?: SizeRecommendationResult;
}

export interface ManualProductPayload {
  submittedUrl: string;
  brandName: string;
  productName: string;
  category: string;
  fitType?: string;
  sizeLabels?: string;
  notes?: string;
}

/**
 * Submit and analyze a product URL
 */
export async function analyzeProductUrlAction(
  payload: AnalyzeUrlPayload
): Promise<AnalyzeUrlResponse> {
  const { url, fitPreference = "Regular" } = payload;

  if (!url || typeof url !== "string" || url.trim().length === 0) {
    return { success: false, error: "Please enter a clothing product URL." };
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let userId = "demo-user";
  let supabaseClient = null;

  if (isConfigured) {
    try {
      supabaseClient = await createClient();
      const { data: { user }, error: authErr } = await supabaseClient.auth.getUser();
      if (authErr || !user) {
        return { success: false, error: "Authentication required to analyze product links." };
      }
      userId = user.id;
    } catch {
      // Demo fallback
    }
  }

  // Load catalog (from DB if configured, or DEMO_PRODUCTS)
  let catalog: Product[] = DEMO_PRODUCTS;
  if (supabaseClient) {
    try {
      const { data: dbProds } = await supabaseClient
        .from("products")
        .select(`
          *,
          brands(*),
          clothing_categories(*),
          garment_sizes(*, garment_measurements(*)),
          sizing_data_sources(*)
        `)
        .eq("is_active", true);

      if (dbProds && dbProds.length > 0) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        catalog = dbProds.map((p: any) => ({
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
          fabricComposition: p.fabric_composition,
          stretchLevel: p.stretch_level,
          productDescription: p.product_description,
          dataSource: p.data_source,
          verificationStatus: p.verification_status,
          isActive: p.is_active,
          createdAt: p.created_at,
          updatedAt: p.updated_at,
          brand: p.brands ? {
            id: p.brands.id,
            name: p.brands.name,
            slug: p.brands.slug,
            websiteUrl: p.brands.website_url,
            logoUrl: p.brands.logo_url,
            countryOfOrigin: p.brands.country_of_origin,
            description: p.brands.description,
            isActive: p.brands.is_active,
            createdAt: p.brands.created_at,
            updatedAt: p.brands.updated_at,
          } : undefined,
          category: p.clothing_categories ? {
            id: p.clothing_categories.id,
            name: p.clothing_categories.name,
            slug: p.clothing_categories.slug,
            parentCategoryId: p.clothing_categories.parent_category_id,
            description: p.clothing_categories.description,
            createdAt: p.clothing_categories.created_at,
          } : undefined,
          // eslint-disable-next-line @typescript-eslint/no-explicit-any
          sizes: (p.garment_sizes ?? []).map((s: any) => ({
            id: s.id,
            productId: s.product_id,
            sizeLabel: s.size_label,
            sizeSystem: s.size_system,
            sortOrder: s.sort_order,
            isAvailable: s.is_available,
            createdAt: s.created_at,
            measurements: s.garment_measurements?.[0] ? {
              id: s.garment_measurements[0].id,
              garmentSizeId: s.garment_measurements[0].garment_size_id,
              chestCm: s.garment_measurements[0].chest_cm,
              waistCm: s.garment_measurements[0].waist_cm,
              hipCm: s.garment_measurements[0].hip_cm,
              shoulderWidthCm: s.garment_measurements[0].shoulder_width_cm,
              garmentLengthCm: s.garment_measurements[0].garment_length_cm,
              sleeveLengthCm: s.garment_measurements[0].sleeve_length_cm,
              inseamCm: s.garment_measurements[0].inseam_cm,
              thighCm: s.garment_measurements[0].thigh_cm,
              riseCm: s.garment_measurements[0].rise_cm,
              neckCm: s.garment_measurements[0].neck_cm,
              measurementType: s.garment_measurements[0].measurement_type,
              measurementNotes: s.garment_measurements[0].measurement_notes,
              createdAt: s.garment_measurements[0].created_at,
              updatedAt: s.garment_measurements[0].updated_at,
            } : null,
          })),
        }));
      }
    } catch {
      // Use DEMO_PRODUCTS
    }
  }

  // Run the Product Resolver Pipeline
  const resolution = await resolveProductFromUrl(url, catalog);

  let recommendation: SizeRecommendationResult | undefined;
  let savedRecId: string | null = null;

  // If matched to a verified product, invoke Stage 6 recommendation engine
  if (resolution.matchedProduct && resolution.matchedProduct.verificationStatus === "verified") {
    const matched = resolution.matchedProduct;
    let rawBody: RawBodyMeasurementsRow | null = null;

    if (supabaseClient) {
      try {
        const { data: bRow } = await supabaseClient
          .from("body_measurements")
          .select("*")
          .eq("user_id", userId)
          .order("measured_at", { ascending: false })
          .limit(1)
          .maybeSingle();
        if (bRow) rawBody = bRow as RawBodyMeasurementsRow;
      } catch {
        // Fallback below
      }
    }

    // Default synthetic body profile if user hasn't set one up yet or in demo
    if (!rawBody) {
      rawBody = {
        id: "demo-body",
        updated_at: new Date().toISOString(),
        chest_cm: 100,
        waist_cm: 84,
        hips_cm: 100,
        shoulder_width_cm: 45,
        neck_cm: 39,
        sleeve_length_cm: 64,
        inseam_cm: 81,
        thigh_cm: 56,
        height_cm: 180,
        measurement_unit: "cm",
      };
    }

    const normBody = normaliseBodyMeasurements(rawBody);

    const normSizes = (matched.sizes ?? []).map((s) => {
      const dummyMeas: GarmentMeasurement = s.measurements ?? {
        id: `m-${s.id}`,
        garmentSizeId: s.id,
        chestCm: null,
        waistCm: null,
        hipCm: null,
        shoulderWidthCm: null,
        garmentLengthCm: null,
        sleeveLengthCm: null,
        inseamCm: null,
        thighCm: null,
        riseCm: null,
        neckCm: null,
        measurementType: "garment_circumference",
        measurementNotes: null,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };
      return normaliseGarmentMeasurements(dummyMeas, s.sizeLabel, s.sortOrder);
    });

    const categorySlug = matched.category?.slug ?? "t-shirts";

    recommendation = computeRecommendation({
      productId: matched.id,
      categorySlug,
      isProductVerified: matched.verificationStatus === "verified",
      stretchLevel: (matched.stretchLevel as StretchLevel) ?? null,
      body: normBody,
      garmentSizes: normSizes,
      fitPreference,
    });

    // Save recommendation if Supabase is connected
    if (supabaseClient && recommendation.isRecommendationPossible && recommendation.primaryRecommendation) {
      try {
        const details = {
          primaryRecommendation: recommendation.primaryRecommendation,
          alternativeRecommendation: recommendation.alternativeRecommendation,
          dataQualityNotes: recommendation.dataQualityNotes,
          missingBodyMeasurements: recommendation.missingBodyMeasurements,
          bodyMeasurementsUsed: recommendation.bodyMeasurementsUsed,
        };

        const { data: recRpcId } = await supabaseClient.rpc("create_fit_recommendation", {
          p_user_id: userId,
          p_product_id: matched.id,
          p_garment_size_id: recommendation.primaryRecommendation.garmentSizeId,
          p_recommended_size: recommendation.primaryRecommendation.sizeLabel,
          p_alternative_size: recommendation.alternativeRecommendation?.sizeLabel ?? null,
          p_compatibility_score: recommendation.primaryRecommendation.compatibilityScore,
          p_confidence_level: recommendation.confidenceLevel,
          p_fit_preference: fitPreference,
          p_recommendation_details: (details as unknown) as Json,
          p_algorithm_version: ALGORITHM_VERSION,
          p_body_measurement_snapshot_id: rawBody.id,
          p_body_measurement_updated_at: rawBody.updated_at,
        });
        if (recRpcId) savedRecId = String(recRpcId);
      } catch {
        // Non-blocking
      }
    }
  }

  // Persist product_link_analyses record
  let analysisId = `analysis-${Date.now()}`;
  if (supabaseClient) {
    try {
      const { data: plaId } = await supabaseClient.rpc("create_product_link_analysis", {
        p_user_id: userId,
        p_submitted_url: resolution.submittedUrl,
        p_normalized_url: resolution.normalizedUrl,
        p_retailer_domain: resolution.retailerDomain,
        p_product_id: resolution.matchedProduct?.id ?? null,
        p_recommendation_id: savedRecId,
        p_identification_status: resolution.identificationStatus,
        p_matching_status: resolution.matchingStatus,
        p_matching_score: resolution.matchingScore,
        p_extracted_metadata: (resolution.extractedMetadata as unknown) as Json,
        p_error_code: resolution.errorCode ?? null,
      });
      if (plaId) analysisId = String(plaId);
    } catch {
      // Non-blocking fallback
    }
  }

  revalidatePath("/dashboard/product-search-history");

  return {
    success: true,
    analysisId,
    resolution,
    recommendation,
  };
}

/**
 * Submit manual product fallback data when automated extraction is unavailable
 */
export async function submitManualProductAction(
  payload: ManualProductPayload
): Promise<{ success: boolean; analysisId?: string; error?: string }> {
  const { submittedUrl, brandName, productName, category, fitType, notes } = payload;

  if (!submittedUrl || !brandName || !productName) {
    return { success: false, error: "Please fill in the required product fields." };
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();

  const userId = user?.id ?? "demo-user";
  const analysisId = `manual-analysis-${Date.now()}`;

  const metadata = {
    brandName,
    productName,
    category,
    fitType: fitType ?? "Regular",
    productUrl: submittedUrl,
    imageUrl: null,
    sku: null,
    availableSizes: payload.sizeLabels ? payload.sizeLabels.split(",").map((s) => s.trim()) : [],
    fabricComposition: null,
    stretchLevel: null,
    source: "manual" as const,
    rawSpecifications: {
      notes: notes ?? "User-submitted unverified manual specification",
    },
  };

  try {
    await supabase.rpc("create_product_link_analysis", {
      p_user_id: userId,
      p_submitted_url: submittedUrl,
      p_normalized_url: submittedUrl,
      p_retailer_domain: "manual-entry",
      p_product_id: null,
      p_recommendation_id: null,
      p_identification_status: "partial",
      p_matching_status: "manual_entry",
      p_matching_score: null,
      p_extracted_metadata: (metadata as unknown) as Json,
      p_error_code: null,
    });
  } catch {
    // Non-blocking
  }

  revalidatePath("/dashboard/product-search-history");
  return { success: true, analysisId };
}

/**
 * Retrieve user's product link search history
 */
export async function getProductSearchHistoryAction(): Promise<{
  success: boolean;
  history?: ProductLinkAnalysis[];
  error?: string;
}> {
  const supabase = await createClient();
  const { data: { user }, error: authErr } = await supabase.auth.getUser();

  if (authErr || !user) {
    return { success: false, error: "Authentication required." };
  }

  try {
    const { data, error } = await supabase
      .from("product_link_analyses")
      .select("*")
      .eq("user_id", user.id)
      .order("created_at", { ascending: false })
      .limit(50);

    if (error) {
      return { success: false, error: "Unable to load search history." };
    }

    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    const history: ProductLinkAnalysis[] = (data ?? []).map((row: any) => ({
      id: row.id,
      userId: row.user_id,
      submittedUrl: row.submitted_url,
      normalizedUrl: row.normalized_url,
      retailerDomain: row.retailer_domain,
      productId: row.product_id,
      recommendationId: row.recommendation_id,
      identificationStatus: row.identification_status,
      matchingStatus: row.matching_status,
      matchingScore: row.matching_score,
      extractedMetadata: row.extracted_metadata,
      errorCode: row.error_code,
      createdAt: row.created_at,
      updatedAt: row.updated_at,
    }));

    return { success: true, history };
  } catch {
    return { success: true, history: [] };
  }
}
