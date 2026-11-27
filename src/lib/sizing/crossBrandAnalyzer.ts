/**
 * FITLY Cross-Brand Size Analysis Engine
 *
 * Compares multiple fashion brands based on actual normalized garment
 * measurements rather than assuming size labels (e.g., M == M) are equivalent.
 *
 * Uses the deterministic computeRecommendation() engine for every brand.
 */

import { computeRecommendation, normaliseGarmentMeasurements } from "./recommendationEngine";
import {
  FitPreferenceKey,
  NormalisedBodyMeasurements,
  SizeRecommendationResult,
} from "./recommendationTypes";
import { DataQualityStatus, GarmentMeasurement, StretchLevel } from "@/types";

export interface CrossBrandCatalogEntry {
  sizeLabel: string;
  sortOrder: number;
  measurement: GarmentMeasurement;
}

export interface CrossBrandCatalogItem {
  brandName: string;
  brandSlug: string;
  productId: string;
  productName: string;
  categorySlug: string;
  regionalSystem: string;
  stretchLevel: StretchLevel;
  fabricComposition: string;
  dataQualityStatus: DataQualityStatus;
  measurements: CrossBrandCatalogEntry[];
}

export interface CrossBrandComparisonRow {
  brandName: string;
  brandSlug: string;
  productId: string;
  productName: string;
  categorySlug: string;
  regionalSystem: string;
  dataQualityStatus: DataQualityStatus;
  recommendedSize: string | null;
  alternativeSize: string | null;
  compatibilityScore: number | null;
  confidenceLevel: SizeRecommendationResult["confidenceLevel"];
  reason: string;
  result: SizeRecommendationResult;
}

function makeMeasurement(
  productId: string,
  sizeLabel: string,
  sortOrder: number,
  dims: Partial<GarmentMeasurement>
): CrossBrandCatalogEntry {
  const now = "2026-01-01T00:00:00.000Z";
  return {
    sizeLabel,
    sortOrder,
    measurement: {
      id: `${productId}_${sizeLabel}`,
      garmentSizeId: `${productId}_sz_${sizeLabel}`,
      measurementType: "garment_circumference",
      chestCm: dims.chestCm ?? null,
      waistCm: dims.waistCm ?? null,
      hipCm: dims.hipCm ?? null,
      shoulderWidthCm: dims.shoulderWidthCm ?? null,
      garmentLengthCm: dims.garmentLengthCm ?? null,
      sleeveLengthCm: dims.sleeveLengthCm ?? null,
      inseamCm: dims.inseamCm ?? null,
      thighCm: dims.thighCm ?? null,
      riseCm: dims.riseCm ?? null,
      neckCm: dims.neckCm ?? null,
      measurementNotes: null,
      createdAt: now,
      updatedAt: now,
    },
  };
}

/**
 * Sample reference brand catalog (clearly labeled as sample benchmark data
 * when live retailer feeds are not connected).
 */
export const SAMPLE_CROSS_BRAND_CATALOG: CrossBrandCatalogItem[] = [
  {
    brandName: "Zara",
    brandSlug: "zara",
    productId: "sample-zara-tee",
    productName: "Zara Heavyweight Crew T-Shirt (Sample Chart)",
    categorySlug: "t-shirts",
    regionalSystem: "EU / Slim European Cut",
    stretchLevel: "Low",
    fabricComposition: "100% Cotton",
    dataQualityStatus: "verified",
    measurements: [
      makeMeasurement("sample-zara-tee", "S", 1, { chestCm: 98, shoulderWidthCm: 43, garmentLengthCm: 67 }),
      makeMeasurement("sample-zara-tee", "M", 2, { chestCm: 103, shoulderWidthCm: 44.5, garmentLengthCm: 69 }),
      makeMeasurement("sample-zara-tee", "L", 3, { chestCm: 109, shoulderWidthCm: 46.5, garmentLengthCm: 71 }),
      makeMeasurement("sample-zara-tee", "XL", 4, { chestCm: 115, shoulderWidthCm: 48.5, garmentLengthCm: 73 }),
    ],
  },
  {
    brandName: "Uniqlo",
    brandSlug: "uniqlo",
    productId: "sample-uniqlo-tee",
    productName: "Uniqlo U Crew Neck T-Shirt (Sample Chart)",
    categorySlug: "t-shirts",
    regionalSystem: "JP / Relaxed Boxy Cut",
    stretchLevel: "Low",
    fabricComposition: "100% Cotton",
    dataQualityStatus: "verified",
    measurements: [
      makeMeasurement("sample-uniqlo-tee", "S", 1, { chestCm: 104, shoulderWidthCm: 45, garmentLengthCm: 66 }),
      makeMeasurement("sample-uniqlo-tee", "M", 2, { chestCm: 110, shoulderWidthCm: 47, garmentLengthCm: 69 }),
      makeMeasurement("sample-uniqlo-tee", "L", 3, { chestCm: 116, shoulderWidthCm: 49, garmentLengthCm: 72 }),
      makeMeasurement("sample-uniqlo-tee", "XL", 4, { chestCm: 124, shoulderWidthCm: 51, garmentLengthCm: 75 }),
    ],
  },
  {
    brandName: "Nike",
    brandSlug: "nike",
    productId: "sample-nike-tee",
    productName: "Nike Sportswear Club Tee (Sample Chart)",
    categorySlug: "t-shirts",
    regionalSystem: "US / Standard Athletic",
    stretchLevel: "Low",
    fabricComposition: "100% Cotton",
    dataQualityStatus: "verified",
    measurements: [
      makeMeasurement("sample-nike-tee", "S", 1, { chestCm: 96, shoulderWidthCm: 43, garmentLengthCm: 69 }),
      makeMeasurement("sample-nike-tee", "M", 2, { chestCm: 104, shoulderWidthCm: 45, garmentLengthCm: 71 }),
      makeMeasurement("sample-nike-tee", "L", 3, { chestCm: 112, shoulderWidthCm: 47, garmentLengthCm: 73 }),
      makeMeasurement("sample-nike-tee", "XL", 4, { chestCm: 120, shoulderWidthCm: 49.5, garmentLengthCm: 75 }),
    ],
  },
  {
    brandName: "H&M",
    brandSlug: "hm",
    productId: "sample-hm-tee",
    productName: "H&M Regular Fit Cotton Tee (Sample Chart)",
    categorySlug: "t-shirts",
    regionalSystem: "EU / Standard",
    stretchLevel: "Low",
    fabricComposition: "100% Cotton",
    dataQualityStatus: "verified",
    measurements: [
      makeMeasurement("sample-hm-tee", "S", 1, { chestCm: 96, shoulderWidthCm: 42.5, garmentLengthCm: 68 }),
      makeMeasurement("sample-hm-tee", "M", 2, { chestCm: 104, shoulderWidthCm: 44.5, garmentLengthCm: 70 }),
      makeMeasurement("sample-hm-tee", "L", 3, { chestCm: 112, shoulderWidthCm: 46.5, garmentLengthCm: 72 }),
      makeMeasurement("sample-hm-tee", "XL", 4, { chestCm: 120, shoulderWidthCm: 48.5, garmentLengthCm: 74 }),
    ],
  },
  {
    brandName: "Levi's",
    brandSlug: "levis",
    productId: "sample-levis-jeans",
    productName: "Levi's 501 Original Fit Jeans (Sample Chart)",
    categorySlug: "jeans",
    regionalSystem: "US / Straight Denim",
    stretchLevel: "None",
    fabricComposition: "100% Cotton Denim",
    dataQualityStatus: "verified",
    measurements: [
      makeMeasurement("sample-levis-jeans", "30", 1, { waistCm: 79, hipCm: 97, thighCm: 56, inseamCm: 81 }),
      makeMeasurement("sample-levis-jeans", "32", 2, { waistCm: 84, hipCm: 102, thighCm: 59, inseamCm: 81 }),
      makeMeasurement("sample-levis-jeans", "34", 3, { waistCm: 89, hipCm: 107, thighCm: 62, inseamCm: 81 }),
      makeMeasurement("sample-levis-jeans", "36", 4, { waistCm: 94, hipCm: 112, thighCm: 65, inseamCm: 81 }),
    ],
  },
  {
    brandName: "Adidas",
    brandSlug: "adidas",
    productId: "sample-adidas-hoodie",
    productName: "Adidas Essentials Fleece Hoodie (Sample Chart)",
    categorySlug: "hoodies",
    regionalSystem: "US / Athletic Regular",
    stretchLevel: "Low",
    fabricComposition: "70% Cotton, 30% Recycled Polyester",
    dataQualityStatus: "verified",
    measurements: [
      makeMeasurement("sample-adidas-hoodie", "S", 1, { chestCm: 104, shoulderWidthCm: 45, garmentLengthCm: 68 }),
      makeMeasurement("sample-adidas-hoodie", "M", 2, { chestCm: 112, shoulderWidthCm: 47, garmentLengthCm: 70 }),
      makeMeasurement("sample-adidas-hoodie", "L", 3, { chestCm: 120, shoulderWidthCm: 49, garmentLengthCm: 72 }),
      makeMeasurement("sample-adidas-hoodie", "XL", 4, { chestCm: 128, shoulderWidthCm: 51, garmentLengthCm: 74 }),
    ],
  },
  {
    brandName: "ASKET",
    brandSlug: "asket",
    productId: "asket-the-tshirt",
    productName: "ASKET The T-Shirt (Published Flat-Lay Doubled)",
    categorySlug: "t-shirts",
    regionalSystem: "SE / Regular Length",
    stretchLevel: "Low",
    fabricComposition: "100% Organic Cotton",
    dataQualityStatus: "verified",
    measurements: [
      makeMeasurement("asket-the-tshirt", "S", 1, { chestCm: 98, garmentLengthCm: 69 }),
      makeMeasurement("asket-the-tshirt", "M", 2, { chestCm: 104, garmentLengthCm: 71 }),
      makeMeasurement("asket-the-tshirt", "L", 3, { chestCm: 110, garmentLengthCm: 73 }),
      makeMeasurement("asket-the-tshirt", "XL", 4, { chestCm: 116, garmentLengthCm: 75 }),
    ],
  },
  {
    brandName: "Colorful Standard",
    brandSlug: "colorful-standard",
    productId: "cs-classic-organic-tee",
    productName: "Colorful Standard Classic Organic Tee (CS1001)",
    categorySlug: "t-shirts",
    regionalSystem: "EU / Pre-Washed Classic",
    stretchLevel: "Low",
    fabricComposition: "100% Organic Cotton",
    dataQualityStatus: "verified",
    measurements: [
      makeMeasurement("cs-classic-organic-tee", "S", 1, { chestCm: 100, garmentLengthCm: 70 }),
      makeMeasurement("cs-classic-organic-tee", "M", 2, { chestCm: 104, garmentLengthCm: 72 }),
      makeMeasurement("cs-classic-organic-tee", "L", 3, { chestCm: 108, garmentLengthCm: 74 }),
      makeMeasurement("cs-classic-organic-tee", "XL", 4, { chestCm: 112, garmentLengthCm: 76 }),
    ],
  },
  {
    brandName: "KOTN",
    brandSlug: "kotn",
    productId: "kotn-essential-crew",
    productName: "KOTN Men's Essential Crew Tee (Published Spec)",
    categorySlug: "t-shirts",
    regionalSystem: "CA / Egyptian Cotton",
    stretchLevel: "Low",
    fabricComposition: "100% Egyptian Cotton",
    dataQualityStatus: "verified",
    measurements: [
      makeMeasurement("kotn-essential-crew", "S", 1, { chestCm: 102, garmentLengthCm: 71 }),
      makeMeasurement("kotn-essential-crew", "M", 2, { chestCm: 112, garmentLengthCm: 73.5 }),
      makeMeasurement("kotn-essential-crew", "L", 3, { chestCm: 117, garmentLengthCm: 76 }),
      makeMeasurement("kotn-essential-crew", "XL", 4, { chestCm: 127, garmentLengthCm: 78.5 }),
    ],
  },
  {
    brandName: "Nudie Jeans",
    brandSlug: "nudie-jeans",
    productId: "nudie-lean-dean",
    productName: "Nudie Jeans Lean Dean (L32 Published Spec)",
    categorySlug: "jeans",
    regionalSystem: "SE / Slim Tapered Denim",
    stretchLevel: "Low",
    fabricComposition: "99% Organic Cotton, 1% Elastane",
    dataQualityStatus: "verified",
    measurements: [
      makeMeasurement("nudie-lean-dean", "30", 1, { waistCm: 80, inseamCm: 81 }),
      makeMeasurement("nudie-lean-dean", "32", 2, { waistCm: 85, inseamCm: 81 }),
      makeMeasurement("nudie-lean-dean", "34", 3, { waistCm: 92, inseamCm: 81 }),
      makeMeasurement("nudie-lean-dean", "36", 4, { waistCm: 98, inseamCm: 81 }),
    ],
  },
];

/**
 * Runs deterministic size comparison across all matching brands for a category.
 */
export function compareBrandsForUser(params: {
  body: NormalisedBodyMeasurements;
  categorySlug: string;
  fitPreference: FitPreferenceKey;
  catalog?: CrossBrandCatalogItem[];
}): CrossBrandComparisonRow[] {
  const { body, categorySlug, fitPreference, catalog = SAMPLE_CROSS_BRAND_CATALOG } = params;
  const matching = catalog.filter(
    (item) => item.categorySlug === categorySlug || categorySlug === "all"
  );

  return matching.map((item) => {
    const garmentSizes = item.measurements.map((m) =>
      normaliseGarmentMeasurements(m.measurement, m.sizeLabel, m.sortOrder)
    );
    const result = computeRecommendation({
      productId: item.productId,
      categorySlug: item.categorySlug,
      isProductVerified:
        item.dataQualityStatus === "verified" ||
        item.dataQualityStatus === "admin_approved" ||
        item.dataQualityStatus === "retailer_supplied",
      stretchLevel: item.stretchLevel,
      body,
      garmentSizes,
      fitPreference,
    });

    return {
      brandName: item.brandName,
      brandSlug: item.brandSlug,
      productId: item.productId,
      productName: item.productName,
      categorySlug: item.categorySlug,
      regionalSystem: item.regionalSystem,
      dataQualityStatus: item.dataQualityStatus,
      recommendedSize: result.primaryRecommendation?.sizeLabel ?? null,
      alternativeSize: result.alternativeRecommendation?.sizeLabel ?? null,
      compatibilityScore: result.primaryRecommendation?.compatibilityScore ?? null,
      confidenceLevel: result.confidenceLevel,
      reason:
        result.primaryRecommendation?.explanation ||
        result.confidenceExplanation ||
        "Insufficient body measurements for this category.",
      result,
    };
  });
}
