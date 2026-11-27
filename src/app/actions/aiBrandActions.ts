"use server";

import { getCurrentUser } from "@/lib/auth/clerk";
import { measurementRepository } from "@/lib/db/repositories/measurementRepository";
import { aiRepository, SizeChartSubmissionRow } from "@/lib/db/repositories/aiRepository";
import {
  computeRecommendation,
  normaliseBodyMeasurements,
  normaliseGarmentMeasurements,
} from "@/lib/sizing/recommendationEngine";
import { compareBrandsForUser, CrossBrandComparisonRow, SAMPLE_CROSS_BRAND_CATALOG } from "@/lib/sizing/crossBrandAnalyzer";
import { compareBrandsWithPythonEngine } from "@/lib/ai/pythonFitClient";
import { FitPreferenceKey, NormalisedBodyMeasurements, SizeRecommendationResult } from "@/lib/sizing/recommendationTypes";
import { analyzeSizeChart, ChartMeasurementType, SizeChartAnalysisResult } from "@/lib/ai/sizeChartAnalyzer";
import { generateCrossBrandNarrative, generateFitExplanation } from "@/lib/ai/fitIntelligence";
import { GarmentMeasurement, StretchLevel } from "@/types";

async function loadUserOrSampleBody(): Promise<{
  body: NormalisedBodyMeasurements;
  usingSampleProfile: boolean;
}> {
  const user = await getCurrentUser();
  if (user) {
    const row = await measurementRepository.getMeasurementsByUserId(user.userId);
    if (row) {
      return {
        body: normaliseBodyMeasurements({
          id: row.id,
          updated_at: row.updated_at,
          chest_cm: row.chest_cm,
          waist_cm: row.waist_cm,
          hips_cm: row.hips_cm,
          shoulder_width_cm: row.shoulder_width_cm,
          neck_cm: row.neck_cm,
          sleeve_length_cm: row.sleeve_length_cm,
          inseam_cm: row.inseam_cm,
          thigh_cm: row.thigh_cm,
          height_cm: row.height_cm,
          measurement_unit: row.measurement_unit,
        }),
        usingSampleProfile: false,
      };
    }
  }

  return {
    body: {
      recordId: "sample-demo-profile",
      updatedAt: new Date().toISOString(),
      chestCm: 100,
      waistCm: 84,
      hipsCm: 99,
      shoulderWidthCm: 45,
      neckCm: 39,
      sleeveLengthCm: 84,
      inseamCm: 81,
      thighCm: 58,
      heightCm: 178,
    },
    usingSampleProfile: true,
  };
}

export async function compareBrandsAction(params: {
  categorySlug: string;
  fitPreference: FitPreferenceKey;
}): Promise<{
  comparisons: CrossBrandComparisonRow[];
  narrativeSummary: string;
  usingSampleProfile: boolean;
  profileUpdatedAt: string;
  aiProvider: string;
  engineSource: "python-fit-engine" | "deterministic-ts";
}> {
  const { body, usingSampleProfile } = await loadUserOrSampleBody();

  const pythonComparisons = await compareBrandsWithPythonEngine({
    body,
    categorySlug: params.categorySlug,
    fitPreference: params.fitPreference,
    catalog: SAMPLE_CROSS_BRAND_CATALOG,
  });

  const engineSource = pythonComparisons ? "python-fit-engine" : "deterministic-ts";
  const comparisons =
    pythonComparisons ||
    compareBrandsForUser({
      body,
      categorySlug: params.categorySlug,
      fitPreference: params.fitPreference,
    });

  const narrative = await generateCrossBrandNarrative(
    comparisons.map((c) => ({
      brandName: c.brandName,
      productName: c.productName,
      recommendedSize: c.recommendedSize,
      reason: c.reason,
    }))
  );

  return {
    comparisons,
    narrativeSummary: narrative.data.summary,
    usingSampleProfile,
    profileUpdatedAt: body.updatedAt,
    aiProvider: narrative.provider,
    engineSource,
  };
}

export async function analyzeCustomSizeChartAction(params: {
  brandName: string;
  productName: string;
  categorySlug: string;
  rawChartText: string;
  fitPreference: FitPreferenceKey;
  stretchLevel?: StretchLevel;
  fabricComposition?: string;
  hintMeasurementType?: ChartMeasurementType;
}): Promise<{
  analysis: SizeChartAnalysisResult;
  recommendation: SizeRecommendationResult | null;
  explanationHeadline: string;
  explanationSummary: string;
  usingSampleProfile: boolean;
}> {
  const aiRes = await analyzeSizeChart({
    brandName: params.brandName || "Custom Brand",
    productName: params.productName || "Custom Garment",
    category: params.categorySlug || "t-shirts",
    rawChartText: params.rawChartText,
    stretchLevel: params.stretchLevel || "None",
    fabricComposition: params.fabricComposition,
    hintMeasurementType: params.hintMeasurementType,
  });

  const analysis = aiRes.data;
  if (analysis.entries.length === 0) {
    return {
      analysis,
      recommendation: null,
      explanationHeadline: "No size rows detected",
      explanationSummary: "Paste a table with size labels and numeric measurements to calculate your fit.",
      usingSampleProfile: true,
    };
  }

  const { body, usingSampleProfile } = await loadUserOrSampleBody();
  const mappedType =
    analysis.measurementType === "body_chart"
      ? "body_measurements"
      : analysis.measurementType === "garment_flat"
        ? "garment_flat_width"
        : "garment_circumference";

  const now = new Date().toISOString();
  const garmentSizes = analysis.entries.map((entry, idx) => {
    const m: GarmentMeasurement = {
      id: `custom_${idx}`,
      garmentSizeId: `custom_sz_${idx}`,
      measurementType: mappedType,
      chestCm: entry.chestCm,
      waistCm: entry.waistCm,
      hipCm: entry.hipCm,
      shoulderWidthCm: entry.shoulderWidthCm,
      garmentLengthCm: entry.garmentLengthCm,
      sleeveLengthCm: entry.sleeveLengthCm,
      inseamCm: entry.inseamCm,
      thighCm: null,
      riseCm: null,
      neckCm: null,
      measurementNotes: null,
      createdAt: now,
      updatedAt: now,
    };
    return normaliseGarmentMeasurements(m, entry.sizeLabel, idx + 1);
  });

  const recommendation = computeRecommendation({
    productId: "custom-user-supplied",
    categorySlug: params.categorySlug || "t-shirts",
    isProductVerified: false,
    stretchLevel: params.stretchLevel || "None",
    body,
    garmentSizes,
    fitPreference: params.fitPreference,
  });

  const explanation = await generateFitExplanation({
    brandName: analysis.brandName,
    productName: analysis.productName,
    result: recommendation,
  });

  return {
    analysis,
    recommendation,
    explanationHeadline: explanation.data.headline,
    explanationSummary: explanation.data.summary,
    usingSampleProfile,
  };
}

export async function submitBrandSizeChartAction(params: {
  brandName: string;
  productName: string;
  category: string;
  regionalSystem: string;
  rawChartText: string;
  fabricComposition?: string;
  stretchLevel?: StretchLevel;
  hintMeasurementType?: ChartMeasurementType;
}): Promise<{ submission: SizeChartSubmissionRow; analysis: SizeChartAnalysisResult }> {
  const user = await getCurrentUser();
  const aiRes = await analyzeSizeChart({
    brandName: params.brandName,
    productName: params.productName,
    category: params.category,
    rawChartText: params.rawChartText,
    fabricComposition: params.fabricComposition,
    stretchLevel: params.stretchLevel,
    hintMeasurementType: params.hintMeasurementType,
  });

  const submission = await aiRepository.createSizeChartSubmission({
    submitted_by: user?.userId ?? null,
    brand_name: params.brandName,
    product_name: params.productName,
    category: params.category,
    regional_system: params.regionalSystem || "US/EU",
    measurement_type: aiRes.data.measurementType,
    source_unit: aiRes.data.detectedUnit,
    fabric_composition: params.fabricComposition ?? null,
    stretch_level: params.stretchLevel || "None",
    raw_input: params.rawChartText,
    extracted_entries: aiRes.data.entries as unknown as Array<Record<string, unknown>>,
    quality_warnings: aiRes.data.qualityWarnings,
    status: "ai_extracted_pending_review",
  });

  return { submission, analysis: aiRes.data };
}

export async function listSizeChartSubmissionsAction(statusFilter?: string) {
  return aiRepository.listSizeChartSubmissions(statusFilter);
}

export async function reviewSizeChartSubmissionAction(params: {
  id: string;
  status: "admin_approved" | "rejected";
  reviewNotes?: string;
}) {
  const user = await getCurrentUser();
  return aiRepository.reviewSizeChartSubmission({
    id: params.id,
    status: params.status,
    reviewedBy: user?.userId || "admin",
    reviewNotes: params.reviewNotes,
  });
}
