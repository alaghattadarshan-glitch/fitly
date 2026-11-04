"use server";

/**
 * Server Action: Generate a size recommendation for a product.
 *
 * Security:
 * - Authentication checked before any DB access
 * - Recommendation written via SECURITY DEFINER function (bypasses RLS)
 * - Users cannot manipulate their own recommendation scores
 * - Product must be verified before a recommendation is generated
 */

import { createClient } from "@/lib/supabase/server";
import {
  normaliseBodyMeasurements,
  normaliseGarmentMeasurements,
  computeRecommendation,
  RawBodyMeasurementsRow,
} from "@/lib/sizing/recommendationEngine";
import { GarmentMeasurement, StretchLevel } from "@/types";
import { FitPreferenceKey, SizeRecommendationResult, ALGORITHM_VERSION } from "@/lib/sizing/recommendationTypes";
import { Database, Json } from "@/lib/supabase/types";
import { revalidatePath } from "next/cache";

type GarmentSizeRow = Database["public"]["Tables"]["garment_sizes"]["Row"];
type GarmentMeasRow = Database["public"]["Tables"]["garment_measurements"]["Row"];

// ====================================================================
// PUBLIC ACTION: generateSizeRecommendation
// ====================================================================

export interface GenerateRecommendationPayload {
  productId: string;
  fitPreference: FitPreferenceKey;
}

export interface GenerateRecommendationResult {
  success: boolean;
  error?: string;
  recommendation?: SizeRecommendationResult;
  /** DB record ID if persisted */
  savedId?: string;
}

export async function generateSizeRecommendation(
  payload: GenerateRecommendationPayload
): Promise<GenerateRecommendationResult> {
  const { productId, fitPreference } = payload;

  // ---- Auth guard
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "Authentication required to generate a size recommendation." };
  }

  // ---- Input validation
  const validPreferences: FitPreferenceKey[] = ["Slim", "Regular", "Relaxed", "Oversized"];
  if (!validPreferences.includes(fitPreference)) {
    return { success: false, error: "Invalid fit preference." };
  }
  if (!productId || typeof productId !== "string" || productId.trim().length === 0) {
    return { success: false, error: "Invalid product ID." };
  }

  // ---- Fetch product (must be verified + active)
  const { data: product, error: productError } = await supabase
    .from("products")
    .select("id, category_id, verification_status, is_active, stretch_level, clothing_categories(slug)")
    .eq("id", productId)
    .maybeSingle();

  if (productError || !product) {
    return { success: false, error: "Product not found." };
  }
  if (!product.is_active) {
    return { success: false, error: "This product is no longer active." };
  }

  const isVerified = product.verification_status === "verified";
  // eslint-disable-next-line @typescript-eslint/no-explicit-any
  const categorySlug: string = (product.clothing_categories as any)?.slug ?? "";

  // ---- Fetch user's latest body measurements
  const { data: bodyRow, error: bodyError } = await supabase
    .from("body_measurements")
    .select("*")
    .eq("user_id", user.id)
    .order("measured_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  if (bodyError || !bodyRow) {
    return { success: false, error: "No body measurements found in your profile. Please complete your body profile first." };
  }

  // ---- Fetch garment sizes with measurements
  const { data: rawSizes, error: sizesError } = await supabase
    .from("garment_sizes")
    .select("*, garment_measurements(*)")
    .eq("product_id", productId)
    .eq("is_available", true)
    .order("sort_order", { ascending: true });

  if (sizesError) {
    return { success: false, error: "Failed to load garment size data." };
  }

  if (!rawSizes || rawSizes.length === 0) {
    return { success: false, error: "This product has no documented sizes." };
  }

  // ---- Normalise body measurements
  const normBody = normaliseBodyMeasurements(bodyRow as RawBodyMeasurementsRow);

  // ---- Normalise garment measurements
  const normGarmentSizes = rawSizes
    .map((rawSize) => {
      const sz = rawSize as GarmentSizeRow & { garment_measurements?: GarmentMeasRow | GarmentMeasRow[] };
      const rawM = Array.isArray(sz.garment_measurements)
        ? sz.garment_measurements[0]
        : sz.garment_measurements;

      if (!rawM) return null;

      const measurement: GarmentMeasurement = {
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
      };

      return normaliseGarmentMeasurements(measurement, sz.size_label, sz.sort_order);
    })
    .filter(Boolean) as ReturnType<typeof normaliseGarmentMeasurements>[];

  // ---- Run the engine
  const recommendation = computeRecommendation({
    productId,
    categorySlug,
    isProductVerified: isVerified,
    stretchLevel: product.stretch_level as StretchLevel | null,
    body: normBody,
    garmentSizes: normGarmentSizes,
    fitPreference,
  });

  // ---- Persist recommendation via SECURITY DEFINER function
  let savedId: string | undefined;

  if (recommendation.isRecommendationPossible && recommendation.primaryRecommendation) {
    const details = {
      primaryRecommendation: recommendation.primaryRecommendation,
      alternativeRecommendation: recommendation.alternativeRecommendation,
      dataQualityNotes: recommendation.dataQualityNotes,
      missingBodyMeasurements: recommendation.missingBodyMeasurements,
      bodyMeasurementsUsed: recommendation.bodyMeasurementsUsed,
    };

    const { data: savedRec, error: saveError } = await supabase.rpc("create_fit_recommendation", {
      p_user_id: user.id,
      p_product_id: productId,
      p_garment_size_id: recommendation.primaryRecommendation.garmentSizeId,
      p_recommended_size: recommendation.primaryRecommendation.sizeLabel,
      p_alternative_size: recommendation.alternativeRecommendation?.sizeLabel ?? null,
      p_compatibility_score: recommendation.primaryRecommendation.compatibilityScore,
      p_confidence_level: recommendation.confidenceLevel,
      p_fit_preference: fitPreference,
      p_recommendation_details: (details as unknown) as Json,
      p_algorithm_version: ALGORITHM_VERSION,
      p_body_measurement_snapshot_id: bodyRow.id,
      p_body_measurement_updated_at: bodyRow.updated_at,
    });

    if (!saveError && savedRec) {
      savedId = String(savedRec);
    }
  }

  revalidatePath("/dashboard/recommendations");

  return { success: true, recommendation, savedId };
}

// ====================================================================
// PUBLIC ACTION: getUserRecommendationHistory
// ====================================================================

export interface RecommendationHistoryItem {
  id: string;
  createdAt: string;
  recommendedSize: string;
  alternativeSize: string | null;
  compatibilityScore: number | null;
  confidenceLevel: string;
  fitPreference: string;
  algorithmVersion: string;
  bodyMeasurementUpdatedAt: string | null;
  isBodyProfileStale: boolean;
  product: {
    id: string;
    productName: string;
    productImageUrl: string | null;
    fitType: string | null;
    brand: { name: string; slug: string } | null;
    category: { name: string; slug: string } | null;
  } | null;
}

interface HistoryProductJoin {
  id: string;
  product_name: string;
  product_image_url: string | null;
  fit_type: string | null;
  brands: { name: string; slug: string } | null;
  clothing_categories: { name: string; slug: string } | null;
}

export async function getUserRecommendationHistory(): Promise<{
  success: boolean;
  error?: string;
  items?: RecommendationHistoryItem[];
  currentBodyUpdatedAt?: string | null;
}> {
  const supabase = await createClient();
  const { data: { user }, error: authError } = await supabase.auth.getUser();
  if (authError || !user) {
    return { success: false, error: "Authentication required." };
  }

  // Get the user's current body measurement updated_at
  const { data: currentBody } = await supabase
    .from("body_measurements")
    .select("updated_at")
    .eq("user_id", user.id)
    .order("measured_at", { ascending: false })
    .limit(1)
    .maybeSingle();

  const currentBodyUpdatedAt = currentBody?.updated_at ?? null;

  const { data: recs, error: recsError } = await supabase
    .from("fit_recommendations")
    .select(`
      id, created_at, recommended_size, alternative_size,
      compatibility_score, confidence_level, fit_preference,
      algorithm_version, body_measurement_updated_at,
      products(
        id, product_name, product_image_url, fit_type,
        brands(name, slug),
        clothing_categories(name, slug)
      )
    `)
    .eq("user_id", user.id)
    .order("created_at", { ascending: false })
    .limit(50);

  if (recsError) {
    return { success: false, error: "Failed to load recommendation history." };
  }

  const items: RecommendationHistoryItem[] = (recs ?? []).map((r) => {
    const prod = r.products as unknown as HistoryProductJoin | null;
    const isStale =
      currentBodyUpdatedAt != null &&
      r.body_measurement_updated_at != null &&
      new Date(currentBodyUpdatedAt) > new Date(r.body_measurement_updated_at);

    return {
      id: r.id,
      createdAt: r.created_at,
      recommendedSize: r.recommended_size,
      alternativeSize: r.alternative_size ?? null,
      compatibilityScore: r.compatibility_score ?? null,
      confidenceLevel: r.confidence_level,
      fitPreference: r.fit_preference,
      algorithmVersion: r.algorithm_version,
      bodyMeasurementUpdatedAt: r.body_measurement_updated_at ?? null,
      isBodyProfileStale: isStale,
      product: prod ? {
        id: prod.id,
        productName: prod.product_name,
        productImageUrl: prod.product_image_url,
        fitType: prod.fit_type,
        brand: prod.brands ? { name: prod.brands.name, slug: prod.brands.slug } : null,
        category: prod.clothing_categories ? { name: prod.clothing_categories.name, slug: prod.clothing_categories.slug } : null,
      } : null,
    };
  });

  return { success: true, items, currentBodyUpdatedAt };
}

