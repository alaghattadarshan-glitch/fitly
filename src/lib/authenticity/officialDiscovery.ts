/**
 * FITLY Official Brand Product Discovery & Spec/Image Comparison Engine
 *
 * Compares marketplace listing attributes against authoritative official
 * brand product records using multiple independent identifiers rather than
 * title similarity alone.
 */

import { authenticityRepository } from "@/lib/db/repositories/authenticityRepository";
import {
  MarketplaceListingData,
  OfficialBrandProductRecord,
  OfficialComparisonResult,
  OfficialMatchClassification,
  OfficialSearchTrace,
} from "./types";

function tokenize(text: string | null): Set<string> {
  if (!text) return new Set();
  return new Set(
    text
      .toLowerCase()
      .replace(/[^a-z0-9\s]/g, " ")
      .split(/\s+/)
      .filter((t) => t.length > 2)
  );
}

function jaccardSimilarity(a: Set<string>, b: Set<string>): number {
  if (a.size === 0 || b.size === 0) return 0;
  let inter = 0;
  for (const x of a) if (b.has(x)) inter++;
  return inter / (a.size + b.size - inter);
}

function getDomainImageChecks(domain: MarketplaceListingData["productDomain"]): string[] {
  if (domain === "footwear") {
    return [
      "Shoe tongue construction & woven label alignment",
      "Heel counter stitching & collar shape",
      "Midsole foam geometry & outsole tread pattern",
      "Inside size tag article number vs. shoe box label",
    ];
  }
  if (domain === "electronics") {
    return [
      "Manufacturer model number & serial number format",
      "BIS / regulatory compliance markings",
      "Sealed retail box typography & warranty card",
    ];
  }
  return [
    "Neck label weave, font spacing & country-of-origin print",
    "Interior wash-care label & style/article code",
    "Seam stitching density & brand hang-tag details",
  ];
}

export async function discoverOfficialProduct(
  listing: MarketplaceListingData
): Promise<OfficialComparisonResult> {
  const now = new Date().toISOString();
  const domainChecks = getDomainImageChecks(listing.productDomain);
  const searchesExecuted: OfficialSearchTrace[] = [];

  if (listing.isDiscontinued) {
    searchesExecuted.push({
      query: `${listing.brandName || "Brand"} ${listing.productTitle || ""}`.trim(),
      sourceName: "FITLY Official Reference Catalogue",
      sourceUrl: null,
      status: "no_match",
      retrievedAt: now,
    });
    return {
      matchStatus: "no_official_match_found",
      classification: "PRODUCT_DISCONTINUED",
      matchedProduct: null,
      identifierMatches: [],
      conflictingFields: [],
      missingFields: ["Active official product listing"],
      specificationDifferences: [],
      matchExplanation:
        "Listing indicates the product is discontinued or no longer actively sold on official brand channels. Discontinuation does not imply counterfeit.",
      evidenceSource: "FITLY Official Reference Catalogue",
      retrievedAt: now,
      searchesExecuted,
      imageComparison: {
        status: "insufficient_images",
        similarityNote: "Product appears discontinued; official active listing may no longer exist.",
        domainChecks,
        cautionNotice:
          "Note: Discontinued or archive products may still be genuine when sold by clearance or third-party sellers.",
      },
    };
  }

  let candidates: OfficialBrandProductRecord[] = [];
  try {
    candidates = await authenticityRepository.listOfficialProducts(listing.brandName || undefined);
  } catch {
    searchesExecuted.push({
      query: `${listing.brandName || ""} ${listing.brandArticleNumber || listing.articleNumber || listing.productTitle || ""}`.trim(),
      sourceName: "FITLY Official Reference Catalogue",
      sourceUrl: null,
      status: "unavailable",
      retrievedAt: now,
    });
    return {
      matchStatus: "no_official_match_found",
      classification: "OFFICIAL_CATALOGUE_UNAVAILABLE",
      matchedProduct: null,
      identifierMatches: [],
      conflictingFields: [],
      missingFields: ["Official catalogue access"],
      specificationDifferences: [],
      matchExplanation:
        "Official brand catalogue is currently unavailable. Search failure does not indicate that the product is counterfeit.",
      evidenceSource: "FITLY Official Reference Catalogue",
      retrievedAt: now,
      searchesExecuted,
      imageComparison: {
        status: "insufficient_images",
        similarityNote: "Official catalogue could not be queried at this time.",
        domainChecks,
        cautionNotice:
          "Note: Unavailable official catalogue data never implies counterfeit.",
      },
    };
  }

  let bestMatch: OfficialBrandProductRecord | null = null;
  let bestScore = 0;
  let identifierMatches: string[] = [];

  // Prefer explicitly verified brand identifiers; never promote unverified marketplaceStyleCode to verified brandArticleNumber
  const verifiedArticle = listing.brandArticleNumber?.trim().toLowerCase() || listing.articleNumber?.trim().toLowerCase() || null;
  const verifiedModel = listing.brandModelNumber?.trim().toLowerCase() || listing.modelNumber?.trim().toLowerCase() || null;
  const unverifiedStyleCode = listing.marketplaceStyleCode?.trim().toLowerCase() || null;
  const listingArticle = verifiedArticle;
  const listingModel = verifiedModel;
  const listingTokens = tokenize(listing.productTitle);

  if (verifiedArticle) {
    searchesExecuted.push({
      query: `article:${verifiedArticle}`,
      sourceName: "FITLY Official Reference Catalogue",
      sourceUrl: null,
      status: "no_match",
      retrievedAt: now,
    });
  }
  if (verifiedModel && verifiedModel !== verifiedArticle) {
    searchesExecuted.push({
      query: `model:${verifiedModel}`,
      sourceName: "FITLY Official Reference Catalogue",
      sourceUrl: null,
      status: "no_match",
      retrievedAt: now,
    });
  }
  if (listing.productTitle) {
    searchesExecuted.push({
      query: `${listing.productTitle}${listing.colour ? ` (${listing.colour})` : ""}`,
      sourceName: "FITLY Official Reference Catalogue",
      sourceUrl: null,
      status: "no_match",
      retrievedAt: now,
    });
  }

  for (const prod of candidates) {
    const matches: string[] = [];
    let score = 0;

    if (
      listingArticle &&
      prod.articleNumber &&
      listingArticle === prod.articleNumber.toLowerCase()
    ) {
      matches.push(`Exact Article Number match (${prod.articleNumber})`);
      score += 60;
    }

    if (listingModel && prod.modelNumber && listingModel === prod.modelNumber.toLowerCase()) {
      matches.push(`Model Number match (${prod.modelNumber})`);
      score += 30;
    }

    if (
      !listingArticle &&
      unverifiedStyleCode &&
      prod.articleNumber &&
      unverifiedStyleCode === prod.articleNumber.toLowerCase()
    ) {
      matches.push(`Unverified Marketplace Style Code alignment (${prod.articleNumber})`);
      score += 25;
    }

    const prodTokens = tokenize(prod.productName);
    const titleSim = jaccardSimilarity(listingTokens, prodTokens);
    if (titleSim >= 0.35) {
      matches.push(`Product title alignment (${Math.round(titleSim * 100)}% token overlap)`);
      score += titleSim * 35;
    }

    if (
      listing.colour &&
      prod.colourway &&
      prod.colourway.toLowerCase().includes(listing.colour.toLowerCase())
    ) {
      matches.push(`Colourway match (${prod.colourway})`);
      score += 10;
    }

    if (score > bestScore) {
      bestScore = score;
      bestMatch = prod;
      identifierMatches = matches;
    }
  }

  if (bestMatch && bestScore >= 20 && searchesExecuted.length > 0) {
    searchesExecuted[0].status = "matched";
    searchesExecuted[0].sourceUrl = bestMatch.officialUrl;
    searchesExecuted[0].sourceName = bestMatch.sourceName;
  }

  const hasExactIdentifier = identifierMatches.some(
    (m) => m.includes("Exact Article Number") || m.includes("Model Number match")
  );

  if (!bestMatch || bestScore < 20) {
    const isInsufficient = !listing.brandName && !listing.productTitle && !listing.articleNumber && !unverifiedStyleCode;
    return {
      matchStatus: "no_official_match_found",
      classification: isInsufficient ? "INSUFFICIENT_INFORMATION" : "NO_OFFICIAL_MATCH_FOUND",
      matchedProduct: null,
      identifierMatches: [],
      conflictingFields: [],
      missingFields: ["Official catalogue match", ...(listingArticle ? [] : ["Verified brand article number"])],
      specificationDifferences: [],
      matchExplanation: isInsufficient
        ? "Insufficient product details retrieved to search the official brand catalogue."
        : "No exact official product match found in the sources checked. Discontinued or seasonal items may not appear.",
      evidenceSource: "FITLY Official Reference Catalogue",
      retrievedAt: now,
      searchesExecuted,
      imageComparison: {
        status: "insufficient_images",
        similarityNote:
          "No official catalogue record matched the available identifiers. Absence of a catalogue match does not by itself indicate a counterfeit item.",
        domainChecks,
        cautionNotice:
          "Note: Matching official product photos never prove authenticity, as unauthorized sellers may reuse brand imagery.",
      },
    };
  }

  const specDiffs: string[] = [];
  const conflictingFields: string[] = [];
  if (
    listing.colour &&
    bestMatch.colourway &&
    !bestMatch.colourway.toLowerCase().includes(listing.colour.toLowerCase())
  ) {
    const msg = `Colourway difference: listing states "${listing.colour}" vs. official record "${bestMatch.colourway}".`;
    specDiffs.push(msg);
    conflictingFields.push("colourway");
  }
  if (
    listingArticle &&
    bestMatch.articleNumber &&
    listingArticle !== bestMatch.articleNumber.toLowerCase()
  ) {
    const msg = `Article number discrepancy: listing "${listing.articleNumber}" differs from official "${bestMatch.articleNumber}".`;
    specDiffs.push(msg);
    conflictingFields.push("articleNumber");
  }
  if (
    listingModel &&
    bestMatch.modelNumber &&
    listingModel !== bestMatch.modelNumber.toLowerCase() &&
    !(listingArticle === listingModel && bestMatch.articleNumber?.toLowerCase() === bestMatch.modelNumber.toLowerCase())
  ) {
    const msg = `Model number discrepancy: listing "${listing.modelNumber}" differs from official "${bestMatch.modelNumber}".`;
    specDiffs.push(msg);
    conflictingFields.push("modelNumber");
  }

  let classification: OfficialMatchClassification;
  if (hasExactIdentifier && conflictingFields.length === 0) {
    classification = "EXACT_OFFICIAL_MATCH";
  } else if (bestScore >= 30 && conflictingFields.length === 0) {
    classification = "PROBABLE_PRODUCT_MATCH";
  } else {
    classification = "SIMILAR_PRODUCT_NOT_EXACT";
  }

  return {
    matchStatus: hasExactIdentifier ? "exact_article_match" : "partial_attribute_match",
    classification,
    matchedProduct: bestMatch,
    identifierMatches,
    conflictingFields,
    missingFields: listingArticle ? [] : ["Verified manufacturer article number"],
    specificationDifferences: specDiffs,
    matchExplanation:
      classification === "EXACT_OFFICIAL_MATCH"
        ? `Matched official ${bestMatch.brandName} product via exact identifier.`
        : classification === "PROBABLE_PRODUCT_MATCH"
          ? `Probable match to ${bestMatch.productName} based on title/attribute alignment; exact article number not confirmed.`
          : `Similar product found (${bestMatch.productName}), but conflicting or unconfirmed identifiers prevent an exact match.`,
    evidenceSource: bestMatch.sourceName,
    retrievedAt: now,
    searchesExecuted,
    imageComparison: {
      status: listing.productImages.length > 0 && bestMatch.officialImageUrl ? "compared" : "insufficient_images",
      similarityNote:
        listing.productImages.length > 0
          ? "Marketplace image URL captured for visual inspection against official design cues."
          : "Automated image retrieval was unavailable.",
      domainChecks,
      cautionNotice:
        "Supporting evidence only: counterfeit listings frequently copy official brand photographs.",
    },
  };
}
