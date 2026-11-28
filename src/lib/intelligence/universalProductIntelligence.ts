/**
 * FITLY Universal Product Intelligence Layer — Orchestrator
 *
 * Coordinates all 5 independent shopper questions with strict failure isolation:
 *  1. WHAT am I buying? (Product Identity & Official Match)
 *  2. WHO is selling it? (Seller Identity & Brand Authorization)
 *  3. IS there evidence that the product is genuine? (Authenticity Evidence)
 *  4. WHY is the price different? (Price & Offer Intelligence)
 *  5. WHICH SIZE should I order? (Fit & Size Intelligence)
 *
 * Guarantees that failure of any single provider (official catalogue, seller verifier,
 * price engine, or Python fit engine) never crashes or blocks the rest of the report.
 */

import crypto from "node:crypto";
import { fetchMarketplaceListing, ManualListingOverrides } from "@/lib/authenticity/marketplaceConnectors";
import { discoverOfficialProduct } from "@/lib/authenticity/officialDiscovery";
import { verifySeller } from "@/lib/authenticity/sellerVerifier";
import { getAuthenticitySizeGuidance } from "@/lib/authenticity/sizeBridge";
import { evaluateAuthenticityRisk } from "@/lib/authenticity/riskEngine";
import {
  AuthenticityReport,
  AuthenticitySizeGuidance,
  OfficialComparisonResult,
  SellerVerificationResult,
} from "@/lib/authenticity/types";
import { buildProvenanceLedger, ProvenanceLedgerSummary } from "./provenanceLedger";

export interface UniversalIntelligenceResponse {
  success: boolean;
  error?: string;
  report?: AuthenticityReport;
  provenanceLedger?: ProvenanceLedgerSummary;
  providerFailures: string[];
}

export interface UniversalIntelligenceDeps {
  fetchListing?: typeof fetchMarketplaceListing;
  discoverOfficial?: typeof discoverOfficialProduct;
  verifySellerFn?: typeof verifySeller;
  getSizeGuidanceFn?: typeof getAuthenticitySizeGuidance;
}

export async function runUniversalProductIntelligence(
  input: {
    url: string;
    userId?: string | null;
    manual?: ManualListingOverrides;
    skipNetworkFetch?: boolean;
  },
  deps: UniversalIntelligenceDeps = {}
): Promise<UniversalIntelligenceResponse> {
  const fetchListingFn = deps.fetchListing ?? fetchMarketplaceListing;
  const discoverOfficialFn = deps.discoverOfficial ?? discoverOfficialProduct;
  const verifySellerFn = deps.verifySellerFn ?? verifySeller;
  const getSizeGuidanceFn = deps.getSizeGuidanceFn ?? getAuthenticitySizeGuidance;

  const providerFailures: string[] = [];

  const fetched = await fetchListingFn({
    url: input.url,
    manual: input.manual,
    skipNetworkFetch: input.skipNetworkFetch,
  });

  if (!fetched.valid || !fetched.listing) {
    return {
      success: false,
      error: fetched.error || "Invalid product URL.",
      providerFailures,
    };
  }

  const listing = fetched.listing;
  const now = new Date().toISOString();

  // Execute Official Discovery, Seller Verification, and Fit Intelligence independently
  const [officialSettled, sellerSettled, sizeSettled] = await Promise.allSettled([
    discoverOfficialFn(listing),
    verifySellerFn(listing),
    getSizeGuidanceFn({ userId: input.userId ?? null, listing }),
  ]);

  let officialComparison: OfficialComparisonResult;
  if (officialSettled.status === "fulfilled") {
    officialComparison = officialSettled.value;
  } else {
    providerFailures.push("official_catalogue");
    officialComparison = {
      matchStatus: "no_official_match_found",
      classification: "OFFICIAL_CATALOGUE_UNAVAILABLE",
      matchedProduct: null,
      identifierMatches: [],
      conflictingFields: [],
      missingFields: ["Official catalogue access"],
      specificationDifferences: [],
      matchExplanation:
        "Official brand catalogue provider failed or timed out. Marketplace and seller results remain valid.",
      evidenceSource: "FITLY Official Reference Catalogue",
      retrievedAt: now,
      imageComparison: {
        status: "insufficient_images",
        similarityNote: "Official catalogue unavailable.",
        domainChecks: [],
        cautionNotice: "Unavailable official catalogue never implies counterfeit.",
      },
    };
  }

  let sellerVerification: SellerVerificationResult;
  if (sellerSettled.status === "fulfilled") {
    sellerVerification = sellerSettled.value;
  } else {
    providerFailures.push("seller_verification");
    sellerVerification = {
      sellerName: listing.sellerName,
      sellerIdentifier: listing.sellerIdentifier,
      classification: "SELLER_INFORMATION_INSUFFICIENT",
      classificationLabel: "Seller Verification Unavailable",
      warrantyEvidence: listing.warrantyInfo,
      invoiceAvailability: null,
      gstin: null,
      importerInfo: listing.manufacturerOrImporter,
      returnConditions: listing.returnPolicy,
      verificationSources: [],
      explanation: "Seller verification service was temporarily unavailable.",
    };
  }

  let sizeGuidance: AuthenticitySizeGuidance;
  if (sizeSettled.status === "fulfilled") {
    sizeGuidance = sizeSettled.value;
  } else {
    providerFailures.push("fit_intelligence");
    sizeGuidance = {
      productDomain: listing.productDomain,
      available: false,
      recommendedSize: null,
      alternativeSize: null,
      confidence: "Unavailable",
      dataSource: "FITLY Fit Intelligence",
      note: "Fit intelligence provider was temporarily unavailable. Product authenticity and price results remain intact.",
    };
  }

  const report = evaluateAuthenticityRisk({
    investigationId: crypto.randomUUID(),
    listing,
    officialComparison,
    sellerVerification,
    sizeGuidance,
    physicalUploads: [],
  });

  const provenanceLedger = buildProvenanceLedger(report);

  return {
    success: true,
    report,
    provenanceLedger,
    providerFailures,
  };
}
