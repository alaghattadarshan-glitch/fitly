/**
 * FITLY Universal Brand Size Chart Ingestion & Measurement Provenance
 *
 * Strictly separates:
 *  A. Customer body measurements
 *  B. Brand size-chart measurements
 *  C. Actual garment measurements
 *  D. Product-specific garment measurements
 *
 * Tracks 5 explicit chart stages:
 *  1. size_guide_url_discovered
 *  2. size_guide_retrieved
 *  3. size_guide_parsed
 *  4. size_chart_verified
 *  5. product_specific_garment_measurements_available
 */

export type MeasurementCategoryType =
  | "customer_body_measurements"
  | "brand_size_chart_measurements"
  | "actual_garment_measurements"
  | "product_specific_garment_measurements";

export type ChartIngestionStage =
  | "size_guide_url_discovered"
  | "size_guide_retrieved"
  | "size_guide_parsed"
  | "size_chart_verified"
  | "product_specific_garment_measurements_available"
  | "unavailable";

export type UniversalProvenanceOrigin =
  | "LIVE_MARKETPLACE_DATA"
  | "OFFICIAL_BRAND_DATA"
  | "AUTHORIZED_RETAILER_DATA"
  | "SEEDED_DEVELOPMENT_DATA"
  | "USER_PROVIDED_INFORMATION"
  | "FITLY_DERIVED_CALCULATION"
  | "UNAVAILABLE_INFORMATION";

export interface UniversalSizeChartRecord {
  id: string;
  brandName: string;
  category: string;
  productDomain: "clothing" | "footwear" | "electronics" | "accessories";
  measurementType: MeasurementCategoryType;
  units: "cm" | "in" | "uk" | "us" | "eu";
  sizeLabels: string[];
  dimensions: Record<string, Record<string, number>>;
  sourceUrl: string | null;
  retrievedAt: string;
  chartStage: ChartIngestionStage;
  verificationStatus: "verified" | "unverified" | "disputed";
  provenance: UniversalProvenanceOrigin;
  isDemoData: boolean;
}

const SUPPORTED_CLOTHING_DIMENSIONS = [
  "chest",
  "waist",
  "hip",
  "shoulder",
  "sleeve_length",
  "garment_length",
  "inseam",
  "rise",
  "thigh",
  "leg_opening",
] as const;

const SUPPORTED_FOOTWEAR_DIMENSIONS = [
  "foot_length_cm",
  "foot_width_cm",
  "uk_size",
  "us_size",
  "eu_size",
] as const;

export function validateMeasurementUnits(unit: string): { valid: boolean; normalized?: "cm" | "in" | "uk" | "us" | "eu"; error?: string } {
  const clean = unit.trim().toLowerCase();
  if (clean === "cm" || clean === "centimeters") return { valid: true, normalized: "cm" };
  if (clean === "in" || clean === "inch" || clean === "inches") return { valid: true, normalized: "in" };
  if (clean === "uk") return { valid: true, normalized: "uk" };
  if (clean === "us") return { valid: true, normalized: "us" };
  if (clean === "eu") return { valid: true, normalized: "eu" };
  return { valid: false, error: `Unsupported measurement unit "${unit}". Expected cm, in, uk, us, or eu.` };
}

export function ingestBrandSizeChart(params: {
  brandName: string;
  category: string;
  productDomain: "clothing" | "footwear";
  measurementType: MeasurementCategoryType;
  units: string;
  sizeLabels: string[];
  dimensions: Record<string, Record<string, number>>;
  sourceUrl: string | null;
  isVerifiedOfficialSource?: boolean;
  isDemoData?: boolean;
}): { valid: boolean; error?: string; chart?: UniversalSizeChartRecord } {
  const unitCheck = validateMeasurementUnits(params.units);
  if (!unitCheck.valid || !unitCheck.normalized) {
    return { valid: false, error: unitCheck.error };
  }

  // Demo measurements can NEVER appear as verified production data
  const isDemo = Boolean(params.isDemoData);
  const verificationStatus: "verified" | "unverified" =
    !isDemo && params.isVerifiedOfficialSource ? "verified" : "unverified";

  const hasRows = params.sizeLabels.length > 0 && Object.keys(params.dimensions).length > 0;
  let chartStage: ChartIngestionStage = "unavailable";
  if (params.sourceUrl && !hasRows) {
    chartStage = "size_guide_url_discovered";
  } else if (hasRows && verificationStatus !== "verified") {
    chartStage = "size_guide_parsed";
  } else if (hasRows && verificationStatus === "verified") {
    chartStage =
      params.measurementType === "product_specific_garment_measurements"
        ? "product_specific_garment_measurements_available"
        : "size_chart_verified";
  }

  return {
    valid: true,
    chart: {
      id: `chart-${params.brandName.toLowerCase().replace(/[^a-z0-9]/g, "")}-${Date.now()}`,
      brandName: params.brandName,
      category: params.category,
      productDomain: params.productDomain,
      measurementType: params.measurementType,
      units: unitCheck.normalized,
      sizeLabels: params.sizeLabels,
      dimensions: params.dimensions,
      sourceUrl: params.sourceUrl,
      retrievedAt: new Date().toISOString(),
      chartStage,
      verificationStatus,
      provenance: isDemo
        ? "SEEDED_DEVELOPMENT_DATA"
        : params.isVerifiedOfficialSource
          ? "OFFICIAL_BRAND_DATA"
          : "USER_PROVIDED_INFORMATION",
      isDemoData: isDemo,
    },
  };
}

export { SUPPORTED_CLOTHING_DIMENSIONS, SUPPORTED_FOOTWEAR_DIMENSIONS };
