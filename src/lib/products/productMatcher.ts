/**
 * FITLY Product Link Intelligence — Product Database Matcher
 *
 * Connects extracted retailer product information to FITLY's verified
 * garment measurements database. Computes matching scores and determines
 * whether a production recommendation can be safely computed.
 */

import { Product, MatchingStatus, ExtractedProductMetadata } from "@/types";
import { DEMO_PRODUCTS, SEED_BRANDS } from "@/lib/sizing/constants";
import { normalizeProductUrl } from "./urlSecurity";

export interface MatchCandidate {
  product: Product;
  matchingStatus: MatchingStatus;
  matchingScore: number;
  matchReasons: string[];
  isVerified: boolean;
}

export interface MatchResult {
  bestMatch: MatchCandidate | null;
  alternativeMatches: MatchCandidate[];
  overallStatus: MatchingStatus;
}

/**
 * Match an extracted product against an array of candidate products
 * (from Supabase query or DEMO_PRODUCTS fallback).
 */
export function matchProductAgainstCatalog(
  extracted: ExtractedProductMetadata,
  catalog: Product[]
): MatchResult {
  const normalizedTargetUrl = safeNormalize(extracted.productUrl);
  const candidates: MatchCandidate[] = [];

  for (const product of catalog) {
    if (!product.isActive) continue;

    const reasons: string[] = [];
    let score = 0;

    // 1. Exact URL match (100 pts)
    if (product.productUrl) {
      const prodNormUrl = safeNormalize(product.productUrl);
      if (prodNormUrl === normalizedTargetUrl) {
        score = 100;
        reasons.push("Exact product URL match in verified catalog");
      }
    }

    // 2. Exact SKU / Product Code / Product ID / Reference match (95 pts)
    const candidateIds = [extracted.sku, extracted.productId, extracted.referenceCode, extracted.articleNumber]
      .filter((v): v is string => Boolean(v && v.trim()))
      .map((v) => v.replace(/[^A-Za-z0-9]/g, "").toUpperCase());

    if (score < 95 && candidateIds.length > 0 && product.productCode) {
      const cleanProdCode = product.productCode.replace(/[^A-Za-z0-9]/g, "").toUpperCase();
      if (candidateIds.some((id) => id === cleanProdCode || id.includes(cleanProdCode) || cleanProdCode.includes(id))) {
        score = Math.max(score, 95);
        reasons.push(`Product identifier match (${product.productCode})`);
      }
    }

    // 3. Brand match check
    const brandName = getBrandName(product);
    const isSameBrand = isBrandMatch(extracted.brandName, brandName);

    // 4. Title / Name comparison (if same brand)
    if (isSameBrand && extracted.productName && product.productName) {
      const targetTitle = extracted.productName.toLowerCase();
      const prodTitle = product.productName.toLowerCase();

      if (targetTitle === prodTitle) {
        score = Math.max(score, 90);
        reasons.push("Identical brand and product title");
      } else {
        // Token jaccard / overlap similarity
        const targetTokens = new Set(tokenize(targetTitle));
        const prodTokens = new Set(tokenize(prodTitle));
        let common = 0;
        targetTokens.forEach((t) => {
          if (prodTokens.has(t)) common++;
        });

        const overlap = common / Math.max(1, Math.min(targetTokens.size, prodTokens.size));
        if (overlap >= 0.7) {
          score = Math.max(score, Math.round(70 + overlap * 15));
          reasons.push(`High title similarity (${Math.round(overlap * 100)}% token overlap) under ${brandName}`);
        } else if (overlap >= 0.4) {
          score = Math.max(score, Math.round(50 + overlap * 20));
          reasons.push(`Partial title match under ${brandName}`);
        }
      }
    }

    if (score >= 50) {
      let status: MatchingStatus = "no_match";
      if (score >= 95) status = "exact_match";
      else if (score >= 85) status = "strong_match";
      else if (score >= 60) status = "possible_match";

      candidates.push({
        product,
        matchingStatus: status,
        matchingScore: score,
        matchReasons: reasons,
        isVerified: product.verificationStatus === "verified",
      });
    }
  }

  // Sort by matching score descending, prioritizing verified products on ties
  candidates.sort((a, b) => {
    if (b.matchingScore !== a.matchingScore) {
      return b.matchingScore - a.matchingScore;
    }
    return (b.isVerified ? 1 : 0) - (a.isVerified ? 1 : 0);
  });

  const [bestMatch, ...alternativeMatches] = candidates;

  return {
    bestMatch: bestMatch ?? null,
    alternativeMatches: alternativeMatches.slice(0, 4),
    overallStatus: bestMatch ? bestMatch.matchingStatus : "no_match",
  };
}

/**
 * Match helper against DEMO_PRODUCTS for demonstration mode
 */
export function matchAgainstDemoProducts(extracted: ExtractedProductMetadata): MatchResult {
  return matchProductAgainstCatalog(extracted, DEMO_PRODUCTS);
}

function safeNormalize(urlString: string): string {
  try {
    return normalizeProductUrl(new URL(urlString));
  } catch {
    return urlString.trim().toLowerCase();
  }
}

function getBrandName(product: Product): string {
  if (product.brand?.name) return product.brand.name;
  const found = SEED_BRANDS.find((b) => b.id === product.brandId);
  return found?.name ?? "";
}

function isBrandMatch(a: string | null | undefined, b: string | null | undefined): boolean {
  if (!a || !b) return false;
  const cleanA = a.toLowerCase().replace(/[^a-z0-9]/g, "");
  const cleanB = b.toLowerCase().replace(/[^a-z0-9]/g, "");
  return cleanA === cleanB || cleanA.includes(cleanB) || cleanB.includes(cleanA);
}

function tokenize(text: string): string[] {
  const STOP_WORDS = new Set(["the", "a", "an", "and", "in", "with", "for", "men", "mens", "women", "womens"]);
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s]/g, " ")
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

