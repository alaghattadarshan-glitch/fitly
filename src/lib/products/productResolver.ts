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

import {
  Product,
  IdentificationStatus,
  MatchingStatus,
  ExtractedProductMetadata,
  RetailerTrustStatus,
  CatalogStatus,
} from "@/types";
import { validateProductUrl, safeFetchProductPage, classifyRetailerTrust } from "./urlSecurity";
import { getRetailerAdapter } from "./adapters";
import { matchProductAgainstCatalog, MatchCandidate } from "./productMatcher";
import { DEMO_PRODUCTS } from "@/lib/sizing/constants";

export interface MeasurementAvailability {
  brandSizeChartAvailable: boolean;
  productSpecificMeasurementsAvailable: boolean;
  recommendationAvailable: boolean;
  measurementMethodology: string;
}

export interface IdentificationBreakdown {
  titleStatus: "identified" | "unavailable";
  referenceStatus: "identified" | "unavailable";
  metadataRetrievalStatus: "retrieved" | "partially_retrieved" | "blocked" | "unavailable";
  catalogueMatchStatus: CatalogStatus;
}

export interface ProductResolutionResult {
  submittedUrl: string;
  normalizedUrl: string;
  retailerDomain: string;
  retailerName: string;
  retailerTrustStatus?: RetailerTrustStatus;
  retailerTrustLabel?: string;
  identificationStatus: IdentificationStatus;
  identificationBreakdown?: IdentificationBreakdown;
  matchingStatus: MatchingStatus;
  catalogStatus?: CatalogStatus;
  matchingScore: number | null;
  extractedMetadata: ExtractedProductMetadata;
  matchedProduct: Product | null;
  alternativeMatches: MatchCandidate[];
  measurementAvailability?: MeasurementAvailability;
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
  const trustInfo = classifyRetailerTrust(parsed.hostname);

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
      retailerTrustStatus: trustInfo.trustStatus,
      retailerTrustLabel: trustInfo.label,
      identificationStatus: "identified",
      identificationBreakdown: {
        titleStatus: "identified",
        referenceStatus: exactDbMatch.productCode ? "identified" : "unavailable",
        metadataRetrievalStatus: "retrieved",
        catalogueMatchStatus: "exact_product_match",
      },
      matchingStatus: "exact_match",
      catalogStatus: "exact_product_match",
      matchingScore: 100,
      extractedMetadata: extractedFromDb,
      matchedProduct: exactDbMatch,
      alternativeMatches: [],
      measurementAvailability: {
        brandSizeChartAvailable: (exactDbMatch.sizes?.length ?? 0) > 0,
        productSpecificMeasurementsAvailable: (exactDbMatch.sizes ?? []).some((s) => Boolean(s.measurements)),
        recommendationAvailable: exactDbMatch.verificationStatus === "verified",
        measurementMethodology: "FITLY Verified Garment Specifications",
      },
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
    const urlHints = adapter.extractFromUrlOnly?.(parsed) ?? {};
    const partialExtracted: ExtractedProductMetadata = {
      brandName: urlHints.brandName ?? retailerName,
      productName: urlHints.productName ?? null,
      description: null,
      productUrl: normalizedUrl,
      imageUrl: null,
      sku: urlHints.sku ?? null,
      productId: urlHints.productId ?? null,
      referenceCode: urlHints.referenceCode ?? null,
      articleNumber: urlHints.articleNumber ?? null,
      category: null,
      availableSizes: [],
      fitType: null,
      fabricComposition: null,
      stretchLevel: null,
      source: "retailer_adapter",
    };

    const hasTitle = Boolean(partialExtracted.productName);
    const hasReference = Boolean(
      partialExtracted.articleNumber ||
        partialExtracted.referenceCode ||
        partialExtracted.productId ||
        partialExtracted.sku
    );

    // Attempt catalog matching whenever URL supplied an identifier or title
    const fallbackMatch =
      hasReference || hasTitle
        ? matchProductAgainstCatalog(partialExtracted, catalog)
        : null;
    const matchedProd = fallbackMatch?.bestMatch?.product ?? null;
    const hasExactCatalogMatch = fallbackMatch?.overallStatus === "exact_match" && Boolean(matchedProd);

    // HTTP 403 must NOT erase successfully extracted URL title or identifiers
    const resolvedIdentificationStatus: IdentificationStatus =
      hasExactCatalogMatch || hasTitle || hasReference
        ? "partial"
        : isBlocked
          ? "blocked"
          : "not_found";

    const resolvedCatalogStatus: CatalogStatus = hasExactCatalogMatch
      ? "exact_product_match"
      : fallbackMatch?.overallStatus === "strong_match"
        ? "probable_product_match"
        : fallbackMatch?.overallStatus === "possible_match"
          ? "similar_product"
          : hasReference
            ? "not_in_catalog"
            : "identification_incomplete";

    return {
      submittedUrl: rawUrl,
      normalizedUrl,
      retailerDomain,
      retailerName,
      retailerTrustStatus: trustInfo.trustStatus,
      retailerTrustLabel: trustInfo.label,
      identificationStatus: resolvedIdentificationStatus,
      identificationBreakdown: {
        titleStatus: hasTitle ? "identified" : "unavailable",
        referenceStatus: hasReference ? "identified" : "unavailable",
        metadataRetrievalStatus: hasTitle || hasReference ? "partially_retrieved" : isBlocked ? "blocked" : "unavailable",
        catalogueMatchStatus: resolvedCatalogStatus,
      },
      matchingStatus: fallbackMatch?.overallStatus ?? "no_match",
      catalogStatus: resolvedCatalogStatus,
      matchingScore: fallbackMatch?.bestMatch?.matchingScore ?? null,
      extractedMetadata: partialExtracted,
      matchedProduct: matchedProd,
      alternativeMatches: fallbackMatch?.alternativeMatches ?? [],
      measurementAvailability: {
        brandSizeChartAvailable: (matchedProd?.sizes?.length ?? 0) > 0,
        productSpecificMeasurementsAvailable: (matchedProd?.sizes ?? []).some((s) => Boolean(s.measurements)),
        recommendationAvailable: matchedProd?.verificationStatus === "verified",
        measurementMethodology: matchedProd
          ? "Matched via verified catalog identifier"
          : hasTitle
            ? "Partial URL identification (retailer blocked full page metadata)"
            : "Retailer webpage blocked automated retrieval",
      },
      errorCode: fetchResult.errorCode,
      errorMessage: fetchResult.error,
    };
  }

  // Step 5: Extract metadata using adapter
  const extracted = adapter.extractProduct(parsed, fetchResult.html);

  // Step 6: Match extracted metadata against verified product catalog
  const matchResult = matchProductAgainstCatalog(extracted, catalog);

  const hasTitle = Boolean(extracted.productName);
  const hasReference = Boolean(
    extracted.articleNumber || extracted.referenceCode || extracted.productId || extracted.sku
  );
  const identificationStatus: IdentificationStatus = hasTitle ? "identified" : "partial";

  const catalogStatus: CatalogStatus =
    matchResult.overallStatus === "exact_match"
      ? "exact_product_match"
      : matchResult.overallStatus === "strong_match"
        ? "probable_product_match"
        : matchResult.overallStatus === "possible_match"
          ? "similar_product"
          : "not_in_catalog";

  const matchedProd = matchResult.bestMatch?.product ?? null;

  return {
    submittedUrl: rawUrl,
    normalizedUrl,
    retailerDomain,
    retailerName,
    retailerTrustStatus: trustInfo.trustStatus,
    retailerTrustLabel: trustInfo.label,
    identificationStatus,
    identificationBreakdown: {
      titleStatus: hasTitle ? "identified" : "unavailable",
      referenceStatus: hasReference ? "identified" : "unavailable",
      metadataRetrievalStatus: hasTitle && hasReference ? "retrieved" : "partially_retrieved",
      catalogueMatchStatus: catalogStatus,
    },
    matchingStatus: matchResult.overallStatus,
    catalogStatus,
    matchingScore: matchResult.bestMatch?.matchingScore ?? null,
    extractedMetadata: extracted,
    matchedProduct: matchedProd,
    alternativeMatches: matchResult.alternativeMatches,
    measurementAvailability: {
      brandSizeChartAvailable: Boolean(extracted.sizeGuideUrl) || (matchedProd?.sizes?.length ?? 0) > 0,
      productSpecificMeasurementsAvailable: (matchedProd?.sizes ?? []).some((s) => Boolean(s.measurements)),
      recommendationAvailable: matchedProd?.verificationStatus === "verified",
      measurementMethodology: matchedProd
        ? "Matched against FITLY verified garment catalog"
        : extracted.sizeGuideUrl
          ? "Brand size guide link detected (product-specific garment measurements unavailable)"
          : "Webpage metadata only (no garment-specific measurements)",
    },
  };
}

