/**
 * FITLY Server-Side Client for the Python AI Fit Intelligence Engine.
 *
 * Calls the external FastAPI microservice when PYTHON_FIT_ENGINE_URL is configured.
 * Enforces strict timeouts and never throws on service unavailability so the
 * caller can gracefully fall back to the deterministic TypeScript sizing engine.
 */

import { CrossBrandCatalogItem, CrossBrandComparisonRow } from "@/lib/sizing/crossBrandAnalyzer";
import { FitPreferenceKey, NormalisedBodyMeasurements } from "@/lib/sizing/recommendationTypes";

interface PythonComparisonItem {
  brand_name: string;
  brand_slug: string;
  product_id: string;
  product_name: string;
  category_slug: string;
  recommended_size: string | null;
  alternative_size: string | null;
  fit_score: number | null;
  confidence: "high" | "moderate" | "low" | "no_recommendation";
  data_quality: string;
  explanation: string;
}

export async function compareBrandsWithPythonEngine(params: {
  body: NormalisedBodyMeasurements;
  categorySlug: string;
  fitPreference: FitPreferenceKey;
  catalog: CrossBrandCatalogItem[];
}): Promise<CrossBrandComparisonRow[] | null> {
  const baseUrl = process.env.PYTHON_FIT_ENGINE_URL?.replace(/\/$/, "");
  if (!baseUrl) return null;

  const matching = params.catalog.filter(
    (item) => item.categorySlug === params.categorySlug || params.categorySlug === "all"
  );
  if (matching.length === 0) return [];

  try {
    const res = await fetch(`${baseUrl}/api/v1/fit/compare-brands`, {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
        ...(process.env.PYTHON_FIT_ENGINE_KEY
          ? { "X-Fitly-Internal-Key": process.env.PYTHON_FIT_ENGINE_KEY }
          : {}),
      },
      body: JSON.stringify({
        body_profile: {
          chest_cm: params.body.chestCm,
          waist_cm: params.body.waistCm,
          hips_cm: params.body.hipsCm,
          shoulder_width_cm: params.body.shoulderWidthCm,
          sleeve_length_cm: params.body.sleeveLengthCm,
          inseam_cm: params.body.inseamCm,
          height_cm: params.body.heightCm,
          unit: "cm",
        },
        category_slug: params.categorySlug,
        fit_preference: params.fitPreference,
        brands: matching.map((b) => ({
          brand_name: b.brandName,
          brand_slug: b.brandSlug,
          product_id: b.productId,
          product_name: b.productName,
          category_slug: b.categorySlug,
          regional_system: b.regionalSystem,
          measurement_type: "garment_actual",
          source_unit: "cm",
          stretch_level: b.stretchLevel,
          data_quality_status: b.dataQualityStatus,
          rows: b.measurements.map((m) => ({
            size_label: m.sizeLabel,
            chest: m.measurement.chestCm,
            waist: m.measurement.waistCm,
            hip: m.measurement.hipCm,
            shoulder_width: m.measurement.shoulderWidthCm,
            garment_length: m.measurement.garmentLengthCm,
            sleeve_length: m.measurement.sleeveLengthCm,
            inseam: m.measurement.inseamCm,
          })),
        })),
      }),
      signal: AbortSignal.timeout(4000),
    });

    if (!res.ok) return null;
    const json = (await res.json()) as { comparisons?: PythonComparisonItem[] };
    if (!Array.isArray(json.comparisons)) return null;

    return json.comparisons.map((c) => {
      const source = matching.find((m) => m.productId === c.product_id);
      return {
        brandName: c.brand_name,
        brandSlug: c.brand_slug,
        productId: c.product_id,
        productName: c.product_name,
        categorySlug: c.category_slug,
        regionalSystem: source?.regionalSystem || "US/EU",
        dataQualityStatus: (source?.dataQualityStatus || "verified"),
        recommendedSize: c.recommended_size,
        alternativeSize: c.alternative_size,
        compatibilityScore: c.fit_score,
        confidenceLevel: c.confidence,
        reason: c.explanation,
        result: {
          productId: c.product_id,
          categorySlug: c.category_slug,
          fitPreference: params.fitPreference,
          algorithmVersion: "python-1.0.0",
          isRecommendationPossible: Boolean(c.recommended_size),
          primaryRecommendation: c.recommended_size
            ? {
                sizeLabel: c.recommended_size,
                garmentSizeId: `${c.product_id}_${c.recommended_size}`,
                compatibilityScore: c.fit_score ?? 0,
                predictedFit: c.explanation,
                explanation: c.explanation,
                dimensions: [],
              }
            : null,
          alternativeRecommendation: c.alternative_size
            ? {
                sizeLabel: c.alternative_size,
                garmentSizeId: `${c.product_id}_${c.alternative_size}`,
                compatibilityScore: 0,
                tradeOffExplanation: `Alternative size ${c.alternative_size}`,
                dimensions: [],
              }
            : null,
          confidenceLevel: c.confidence,
          confidenceExplanation: c.explanation,
          bodyMeasurementsUsed: {},
          dataQualityNotes: [],
          missingBodyMeasurements: [],
          algorithmVersion2: "python-1.0.0",
        },
      };
    });
  } catch {
    return null;
  }
}
