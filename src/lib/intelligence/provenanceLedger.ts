/**
 * FITLY Universal Product Data Provenance Ledger
 *
 * Categorizes every report section's inputs into the 7 canonical origins:
 *  - LIVE_MARKETPLACE_DATA
 *  - OFFICIAL_BRAND_DATA
 *  - AUTHORIZED_RETAILER_DATA
 *  - SEEDED_DEVELOPMENT_DATA
 *  - USER_PROVIDED_INFORMATION
 *  - FITLY_DERIVED_CALCULATION
 *  - UNAVAILABLE_INFORMATION
 */

import { AuthenticityReport } from "@/lib/authenticity/types";
import { UniversalProvenanceOrigin } from "./brandChartIngestion";

export interface ProvenanceLedgerEntry {
  field: string;
  origin: UniversalProvenanceOrigin;
  sourceName: string;
  sourceUrl: string | null;
  retrievedAt: string;
  verificationStatus: "verified" | "unverified" | "disputed";
  note: string;
}

export interface ProvenanceLedgerSummary {
  liveData: ProvenanceLedgerEntry[];
  officialBrandData: ProvenanceLedgerEntry[];
  retailerData: ProvenanceLedgerEntry[];
  seededData: ProvenanceLedgerEntry[];
  userProvidedData: ProvenanceLedgerEntry[];
  derivedCalculations: ProvenanceLedgerEntry[];
  unavailableSources: ProvenanceLedgerEntry[];
}

export function buildProvenanceLedger(report: AuthenticityReport): ProvenanceLedgerSummary {
  const now = report.createdAt || new Date().toISOString();
  const entries: ProvenanceLedgerEntry[] = [];

  // 1. Marketplace / Retailer listing data
  entries.push({
    field: "Product Listing & Pricing",
    origin:
      report.listing.retrievalStatus === "blocked_or_unavailable"
        ? "UNAVAILABLE_INFORMATION"
        : report.listing.retrievalStatus === "manual_only"
          ? "USER_PROVIDED_INFORMATION"
          : report.listing.marketplace === "official_brand"
            ? "OFFICIAL_BRAND_DATA"
            : "LIVE_MARKETPLACE_DATA",
    sourceName: report.listing.marketplaceLabel,
    sourceUrl: report.listing.listingUrl,
    retrievedAt: report.listing.lastCheckedAt,
    verificationStatus: report.listing.marketplace === "official_brand" ? "verified" : "unverified",
    note: report.listing.retrievalNote,
  });

  // 2. Official brand catalogue comparison
  const matched = report.officialComparison.matchedProduct;
  if (matched) {
    const isSeeded = matched.dataOrigin === "seeded_development_data";
    entries.push({
      field: "Official Brand Catalogue Match",
      origin: isSeeded ? "SEEDED_DEVELOPMENT_DATA" : "OFFICIAL_BRAND_DATA",
      sourceName: matched.sourceName,
      sourceUrl: matched.officialUrl,
      retrievedAt: report.officialComparison.retrievedAt,
      verificationStatus: isSeeded ? "unverified" : matched.verificationStatus,
      note: report.officialComparison.matchExplanation,
    });
  } else {
    entries.push({
      field: "Official Brand Catalogue Match",
      origin: "UNAVAILABLE_INFORMATION",
      sourceName: report.officialComparison.evidenceSource,
      sourceUrl: null,
      retrievedAt: report.officialComparison.retrievedAt,
      verificationStatus: "unverified",
      note: report.officialComparison.matchExplanation,
    });
  }

  // 3. Seller Trust
  entries.push({
    field: "Seller Authorization & Identity",
    origin:
      report.sellerVerification.classification === "SELLER_INFORMATION_INSUFFICIENT"
        ? "UNAVAILABLE_INFORMATION"
        : report.sellerVerification.verificationSources[0]?.sourceName.includes("Seeded")
          ? "SEEDED_DEVELOPMENT_DATA"
          : report.sellerVerification.classification === "AUTHORIZED_SELLER_VERIFIED"
            ? "OFFICIAL_BRAND_DATA"
            : "LIVE_MARKETPLACE_DATA",
    sourceName: report.sellerVerification.verificationSources[0]?.sourceName || report.listing.marketplaceLabel,
    sourceUrl: report.sellerVerification.verificationSources[0]?.sourceUrl || report.listing.listingUrl,
    retrievedAt: report.sellerVerification.verificationSources[0]?.retrievedAt || now,
    verificationStatus:
      report.sellerVerification.verificationSources[0]?.verificationStatus === "verified" ? "verified" : "unverified",
    note: report.sellerVerification.explanation,
  });

  // 4. Price Intelligence
  entries.push({
    field: "Price & Offer Calculations",
    origin:
      report.priceIntelligence.marketplaceSellingPriceInr !== null
        ? "FITLY_DERIVED_CALCULATION"
        : "UNAVAILABLE_INFORMATION",
    sourceName: "FITLY Price Intelligence Engine",
    sourceUrl: null,
    retrievedAt: now,
    verificationStatus: "unverified",
    note: report.priceIntelligence.priceExplanationText,
  });

  // 5. Fit & Size Guidance
  entries.push({
    field: "Size & Fit Recommendation",
    origin: report.sizeGuidance.available ? "FITLY_DERIVED_CALCULATION" : "UNAVAILABLE_INFORMATION",
    sourceName: report.sizeGuidance.dataSource,
    sourceUrl: null,
    retrievedAt: now,
    verificationStatus: report.sizeGuidance.available ? "verified" : "unverified",
    note: report.sizeGuidance.note,
  });

  return {
    liveData: entries.filter((e) => e.origin === "LIVE_MARKETPLACE_DATA"),
    officialBrandData: entries.filter((e) => e.origin === "OFFICIAL_BRAND_DATA"),
    retailerData: entries.filter((e) => e.origin === "AUTHORIZED_RETAILER_DATA"),
    seededData: entries.filter((e) => e.origin === "SEEDED_DEVELOPMENT_DATA"),
    userProvidedData: entries.filter((e) => e.origin === "USER_PROVIDED_INFORMATION"),
    derivedCalculations: entries.filter((e) => e.origin === "FITLY_DERIVED_CALCULATION"),
    unavailableSources: entries.filter((e) => e.origin === "UNAVAILABLE_INFORMATION"),
  };
}
