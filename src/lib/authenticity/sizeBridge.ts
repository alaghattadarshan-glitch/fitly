/**
 * FITLY Authenticity -> Size Intelligence Bridge
 *
 * Keeps product authenticity strictly separate from size suitability.
 * Recommends footwear or clothing size from the user's latest body profile.
 */

import { measurementRepository } from "@/lib/db/repositories/measurementRepository";
import { normaliseBodyMeasurements } from "@/lib/sizing/recommendationEngine";
import { compareBrandsForUser } from "@/lib/sizing/crossBrandAnalyzer";
import { AuthenticitySizeGuidance, MarketplaceListingData } from "./types";

export async function getAuthenticitySizeGuidance(params: {
  userId: string | null;
  listing: MarketplaceListingData;
}): Promise<AuthenticitySizeGuidance> {
  const { userId, listing } = params;

  if (listing.productDomain === "electronics" || listing.productDomain === "accessories") {
    return {
      productDomain: listing.productDomain,
      available: false,
      recommendedSize: null,
      alternativeSize: null,
      confidence: "N/A",
      dataSource: "Not applicable",
      note: "Size recommendation is not applicable for electronics or one-size accessories.",
    };
  }

  if (!userId) {
    return {
      productDomain: listing.productDomain,
      available: false,
      recommendedSize: null,
      alternativeSize: null,
      confidence: "Profile Required",
      dataSource: "FITLY Body Profile",
      note: "Sign in and save your body measurements to see personalized size suitability separately from authenticity.",
    };
  }

  const row = await measurementRepository.getMeasurementsByUserId(userId);
  if (!row) {
    return {
      productDomain: listing.productDomain,
      available: false,
      recommendedSize: null,
      alternativeSize: null,
      confidence: "Profile Incomplete",
      dataSource: "FITLY Body Profile",
      note: "Enter your measurements in Body Profile to receive size guidance for this item.",
    };
  }

  if (listing.productDomain === "footwear") {
    const footLengthCm = (row as unknown as Record<string, unknown>).foot_length_cm as number | undefined;
    if (typeof footLengthCm === "number" && footLengthCm >= 18 && footLengthCm <= 35) {
      // Standard UK/US/EU conversion from Mondopoint foot length (cm)
      const uk = Math.round((footLengthCm - 21.5) * 1.25 * 2) / 2;
      const clampedUk = Math.max(4, Math.min(13, uk));
      return {
        productDomain: "footwear",
        available: true,
        recommendedSize: `UK ${clampedUk} (EU ${Math.round(clampedUk + 33)})`,
        alternativeSize: `UK ${clampedUk + 0.5}`,
        confidence: "Moderate (Brand-Chart Reference)",
        dataSource: `${listing.brandName || "Standard"} Footwear Reference Chart`,
        note: `Estimated from foot length ${footLengthCm} cm. Confirm brand-specific last width if between sizes.`,
      };
    }
    return {
      productDomain: "footwear",
      available: false,
      recommendedSize: null,
      alternativeSize: null,
      confidence: "Foot Length Required",
      dataSource: "Brand Footwear UK/US/EU Chart",
      note: "Footwear sizing requires foot length (cm) and UK/US/EU brand chart data. Authenticity assessment is independent of size fit.",
    };
  }

  const body = normaliseBodyMeasurements({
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
  });

  const brandMatches = compareBrandsForUser({
    body,
    categorySlug: "t-shirts",
    fitPreference: "Regular",
  });
  const matchingBrand = brandMatches.find(
    (b) => listing.brandName && b.brandName.toLowerCase() === listing.brandName.toLowerCase()
  );

  if (matchingBrand && matchingBrand.recommendedSize) {
    return {
      productDomain: "clothing",
      available: true,
      recommendedSize: matchingBrand.recommendedSize,
      alternativeSize: matchingBrand.alternativeSize,
      confidence: matchingBrand.confidenceLevel,
      dataSource: `${matchingBrand.brandName} Reference Size Chart`,
      note: `${matchingBrand.reason} (Note: Size suitability is evaluated independently of product authenticity.)`,
    };
  }

  return {
    productDomain: "clothing",
    available: false,
    recommendedSize: null,
    alternativeSize: null,
    confidence: "Chart Unavailable",
    dataSource: "FITLY Size Engine",
    note: "No verified garment size chart found for this specific product yet. Use Find My Size to paste a custom chart.",
  };
}
