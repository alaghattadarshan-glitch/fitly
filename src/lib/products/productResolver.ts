/**
 * FITLY Universal Product Resolver Pipeline
 *
 * Implements the 6-stage identification pipeline:
 *  1. Existing FITLY product database URL matching (fast path)
 *  2. Official retailer adapter selection & URL pattern check
 *  3. SSRF-safe page fetch with redirect validation & size limits
 *  4. Schema.org Product structured data extraction
 *  5. Open Graph & HTML metadata extraction
 *  6. Catalog matching against verified garment specifications
 */

import { Product, IdentificationStatus, MatchingStatus, ExtractedProductMetadata } from "@/types";
import { validateProductUrl, safeFetchProductPage } from "./urlSecurity";
import { getRetailerAdapter } from "./adapters";
import { matchProductAgainstCatalog, MatchCandidate } from "./productMatcher";
import { DEMO_PRODUCTS } from "@/lib/sizing/constants";

export interface ProductResolutionResult {
  submittedUrl: string;
  normalizedUrl: string;
  retailerDomain: string;
  retailerName: string;
  identificationStatus: IdentificationStatus;
  matchingStatus: MatchingStatus;
  matchingScore: number | null;
  extractedMetadata: ExtractedProductMetadata;
  matchedProduct: Product | null;
  alternativeMatches: MatchCandidate[];
  errorCode?: string;
  errorMessage?: string;
}

export async function resolveProductFromUrl(
  rawUrl: string,
  catalog: Product[] = DEMO_PRODUCTS
): Promise<ProductResolutionResult> {
  // Step 1: Validate URL & check security allowlist
  const validation = validateProductUrl(rawUrl);
  if (!validation.valid || !validation.normalizedUrl) {
    const isUnsupported = validation.errorCode === "UNSUPPORTED_RETAILER";
    return {
      submittedUrl: rawUrl,
      normalizedUrl: rawUrl,
      retailerDomain: validation.retailerDomain ?? "unknown",
      retailerName: validation.retailerName ?? "Unknown Retailer",
      identificationStatus: isUnsupported ? "unsupported_retailer" : "invalid_url",
      matchingStatus: "no_match",
      matchingScore: null,
      extractedMetadata: {
        brandName: null,
        productName: null,
        description: null,
        productUrl: rawUrl,
        imageUrl: null,
        sku: null,
        category: null,
        availableSizes: [],
        fitType: null,
        fabricComposition: null,
        stretchLevel: null,
        source: "manual",
      },
      matchedProduct: null,
      alternativeMatches: [],
      errorCode: validation.errorCode,
      errorMessage: validation.errorMessage,
    };
  }

  const normalizedUrl = validation.normalizedUrl;
  const parsed = new URL(normalizedUrl);
  const retailerDomain = validation.retailerDomain!;
  const retailerName = validation.retailerName!;

  // Step 2: Fast path — exact URL search in local catalog
  const exactDbMatch = catalog.find((p) => {
    if (!p.productUrl) return false;
    try {
      const pUrl = new URL(p.productUrl).toString();
      return pUrl === normalizedUrl || p.productUrl === rawUrl;
    } catch {
      return false;
    }
  });

  if (exactDbMatch) {
    const extractedFromDb: ExtractedProductMetadata = {
      brandName: exactDbMatch.brand?.name ?? retailerName,
      productName: exactDbMatch.productName,
      description: exactDbMatch.productDescription,
      productUrl: exactDbMatch.productUrl ?? normalizedUrl,
      imageUrl: exactDbMatch.productImageUrl,
      sku: exactDbMatch.productCode,
      category: exactDbMatch.category?.name ?? null,
      availableSizes: (exactDbMatch.sizes ?? []).map((s) => s.sizeLabel),
      fitType: exactDbMatch.fitType,
      fabricComposition: exactDbMatch.fabricComposition as Record<string, number> | null,
      stretchLevel: exactDbMatch.stretchLevel,
      source: "exact_db",
      rawSpecifications: {
        matchedFrom: "FITLY Verified Database Catalog",
        productId: exactDbMatch.id,
      },
    };

    return {
      submittedUrl: rawUrl,
      normalizedUrl,
      retailerDomain,
      retailerName,
      identificationStatus: "identified",
      matchingStatus: "exact_match",
      matchingScore: 100,
      extractedMetadata: extractedFromDb,
      matchedProduct: exactDbMatch,
      alternativeMatches: [],
    };
  }

  // Step 3: Find appropriate adapter
  const adapter = getRetailerAdapter(parsed);
  const adapterValidation = adapter.validateUrl(parsed);
  if (!adapterValidation.valid) {
    return {
      submittedUrl: rawUrl,
      normalizedUrl,
      retailerDomain,
      retailerName,
      identificationStatus: "partial",
      matchingStatus: "no_match",
      matchingScore: null,
      extractedMetadata: {
        brandName: retailerName,
        productName: null,
        description: null,
        productUrl: normalizedUrl,
        imageUrl: null,
        sku: null,
        category: null,
        availableSizes: [],
        fitType: null,
        fabricComposition: null,
        stretchLevel: null,
        source: "retailer_adapter",
      },
      matchedProduct: null,
      alternativeMatches: [],
      errorCode: "INVALID_PRODUCT_PATH",
      errorMessage: adapterValidation.reason,
    };
  }

  // Step 4: Safely fetch product page with SSRF protection
  const fetchResult = await safeFetchProductPage(normalizedUrl);
  if (!fetchResult.success || !fetchResult.html) {
    const isBlocked = fetchResult.errorCode === "ACCESS_RESTRICTED";
    return {
      submittedUrl: rawUrl,
      normalizedUrl,
      retailerDomain,
      retailerName,
      identificationStatus: isBlocked ? "blocked" : "not_found",
      matchingStatus: "no_match",
      matchingScore: null,
      extractedMetadata: {
        brandName: retailerName,
        productName: null,
        description: null,
        productUrl: normalizedUrl,
        imageUrl: null,
        sku: null,
        category: null,
        availableSizes: [],
        fitType: null,
        fabricComposition: null,
        stretchLevel: null,
        source: "retailer_adapter",
      },
      matchedProduct: null,
      alternativeMatches: [],
      errorCode: fetchResult.errorCode,
      errorMessage: fetchResult.error,
    };
  }

  // Step 5: Extract metadata using adapter
  const extracted = adapter.extractProduct(parsed, fetchResult.html);

  // Step 6: Match extracted metadata against verified product catalog
  const matchResult = matchProductAgainstCatalog(extracted, catalog);

  const identificationStatus: IdentificationStatus = extracted.productName
    ? "identified"
    : "partial";

  return {
    submittedUrl: rawUrl,
    normalizedUrl,
    retailerDomain,
    retailerName,
    identificationStatus,
    matchingStatus: matchResult.overallStatus,
    matchingScore: matchResult.bestMatch?.matchingScore ?? null,
    extractedMetadata: extracted,
    matchedProduct: matchResult.bestMatch?.product ?? null,
    alternativeMatches: matchResult.alternativeMatches,
  };
}

