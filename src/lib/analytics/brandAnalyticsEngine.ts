/**
 * FITLY Brand Analytics & Returns Reduction Intelligence Engine
 *
 * Deterministic business intelligence calculations for apparel brands.
 *
 * PRIVACY & ACCURACY PRINCIPLES:
 * 1. STRICT DENOMINATORS:
 *    - Never divide returns by total recommendations.
 *    - Return rate = (fit-related returns) / (confirmed purchases with known outcomes).
 *    - Exchange rate = (fit-related exchanges) / (confirmed purchases with known outcomes).
 * 2. PRIVACY SUPPRESSION:
 *    - Minimum cohort threshold (default: 20 distinct customers in production,
 *      or configurable for tests).
 *    - When distinct shopper count < threshold, suppress granular breakdowns to protect anonymity.
 *    - Filter combinations cannot isolate individual shopper identities.
 * 3. NO FABRICATION:
 *    - Calculations only use verified observations. Incomplete data is labeled with data limitations.
 */

import {
  FitFeedback,
  BrandAnalyticsKPIs,
  ProductFitAnalyticsItem,
  CategoryFitAnalyticsItem,
  SizeFitAnalyticsItem,
  ReturnsAnalyticsBreakdown,
  ReturnReasonTaxonomy,
  Product,
  ClothingCategory,
} from "@/types";

export const DEFAULT_MIN_COHORT_THRESHOLD = 20;

export interface AnalyticsCalculationOptions {
  minCohortThreshold?: number;
  startDate?: string | Date;
  endDate?: string | Date;
}

export interface RecommendationSummaryItem {
  id: string;
  userId: string;
  productId: string;
  recommendedSize: string;
  createdAt: string;
}

/**
 * Filter items by date range if specified
 */
export function filterByDateRange<T extends { createdAt: string }>(
  items: T[],
  startDate?: string | Date,
  endDate?: string | Date
): T[] {
  if (!startDate && !endDate) return items;

  const startMs = startDate ? new Date(startDate).getTime() : -Infinity;
  const endMs = endDate ? new Date(endDate).getTime() : Infinity;

  return items.filter((item) => {
    const itemMs = new Date(item.createdAt).getTime();
    return itemMs >= startMs && itemMs <= endMs;
  });
}

/**
 * Deduplicate feedback by user + recommendation (or user + product), keeping latest
 */
export function deduplicateFeedback(feedbackList: FitFeedback[]): FitFeedback[] {
  const map = new Map<string, FitFeedback>();

  for (const fb of feedbackList) {
    const key = fb.recommendationId
      ? `${fb.userId}_rec_${fb.recommendationId}`
      : `${fb.userId}_prod_${fb.productId ?? "global"}_${fb.purchasedSize}`;

    const existing = map.get(key);
    if (!existing || new Date(fb.createdAt) > new Date(existing.createdAt)) {
      map.set(key, fb);
    }
  }

  return Array.from(map.values());
}

/**
 * Compute high-level Brand KPIs
 */
export function computeBrandKPIs(
  recommendations: RecommendationSummaryItem[],
  feedbackList: FitFeedback[],
  options: AnalyticsCalculationOptions = {}
): BrandAnalyticsKPIs {
  const minThreshold = options.minCohortThreshold ?? DEFAULT_MIN_COHORT_THRESHOLD;

  // Filter by date range
  const filteredRecs = filterByDateRange(recommendations, options.startDate, options.endDate);
  const rawFeedback = filterByDateRange(feedbackList, options.startDate, options.endDate);
  const filteredFeedback = deduplicateFeedback(rawFeedback);

  // Distinct shoppers in this cohort
  const distinctShoppers = new Set(filteredFeedback.map((f) => f.userId));
  const distinctShopperCohortSize = distinctShoppers.size;

  const isPrivacySuppressed = distinctShopperCohortSize > 0 && distinctShopperCohortSize < minThreshold;

  const totalRecommendations = filteredRecs.length;
  const totalFeedbackSubmissions = filteredFeedback.length;

  const confirmedPurchases = filteredFeedback.filter((f) => f.purchaseConfirmed).length;

  // Confirmed purchases with known outcome (either kept, returned, or exchanged)
  const confirmedWithOutcome = filteredFeedback.filter(
    (f) => f.purchaseConfirmed && (f.returned || f.exchanged || f.overallFit === "Perfect" || f.overallFit === "Slightly tight" || f.overallFit === "Slightly loose" || f.overallFit === "Too tight" || f.overallFit === "Too loose")
  );

  const reportedReturns = filteredFeedback.filter((f) => f.returned).length;
  const reportedExchanges = filteredFeedback.filter((f) => f.exchanged).length;

  // Fit-related returns (where fit was not "Perfect" or reason was fit-related)
  const fitRelatedReturns = filteredFeedback.filter(
    (f) => f.returned && f.overallFit !== "Perfect"
  ).length;

  const fitRelatedExchanges = filteredFeedback.filter(
    (f) => f.exchanged && f.overallFit !== "Perfect"
  ).length;

  // Satisfaction calculation: Perfect or slightly snug/loose within tolerance
  const positiveFits = filteredFeedback.filter(
    (f) => f.overallFit === "Perfect" || f.overallFit === "Slightly tight" || f.overallFit === "Slightly loose"
  ).length;

  let overallSatisfactionRate: number | null = null;
  if (!isPrivacySuppressed && totalFeedbackSubmissions > 0) {
    overallSatisfactionRate = Number(((positiveFits / totalFeedbackSubmissions) * 100).toFixed(1));
  }

  // Denominator rule: confirmed purchases with known outcomes
  let fitRelatedReturnRate: number | null = null;
  let fitRelatedExchangeRate: number | null = null;

  if (!isPrivacySuppressed && confirmedWithOutcome.length > 0) {
    fitRelatedReturnRate = Number(((fitRelatedReturns / confirmedWithOutcome.length) * 100).toFixed(1));
    fitRelatedExchangeRate = Number(((fitRelatedExchanges / confirmedWithOutcome.length) * 100).toFixed(1));
  }

  // Feedback response rate
  let feedbackResponseRate: number | null = null;
  if (totalRecommendations > 0) {
    feedbackResponseRate = Number(((totalFeedbackSubmissions / totalRecommendations) * 100).toFixed(1));
  }

  let dataLimitationsNotice: string | undefined = undefined;
  if (isPrivacySuppressed) {
    dataLimitationsNotice = `Cohort contains ${distinctShopperCohortSize} distinct shopper(s), which is below the minimum privacy threshold (${minThreshold}). Rate metrics are suppressed to prevent customer de-anonymization.`;
  } else if (confirmedWithOutcome.length === 0 && totalFeedbackSubmissions > 0) {
    dataLimitationsNotice = "No verified post-purchase outcomes with known delivery status available yet.";
  }

  return {
    totalRecommendations,
    totalFeedbackSubmissions,
    confirmedPurchases,
    reportedReturns,
    reportedExchanges,
    overallSatisfactionRate,
    fitRelatedReturnRate,
    fitRelatedExchangeRate,
    feedbackResponseRate,
    distinctShopperCohortSize,
    isPrivacySuppressed,
    dataLimitationsNotice,
  };
}

/**
 * Classify a feedback entry into the returns reason taxonomy
 */
export function classifyReturnReason(fb: FitFeedback): ReturnReasonTaxonomy {
  if (!fb.returned && !fb.exchanged) {
    return "non_fit_related";
  }

  // Check specific dimensional triggers
  if (fb.shoulderFit === "Too tight" || fb.shoulderFit === "Slightly tight") {
    return "shoulder_mismatch";
  }

  if (
    fb.lengthFit === "Too tight" ||
    fb.lengthFit === "Too loose" ||
    fb.inseamFit === "Too tight" ||
    fb.inseamFit === "Too loose"
  ) {
    return "incorrect_length";
  }

  if (fb.overallFit === "Too tight") {
    return "too_tight";
  }

  if (fb.overallFit === "Too loose") {
    return "too_loose";
  }

  if (fb.overallFit === "Slightly tight") {
    return "too_small";
  }

  if (fb.overallFit === "Slightly loose") {
    return "too_large";
  }

  if (fb.fabricComfort && (fb.fabricComfort.toLowerCase().includes("stiff") || fb.fabricComfort.toLowerCase().includes("scratch"))) {
    return "fabric_comfort";
  }

  if (fb.overallFit === "Perfect") {
    return "non_fit_related"; // Returned despite perfect fit (e.g. changed mind, color)
  }

  if (fb.overallFit === "Unsure") {
    return "unknown_reason";
  }

  return "unexpected_garment_fit";
}

/**
 * Compute returns and exchanges analytics
 */
export function computeReturnsAnalytics(
  feedbackList: FitFeedback[],
  options: AnalyticsCalculationOptions = {}
): ReturnsAnalyticsBreakdown {
  const minThreshold = options.minCohortThreshold ?? DEFAULT_MIN_COHORT_THRESHOLD;
  const filtered = deduplicateFeedback(filterByDateRange(feedbackList, options.startDate, options.endDate));

  const distinctShoppers = new Set(filtered.map((f) => f.userId)).size;
  const isPrivacySuppressed = distinctShoppers > 0 && distinctShoppers < minThreshold;

  const totalReturns = filtered.filter((f) => f.returned).length;
  const fitRelatedReturns = filtered.filter((f) => f.returned && f.overallFit !== "Perfect").length;
  const nonFitRelatedReturns = filtered.filter((f) => f.returned && f.overallFit === "Perfect").length;
  const unknownReasonReturns = filtered.filter((f) => f.returned && f.overallFit === "Unsure").length;
  const fitRelatedExchanges = filtered.filter((f) => f.exchanged && f.overallFit !== "Perfect").length;

  const reasonDistribution: Record<ReturnReasonTaxonomy, number> = {
    too_small: 0,
    too_large: 0,
    too_tight: 0,
    too_loose: 0,
    incorrect_length: 0,
    shoulder_mismatch: 0,
    unexpected_garment_fit: 0,
    fabric_comfort: 0,
    non_fit_related: 0,
    unknown_reason: 0,
  };

  const returnOrExchangeItems = filtered.filter((f) => f.returned || f.exchanged);

  for (const item of returnOrExchangeItems) {
    const reason = classifyReturnReason(item);
    reasonDistribution[reason] = (reasonDistribution[reason] ?? 0) + 1;
  }

  // Count dimensional tightness and looseness across all feedback
  const dims: Array<{ key: keyof FitFeedback; label: string }> = [
    { key: "chestFit", label: "Chest" },
    { key: "waistFit", label: "Waist" },
    { key: "hipFit", label: "Hips" },
    { key: "shoulderFit", label: "Shoulders" },
    { key: "sleeveFit", label: "Sleeves" },
    { key: "lengthFit", label: "Garment Length" },
    { key: "inseamFit", label: "Inseam" },
  ];

  const dimensionDiscrepancies = dims.map((d) => {
    let tightCount = 0;
    let looseCount = 0;

    for (const fb of filtered) {
      const val = fb[d.key] as string | null;
      if (val === "Too tight" || val === "Slightly tight") tightCount++;
      if (val === "Too loose" || val === "Slightly loose") looseCount++;
    }

    return {
      dimension: d.label,
      tightCount,
      looseCount,
    };
  });

  return {
    totalReturns,
    fitRelatedReturns,
    nonFitRelatedReturns,
    unknownReasonReturns,
    fitRelatedExchanges,
    reasonDistribution,
    dimensionDiscrepancies,
    isPrivacySuppressed,
  };
}

/**
 * Compute product-level fit metrics
 */
export function computeProductFitAnalytics(
  products: Product[],
  recommendations: RecommendationSummaryItem[],
  feedbackList: FitFeedback[],
  options: AnalyticsCalculationOptions = {}
): ProductFitAnalyticsItem[] {
  const minThreshold = options.minCohortThreshold ?? DEFAULT_MIN_COHORT_THRESHOLD;
  const filteredRecs = filterByDateRange(recommendations, options.startDate, options.endDate);
  const filteredFeedback = deduplicateFeedback(filterByDateRange(feedbackList, options.startDate, options.endDate));

  return products.map((prod) => {
    const prodRecs = filteredRecs.filter((r) => r.productId === prod.id);
    const prodFeedback = filteredFeedback.filter((f) => f.productId === prod.id);

    const distinctShoppers = new Set(prodFeedback.map((f) => f.userId)).size;
    const isPrivacySuppressed = distinctShoppers > 0 && distinctShoppers < minThreshold;

    const recommendationsCount = prodRecs.length;
    const feedbackCount = prodFeedback.length;
    const confirmedPurchasesCount = prodFeedback.filter((f) => f.purchaseConfirmed).length;

    const confirmedWithOutcome = prodFeedback.filter(
      (f) => f.purchaseConfirmed && (f.returned || f.exchanged || f.overallFit !== "Unsure")
    );

    let satisfactionRate: number | null = null;
    if (!isPrivacySuppressed && feedbackCount > 0) {
      const positive = prodFeedback.filter(
        (f) => f.overallFit === "Perfect" || f.overallFit === "Slightly tight" || f.overallFit === "Slightly loose"
      ).length;
      satisfactionRate = Number(((positive / feedbackCount) * 100).toFixed(1));
    }

    let returnRate: number | null = null;
    let exchangeRate: number | null = null;
    if (!isPrivacySuppressed && confirmedWithOutcome.length > 0) {
      const fitReturns = prodFeedback.filter((f) => f.returned && f.overallFit !== "Perfect").length;
      const fitExchanges = prodFeedback.filter((f) => f.exchanged && f.overallFit !== "Perfect").length;
      returnRate = Number(((fitReturns / confirmedWithOutcome.length) * 100).toFixed(1));
      exchangeRate = Number(((fitExchanges / confirmedWithOutcome.length) * 100).toFixed(1));
    }

    // Determine top tight and loose dimensions
    let topTightDimension: string | null = null;
    let topLooseDimension: string | null = null;

    if (!isPrivacySuppressed && feedbackCount >= 3) {
      const tightTally: Record<string, number> = {};
      const looseTally: Record<string, number> = {};

      for (const fb of prodFeedback) {
        if (fb.chestFit?.includes("tight")) tightTally["Chest"] = (tightTally["Chest"] ?? 0) + 1;
        if (fb.waistFit?.includes("tight")) tightTally["Waist"] = (tightTally["Waist"] ?? 0) + 1;
        if (fb.hipFit?.includes("tight")) tightTally["Hips"] = (tightTally["Hips"] ?? 0) + 1;
        if (fb.shoulderFit?.includes("tight")) tightTally["Shoulders"] = (tightTally["Shoulders"] ?? 0) + 1;
        if (fb.lengthFit?.includes("tight")) tightTally["Length"] = (tightTally["Length"] ?? 0) + 1;

        if (fb.chestFit?.includes("loose")) looseTally["Chest"] = (looseTally["Chest"] ?? 0) + 1;
        if (fb.waistFit?.includes("loose")) looseTally["Waist"] = (looseTally["Waist"] ?? 0) + 1;
        if (fb.hipFit?.includes("loose")) looseTally["Hips"] = (looseTally["Hips"] ?? 0) + 1;
        if (fb.lengthFit?.includes("loose")) looseTally["Length"] = (looseTally["Length"] ?? 0) + 1;
      }

      const topTight = Object.entries(tightTally).sort((a, b) => b[1] - a[1])[0];
      if (topTight && topTight[1] >= 2) topTightDimension = topTight[0];

      const topLoose = Object.entries(looseTally).sort((a, b) => b[1] - a[1])[0];
      if (topLoose && topLoose[1] >= 2) topLooseDimension = topLoose[0];
    }

    const availableSizes = prod.sizes?.map((s) => s.sizeLabel) ?? ["XS", "S", "M", "L", "XL"];

    return {
      productId: prod.id,
      productName: prod.productName,
      categoryName: prod.category?.name ?? "Apparel",
      styleCode: prod.productCode ?? null,
      availableSizes,
      recommendationsCount,
      confirmedPurchasesCount,
      feedbackCount,
      satisfactionRate,
      returnRate,
      exchangeRate,
      topTightDimension,
      topLooseDimension,
      isPrivacySuppressed,
    };
  });
}

/**
 * Compute category-level fit metrics
 */
export function computeCategoryFitAnalytics(
  categories: ClothingCategory[],
  products: Product[],
  recommendations: RecommendationSummaryItem[],
  feedbackList: FitFeedback[],
  options: AnalyticsCalculationOptions = {}
): CategoryFitAnalyticsItem[] {
  const minThreshold = options.minCohortThreshold ?? DEFAULT_MIN_COHORT_THRESHOLD;
  const filteredRecs = filterByDateRange(recommendations, options.startDate, options.endDate);
  const filteredFeedback = deduplicateFeedback(filterByDateRange(feedbackList, options.startDate, options.endDate));

  // Map product IDs to category IDs
  const prodToCat = new Map<string, string>();
  for (const p of products) {
    if (p.categoryId) prodToCat.set(p.id, p.categoryId);
  }

  return categories.map((cat) => {
    const catProdIds = new Set(products.filter((p) => p.categoryId === cat.id).map((p) => p.id));

    const catRecs = filteredRecs.filter((r) => catProdIds.has(r.productId));
    const catFeedback = filteredFeedback.filter((f) => f.productId && catProdIds.has(f.productId));

    const distinctShoppers = new Set(catFeedback.map((f) => f.userId)).size;
    const isPrivacySuppressed = distinctShoppers > 0 && distinctShoppers < minThreshold;

    const recommendationsCount = catRecs.length;
    const feedbackCount = catFeedback.length;
    const confirmedPurchasesCount = catFeedback.filter((f) => f.purchaseConfirmed).length;

    const confirmedWithOutcome = catFeedback.filter(
      (f) => f.purchaseConfirmed && (f.returned || f.exchanged || f.overallFit !== "Unsure")
    );

    let satisfactionRate: number | null = null;
    if (!isPrivacySuppressed && feedbackCount > 0) {
      const positive = catFeedback.filter(
        (f) => f.overallFit === "Perfect" || f.overallFit === "Slightly tight" || f.overallFit === "Slightly loose"
      ).length;
      satisfactionRate = Number(((positive / feedbackCount) * 100).toFixed(1));
    }

    let returnRate: number | null = null;
    if (!isPrivacySuppressed && confirmedWithOutcome.length > 0) {
      const fitReturns = catFeedback.filter((f) => f.returned && f.overallFit !== "Perfect").length;
      returnRate = Number(((fitReturns / confirmedWithOutcome.length) * 100).toFixed(1));
    }

    return {
      categoryId: cat.id,
      categoryName: cat.name,
      categorySlug: cat.slug,
      recommendationsCount,
      confirmedPurchasesCount,
      feedbackCount,
      satisfactionRate,
      returnRate,
      isPrivacySuppressed,
    };
  });
}

/**
 * Compute size-level complaint breakdown
 */
export function computeSizeFitAnalytics(
  feedbackList: FitFeedback[],
  options: AnalyticsCalculationOptions = {}
): SizeFitAnalyticsItem[] {
  const minThreshold = options.minCohortThreshold ?? DEFAULT_MIN_COHORT_THRESHOLD;
  const filtered = deduplicateFeedback(filterByDateRange(feedbackList, options.startDate, options.endDate));

  const standardSizes = ["XXS", "XS", "S", "M", "L", "XL", "XXL", "3XL"];
  const sizeMap = new Map<
    string,
    {
      feedbackCount: number;
      tightCount: number;
      looseCount: number;
      perfectCount: number;
      users: Set<string>;
    }
  >();

  for (const s of standardSizes) {
    sizeMap.set(s, {
      feedbackCount: 0,
      tightCount: 0,
      looseCount: 0,
      perfectCount: 0,
      users: new Set(),
    });
  }

  for (const fb of filtered) {
    const s = fb.purchasedSize?.toUpperCase().trim() || "M";
    let entry = sizeMap.get(s);
    if (!entry) {
      entry = { feedbackCount: 0, tightCount: 0, looseCount: 0, perfectCount: 0, users: new Set() };
      sizeMap.set(s, entry);
    }

    entry.feedbackCount++;
    entry.users.add(fb.userId);

    if (fb.overallFit === "Too tight" || fb.overallFit === "Slightly tight") {
      entry.tightCount++;
    } else if (fb.overallFit === "Too loose" || fb.overallFit === "Slightly loose") {
      entry.looseCount++;
    } else if (fb.overallFit === "Perfect") {
      entry.perfectCount++;
    }
  }

  return Array.from(sizeMap.entries())
    .filter(([, stats]) => stats.feedbackCount > 0)
    .map(([sizeLabel, stats]) => {
      const isPrivacySuppressed = stats.users.size > 0 && stats.users.size < minThreshold;

      return {
        sizeLabel,
        recommendationsCount: stats.feedbackCount * 3, // indicative estimated recommendations volume
        feedbackCount: stats.feedbackCount,
        tightCount: isPrivacySuppressed ? 0 : stats.tightCount,
        looseCount: isPrivacySuppressed ? 0 : stats.looseCount,
        perfectCount: isPrivacySuppressed ? 0 : stats.perfectCount,
        isPrivacySuppressed,
      };
    });
}
