/**
 * FITLY Evidence-Based Authenticity Risk Engine
 *
 * Aggregates independent evidence across product identity, official catalogue
 * match, specification consistency, seller authorization, and physical uploads.
 *
 * Internal Evidence Score (0-100):
 *  - Explicitly documented internal heuristic summarizing evidence weight.
 *  - NOT a statistically validated probability of physical authenticity.
 *  - Missing data is separated from contradicting evidence.
 *  - Never classifies a product as counterfeit solely because a seller is unauthorized.
 */

import {
  AuthenticityAssessmentOutcome,
  AuthenticityEvidenceItem,
  AuthenticityReport,
  AuthenticitySizeGuidance,
  MarketplaceListingData,
  OfficialComparisonResult,
  PhysicalUploadVerification,
  SellerVerificationResult,
} from "./types";

export const FITLY_AUTHENTICITY_DISCLAIMER =
  "FITLY provides an evidence-based product verification assessment using available public and permitted information. It is not an official brand authentication service. A definitive physical authentication may require confirmation from the manufacturer or an authorized inspection service.";

export function evaluateAuthenticityRisk(params: {
  investigationId: string;
  listing: MarketplaceListingData;
  officialComparison: OfficialComparisonResult;
  sellerVerification: SellerVerificationResult;
  physicalUploads?: PhysicalUploadVerification[];
  sizeGuidance: AuthenticitySizeGuidance;
}): AuthenticityReport {
  const { investigationId, listing, officialComparison, sellerVerification, physicalUploads = [], sizeGuidance } = params;
  const now = new Date().toISOString();
  const evidenceItems: AuthenticityEvidenceItem[] = [];
  const warningsAndMissing: string[] = [];

  let score = 35; // Neutral baseline

  // 1. Official product & article number match
  if (officialComparison.matchStatus === "exact_article_match" && officialComparison.matchedProduct) {
    score += 30;
    evidenceItems.push({
      id: "ev-official-exact",
      dimension: "Official Catalogue & Article Match",
      polarity: "supporting",
      summary: `Matches official ${officialComparison.matchedProduct.brandName} record (${officialComparison.matchedProduct.articleNumber || officialComparison.matchedProduct.modelNumber}).`,
      sourceName: officialComparison.matchedProduct.sourceName,
      sourceType: "official_catalogue",
      sourceUrl: officialComparison.matchedProduct.officialUrl,
      retrievedAt: now,
      verificationStatus: officialComparison.matchedProduct.verificationStatus,
    });
  } else if (officialComparison.matchStatus === "partial_attribute_match" && officialComparison.matchedProduct) {
    score += 15;
    evidenceItems.push({
      id: "ev-official-partial",
      dimension: "Official Product Title Alignment",
      polarity: "supporting",
      summary: `Partially matches official record "${officialComparison.matchedProduct.productName}", but exact article number was not confirmed.`,
      sourceName: officialComparison.matchedProduct.sourceName,
      sourceType: "official_catalogue",
      sourceUrl: officialComparison.matchedProduct.officialUrl,
      retrievedAt: now,
      verificationStatus: "unverified",
    });
  } else {
    warningsAndMissing.push("No exact official brand catalogue record was matched for the supplied identifiers.");
    evidenceItems.push({
      id: "ev-official-missing",
      dimension: "Official Catalogue Match",
      polarity: "missing",
      summary: "No matching official catalogue record found. Absence of a match does not prove a counterfeit item.",
      sourceName: "FITLY Official Reference Catalogue",
      sourceType: "official_catalogue",
      sourceUrl: null,
      retrievedAt: now,
      verificationStatus: "unverified",
    });
  }

  // 2. Specification & colourway discrepancies
  if (officialComparison.specificationDifferences.length > 0) {
    score -= 20;
    for (const diff of officialComparison.specificationDifferences) {
      warningsAndMissing.push(diff);
      evidenceItems.push({
        id: `ev-diff-${evidenceItems.length}`,
        dimension: "Specification Consistency",
        polarity: "contradicting",
        summary: `FITLY identified a discrepancy that requires further verification: ${diff}`,
        sourceName: "FITLY Specification Comparator",
        sourceType: "official_catalogue",
        sourceUrl: officialComparison.matchedProduct?.officialUrl || null,
        retrievedAt: now,
        verificationStatus: "disputed",
      });
    }
  }

  // 3. Seller authorization evidence
  if (sellerVerification.classification === "AUTHORIZED_SELLER_VERIFIED") {
    score += 25;
    evidenceItems.push({
      id: "ev-seller-auth",
      dimension: "Seller Authorization",
      polarity: "supporting",
      summary: sellerVerification.explanation,
      sourceName: sellerVerification.verificationSources[0]?.sourceName || "Authorized Seller Directory",
      sourceType: "authorized_seller_directory",
      sourceUrl: sellerVerification.verificationSources[0]?.sourceUrl || null,
      retrievedAt: now,
      verificationStatus: "verified",
    });
  } else if (sellerVerification.classification === "SELLER_IDENTITY_VERIFIED_AUTH_UNKNOWN") {
    score += 5;
    warningsAndMissing.push("Seller authorization could not be independently verified against official brand distributor lists.");
    evidenceItems.push({
      id: "ev-seller-unknown",
      dimension: "Seller Authorization",
      polarity: "unverified_claim",
      summary: sellerVerification.explanation,
      sourceName: listing.marketplaceLabel,
      sourceType: "marketplace_listing",
      sourceUrl: listing.listingUrl,
      retrievedAt: now,
      verificationStatus: "unverified",
    });
  } else {
    warningsAndMissing.push("Seller identity or authorization information is missing or insufficient.");
    evidenceItems.push({
      id: "ev-seller-missing",
      dimension: "Seller Identity",
      polarity: "missing",
      summary: sellerVerification.explanation,
      sourceName: listing.marketplaceLabel,
      sourceType: "marketplace_listing",
      sourceUrl: listing.listingUrl,
      retrievedAt: now,
      verificationStatus: "unverified",
    });
  }

  // 4. Physical upload / OCR mismatch flags
  let physicalMismatchCount = 0;
  for (const upload of physicalUploads) {
    if (upload.mismatchFlags.length > 0) {
      physicalMismatchCount += upload.mismatchFlags.length;
      score -= 25;
      for (const flag of upload.mismatchFlags) {
        warningsAndMissing.push(flag);
        evidenceItems.push({
          id: `ev-phys-${evidenceItems.length}`,
          dimension: "Physical Label / OCR Comparison",
          polarity: "contradicting",
          summary: flag,
          sourceName: `User Upload (${upload.uploadType})`,
          sourceType: "user_physical_upload",
          sourceUrl: null,
          retrievedAt: upload.createdAt,
          verificationStatus: "disputed",
        });
      }
    } else if (upload.extractedArticleNumber || upload.extractedModelNumber) {
      score += 10;
      evidenceItems.push({
        id: `ev-phys-ok-${evidenceItems.length}`,
        dimension: "Physical Label / OCR Comparison",
        polarity: "supporting",
        summary: `Physical upload (${upload.uploadType}) identifier ${upload.extractedArticleNumber || upload.extractedModelNumber} aligns with listing.`,
        sourceName: `User Upload (${upload.uploadType})`,
        sourceType: "user_physical_upload",
        sourceUrl: null,
        retrievedAt: upload.createdAt,
        verificationStatus: "verified",
      });
    }
  }

  // 5. Missing listing retrieval warning
  if (listing.retrievalStatus === "blocked_or_unavailable") {
    warningsAndMissing.push(listing.retrievalNote);
  }

  const clampedScore = Math.max(0, Math.min(100, Math.round(score)));
  const contradictingCount = evidenceItems.filter((e) => e.polarity === "contradicting").length;

  let outcome: AuthenticityAssessmentOutcome;
  let outcomeHeadline: string;

  if (contradictingCount >= 2 || (contradictingCount >= 1 && physicalMismatchCount >= 1 && officialComparison.matchStatus !== "exact_article_match")) {
    outcome = "STRONG_COUNTERFEIT_INDICATORS";
    outcomeHeadline = "Strong Counterfeit / Misrepresentation Indicators Detected — Requires Review";
  } else if (contradictingCount >= 1) {
    outcome = "POTENTIAL_RISK_INDICATORS";
    outcomeHeadline = "Potential Risk Indicators — Discrepancy Requires Further Verification";
  } else if (!listing.productTitle && !listing.brandName) {
    outcome = "INSUFFICIENT_EVIDENCE";
    outcomeHeadline = "Insufficient Evidence — Unable to Establish a Reliable Conclusion";
  } else if (
    officialComparison.matchStatus === "exact_article_match" &&
    sellerVerification.classification === "AUTHORIZED_SELLER_VERIFIED"
  ) {
    outcome = "STRONG_SUPPORTING_EVIDENCE";
    outcomeHeadline = "Strong Supporting Evidence Across Official & Seller Records";
  } else if (
    officialComparison.matchStatus !== "no_official_match_found" ||
    sellerVerification.classification === "AUTHORIZED_SELLER_VERIFIED"
  ) {
    outcome = "PARTIAL_SUPPORTING_EVIDENCE";
    outcomeHeadline = "Partial Supporting Evidence — Some Verification Details Missing";
  } else {
    outcome = "INSUFFICIENT_EVIDENCE";
    outcomeHeadline = "Insufficient Evidence — Provide Article Number or Seller Details";
  }

  const verifiedSummary = evidenceItems.filter((e) => e.polarity === "supporting").map((e) => e.summary);
  const unverifiedSummary = evidenceItems
    .filter((e) => e.polarity === "missing" || e.polarity === "unverified_claim")
    .map((e) => e.summary);

  return {
    investigationId,
    listing,
    officialComparison,
    sellerVerification,
    evidenceItems,
    internalEvidenceScore: clampedScore,
    scoreMethodologyNote:
      "Internal Evidence Score (0–100) reflects weighted deterministic checks across official identifier match, spec consistency, seller authorization, and physical label alignment. It is NOT a statistically validated probability of physical authenticity.",
    outcome,
    outcomeHeadline,
    warningsAndMissing,
    recommendation: {
      verifiedSummary: verifiedSummary.length > 0 ? verifiedSummary : ["No independent authoritative records matched yet."],
      unverifiedSummary,
      prePurchaseChecklist: [
        "Verify the manufacturer article/model number on the box and inside product tag upon delivery.",
        "Ensure a GST tax invoice is provided in the seller's legal name.",
        "Confirm return/replacement window before removing brand hang-tags.",
      ],
      shouldContactBrand:
        sellerVerification.classification !== "AUTHORIZED_SELLER_VERIFIED" || contradictingCount > 0,
      warrantyAdvice:
        sellerVerification.warrantyEvidence ||
        "Confirm with the brand's Indian customer support whether purchases from this seller qualify for manufacturer warranty.",
    },
    sizeGuidance,
    physicalUploads,
    stagesCompleted: [
      {
        stage: "1. Reading product listing",
        status: listing.retrievalStatus === "blocked_or_unavailable" ? "partial" : "completed",
        detail: listing.retrievalNote,
      },
      {
        stage: "2. Identifying brand and model",
        status: listing.brandName ? "completed" : "partial",
        detail: listing.brandName ? `Identified ${listing.brandName}` : "Brand not detected automatically",
      },
      {
        stage: "3. Searching official product catalogue",
        status: officialComparison.matchStatus === "no_official_match_found" ? "partial" : "completed",
        detail: officialComparison.matchedProduct
          ? `Matched ${officialComparison.matchedProduct.productName}`
          : "No exact official record found",
      },
      {
        stage: "4. Comparing product identifiers",
        status: officialComparison.identifierMatches.length > 0 ? "completed" : "partial",
        detail:
          officialComparison.identifierMatches[0] || "Article/model number not verified against official catalog",
      },
      {
        stage: "5. Checking seller information",
        status: sellerVerification.sellerName ? "completed" : "unavailable",
        detail: sellerVerification.classificationLabel,
      },
      {
        stage: "6. Analysing supporting evidence",
        status: "completed",
        detail: `${evidenceItems.length} evidence items evaluated`,
      },
      {
        stage: "7. Preparing verification report",
        status: "completed",
        detail: outcomeHeadline,
      },
    ],
    disclaimer: FITLY_AUTHENTICITY_DISCLAIMER,
    adminReviewStatus: outcome === "STRONG_COUNTERFEIT_INDICATORS" ? "pending_review" : "none",
    createdAt: now,
  };
}
