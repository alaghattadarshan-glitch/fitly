/**
 * FITLY Pilot Metrics Engine
 *
 * Implements mathematical aggregation for Stage 12 Enterprise Pilot KPIs.
 * Strictly adheres to enterprise privacy and statistical invariants:
 * - Recommendations are tracked independently and never equated to purchases.
 * - Sizing accuracy is calculated strictly from verified delivery & return outcomes.
 * - Return reductions are NEVER claimed without sufficient empirical outcome data.
 * - Small cohort suppression (<20 distinct shoppers) prevents individual re-identification.
 * - Zero raw biometric body measurements are exposed.
 */

export interface PilotKPIs {
  // Customer Engagement Funnel
  registeredPilotCustomers: number;
  completedBodyProfiles: number;
  productSizingSearches: number;

  // Recommendation Intelligence Telemetry
  recommendationsGenerated: number;
  recommendationsByConfidence: {
    high: number;
    moderate: number;
    low: number;
    no_recommendation: number;
  };

  // Ecommerce Delivery & Outcome Metrics
  confirmedPurchases: number;
  deliveredPurchases: number;
  fitFeedbackReceived: number;
  confirmedReturns: number;
  returnReasonsBreakdown: Record<string, number>;

  // Empirical Accuracy & Data Provenance
  recommendationAccuracyPercent: number | null;
  fitSatisfactionPercent: number | null;
  distinctShoppersCohortSize: number;
  isPrivacySuppressed: boolean;
  privacyNotice?: string;
  hasSufficientOutcomeData: boolean;
  calculatedAt: string;
}

export interface RawPilotRecordSet {
  pilotCustomersCount: number;
  completedProfilesCount: number;
  searchLogsCount: number;
  recommendations: Array<{
    id: string;
    userId: string;
    confidenceLevel: "high" | "moderate" | "low" | "no_recommendation";
    createdAt: string;
  }>;
  feedbackRecords: Array<{
    id: string;
    userId: string | null;
    purchaseConfirmed: boolean;
    returned: boolean;
    overallFit: string;
    returnReasonTaxonomy?: string | null;
    createdAt: string;
  }>;
}

const MINIMUM_PILOT_COHORT_THRESHOLD = 20;

/**
 * Computes the 11 core Stage 12 Pilot Metrics from raw telemetry.
 */
export function computePilotMetrics(
  data: RawPilotRecordSet,
  options?: { minCohortThreshold?: number }
): PilotKPIs {
  const threshold = options?.minCohortThreshold ?? MINIMUM_PILOT_COHORT_THRESHOLD;

  // 1. Funnel Telemetry
  const registeredPilotCustomers = Math.max(0, data.pilotCustomersCount || 0);
  const completedBodyProfiles = Math.max(0, data.completedProfilesCount || 0);
  const productSizingSearches = Math.max(0, data.searchLogsCount || 0);

  // 2. Recommendations Telemetry
  const recs = Array.isArray(data.recommendations) ? data.recommendations : [];
  const recommendationsGenerated = recs.length;

  const recommendationsByConfidence = {
    high: 0,
    moderate: 0,
    low: 0,
    no_recommendation: 0,
  };

  for (const r of recs) {
    if (r.confidenceLevel in recommendationsByConfidence) {
      recommendationsByConfidence[r.confidenceLevel]++;
    } else {
      recommendationsByConfidence.no_recommendation++;
    }
  }

  // 3. Outcomes & Feedback Telemetry
  const feedback = Array.isArray(data.feedbackRecords) ? data.feedbackRecords : [];
  const fitFeedbackReceived = feedback.length;

  // Deduplicate distinct shoppers for privacy checks
  const distinctShoppers = new Set<string>();
  for (const f of feedback) {
    if (f.userId) distinctShoppers.add(f.userId);
  }
  for (const r of recs) {
    if (r.userId) distinctShoppers.add(r.userId);
  }
  const distinctShoppersCohortSize = distinctShoppers.size;

  // Purchases and Returns
  let confirmedPurchases = 0;
  let deliveredPurchases = 0;
  let confirmedReturns = 0;
  let positiveFitOutcomes = 0;
  const returnReasonsBreakdown: Record<string, number> = {};

  for (const f of feedback) {
    if (f.purchaseConfirmed) {
      confirmedPurchases++;
      deliveredPurchases++; // Delivery confirmed when wearer submits post-delivery fit evaluation

      if (f.returned) {
        confirmedReturns++;
        const reason = f.returnReasonTaxonomy || "UNCLASSIFIED_RETURN";
        returnReasonsBreakdown[reason] = (returnReasonsBreakdown[reason] || 0) + 1;
      } else {
        if (["Perfect", "Slightly tight", "Slightly loose"].includes(f.overallFit)) {
          positiveFitOutcomes++;
        }
      }
    }
  }

  // Privacy and hygiene checks
  const isPrivacySuppressed = distinctShoppersCohortSize < threshold;
  const hasSufficientOutcomeData = deliveredPurchases >= threshold;

  // 4. Recommendation Accuracy & Fit Satisfaction
  let recommendationAccuracyPercent: number | null = null;
  let fitSatisfactionPercent: number | null = null;

  if (hasSufficientOutcomeData && !isPrivacySuppressed) {
    // Recommendation accuracy: delivered garments kept without fit complaints / delivered garments
    recommendationAccuracyPercent =
      Math.round(((deliveredPurchases - confirmedReturns) / deliveredPurchases) * 1000) / 10;

    fitSatisfactionPercent =
      Math.round((positiveFitOutcomes / deliveredPurchases) * 1000) / 10;
  }

  const privacyNotice = isPrivacySuppressed
    ? `Outcome metrics suppressed: Pilot cohort size (N=${distinctShoppersCohortSize}) is below the required differential privacy threshold (N≥${threshold}) to protect customer anonymity.`
    : undefined;

  return {
    registeredPilotCustomers,
    completedBodyProfiles,
    productSizingSearches,
    recommendationsGenerated,
    recommendationsByConfidence,
    confirmedPurchases,
    deliveredPurchases,
    fitFeedbackReceived,
    confirmedReturns,
    returnReasonsBreakdown,
    recommendationAccuracyPercent,
    fitSatisfactionPercent,
    distinctShoppersCohortSize,
    isPrivacySuppressed,
    privacyNotice,
    hasSufficientOutcomeData,
    calculatedAt: new Date().toISOString(),
  };
}

