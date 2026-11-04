/**
 * FITLY Brand Insights & Actionable Recommendations Engine
 *
 * Rule-based business intelligence engine that generates evidence-backed,
 * actionable fit and pattern-adjustment guidance for brand technical designers.
 *
 * RULES:
 * 1. NEVER invent insights without supporting quantitative observations.
 * 2. Clearly declare sample size and confidence level for every recommendation.
 * 3. Never modify verified database garment measurements automatically; all
 *    proposed pattern changes require human verification.
 */

import {
  BrandAnalyticsKPIs,
  ProductFitAnalyticsItem,
  CategoryFitAnalyticsItem,
  ReturnsAnalyticsBreakdown,
  BrandInsightRecommendation,
} from "@/types";

export function generateBrandInsights(
  kpis: BrandAnalyticsKPIs,
  products: ProductFitAnalyticsItem[],
  categories: CategoryFitAnalyticsItem[],
  returnsData: ReturnsAnalyticsBreakdown
): BrandInsightRecommendation[] {
  const insights: BrandInsightRecommendation[] = [];

  // RULE 1: High Return Rate Investigation
  if (kpis.fitRelatedReturnRate !== null && kpis.fitRelatedReturnRate > 15 && kpis.confirmedPurchases >= 10) {
    insights.push({
      id: "insight-high-return-rate",
      title: "Elevated Fit-Related Return Rate Across Cohort",
      category: "quality_alert",
      supportingMetric: `${kpis.fitRelatedReturnRate}% observed fit return rate across ${kpis.confirmedPurchases} verified purchases`,
      observationCount: kpis.confirmedPurchases,
      confidenceLevel: kpis.confirmedPurchases >= 25 ? "high" : "moderate",
      suggestedAction: "Audit sizing charts and compare manufacturer grade rules against FITLY's verified physical measurements.",
      dataLimitations: "Calculated strictly from verified purchases where delivery and customer outcome were explicitly recorded.",
    });
  }

  // RULE 2: Shoulder Mismatch Pattern Alert
  const shoulderComplaints = returnsData.reasonDistribution.shoulder_mismatch ?? 0;
  const totalReturnReasons = Object.values(returnsData.reasonDistribution).reduce((a, b) => a + b, 0);

  if (totalReturnReasons >= 5 && shoulderComplaints / totalReturnReasons >= 0.3) {
    const pct = Math.round((shoulderComplaints / totalReturnReasons) * 100);
    insights.push({
      id: "insight-shoulder-grading",
      title: "Recurring Cross-Shoulder Tightness Pattern",
      category: "specification_review",
      supportingMetric: `${pct}% of all fit-related return reasons cite shoulder tightness or restrictive armholes`,
      observationCount: shoulderComplaints,
      confidenceLevel: shoulderComplaints >= 10 ? "high" : "moderate",
      suggestedAction: "Review shoulder width grading increments (+0.5 to +1.0 cm) on tailored and woven silhouettes.",
      dataLimitations: "Shoulder issues are predominantly observed in woven tops and outerwear with low elastane content.",
    });
  }

  // RULE 3: Product-Specific Recurrent Tightness
  for (const prod of products) {
    if (!prod.isPrivacySuppressed && prod.feedbackCount >= 5 && prod.topTightDimension) {
      insights.push({
        id: `insight-prod-${prod.productId}-tight`,
        title: `Pattern Tightness in ${prod.productName} (${prod.topTightDimension})`,
        category: "specification_review",
        supportingMetric: `Recurring tightness concentrated in ${prod.topTightDimension} (${prod.feedbackCount} feedback submissions)`,
        observationCount: prod.feedbackCount,
        confidenceLevel: prod.feedbackCount >= 10 ? "high" : "moderate",
        suggestedAction: `Inspect production tolerance and physical grading for ${prod.topTightDimension} on style ${prod.styleCode ?? prod.productName}.`,
        dataLimitations: "Based on verified wearer fit reports. Physical sample audit recommended before adjusting production tooling.",
      });
      if (insights.length >= 6) break;
    }
  }

  // RULE 4: Category Return Disparity
  for (const cat of categories) {
    if (!cat.isPrivacySuppressed && cat.returnRate !== null && cat.returnRate > 18 && cat.feedbackCount >= 5) {
      insights.push({
        id: `insight-cat-${cat.categoryId}-returns`,
        title: `High Returns in ${cat.categoryName} Category`,
        category: "sizing_curve",
        supportingMetric: `${cat.returnRate}% fit-related return rate in ${cat.categoryName} (${cat.feedbackCount} wearer reviews)`,
        observationCount: cat.feedbackCount,
        confidenceLevel: cat.feedbackCount >= 15 ? "high" : "moderate",
        suggestedAction: `Compare ease allowances in ${cat.categoryName} against universal competitor standards.`,
        dataLimitations: "Category return rates are sensitive to fabric stretch variations between seasonal collections.",
      });
      if (insights.length >= 6) break;
    }
  }

  // RULE 5: High Satisfaction Benchmark Recognition
  const bestProducts = products.filter(
    (p) => !p.isPrivacySuppressed && p.satisfactionRate !== null && p.satisfactionRate >= 85 && p.feedbackCount >= 8
  );

  if (bestProducts.length > 0) {
    const top = bestProducts[0];
    insights.push({
      id: `insight-benchmark-${top.productId}`,
      title: `Benchmark Fit Pattern: ${top.productName}`,
      category: "sizing_curve",
      supportingMetric: `${top.satisfactionRate}% customer satisfaction across ${top.feedbackCount} customer reviews`,
      observationCount: top.feedbackCount,
      confidenceLevel: "high",
      suggestedAction: `Use the ease distribution and grading curve of ${top.productName} as a template for new seasonal developments in ${top.categoryName}.`,
      dataLimitations: "Reflects standard fit preferences for this silhouette; may not translate to unlined tailoring.",
    });
  }

  // RULE 6: Data Collection & Sample Size Hygiene
  if (kpis.distinctShopperCohortSize < 20) {
    insights.push({
      id: "insight-cohort-hygiene",
      title: "Expand Verified Post-Purchase Feedback Sample",
      category: "data_collection",
      supportingMetric: `Active cohort has ${kpis.distinctShopperCohortSize} distinct shopper(s) (target: 20+ for full statistical confidence)`,
      observationCount: kpis.distinctShopperCohortSize,
      confidenceLevel: "low",
      suggestedAction: "Incentivize post-purchase fit reviews via post-delivery notifications to reach statistical significance.",
      dataLimitations: "Granular dimension breakdowns remain partially suppressed to maintain strict shopper anonymity.",
    });
  }

  return insights;
}

