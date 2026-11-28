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
  const candidates = await authenticityRepository.listOfficialProducts(listing.brandName || undefined);
  const domainChecks = getDomainImageChecks(listing.productDomain);

  let bestMatch: OfficialBrandProductRecord | null = null;
  let bestScore = 0;
  let identifierMatches: string[] = [];

  const listingArticle = listing.articleNumber?.trim().toLowerCase() || null;
  const listingModel = listing.modelNumber?.trim().toLowerCase() || null;
  const listingTokens = tokenize(listing.productTitle);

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

  const hasExactIdentifier = identifierMatches.some(
    (m) => m.includes("Exact Article Number") || m.includes("Model Number match")
  );

  if (!bestMatch || bestScore < 20) {
    const isInsufficient = !listing.brandName && !listing.productTitle && !listing.articleNumber;
    return {
      matchStatus: "no_official_match_found",
      classification: isInsufficient ? "INSUFFICIENT_INFORMATION" : "NO_OFFICIAL_MATCH_FOUND",
      matchedProduct: null,
      identifierMatches: [],
      conflictingFields: [],
      missingFields: ["Official catalogue match", ...(listingArticle ? [] : ["Article number"])],
      specificationDifferences: [],
      matchExplanation: isInsufficient
        ? "Insufficient product details retrieved to search the official brand catalogue."
        : "No exact official product match found in the accessible reference catalogue. Discontinued or seasonal items may not appear.",
      evidenceSource: "FITLY Official Reference Catalogue",
      retrievedAt: new Date().toISOString(),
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
    retrievedAt: new Date().toISOString(),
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
