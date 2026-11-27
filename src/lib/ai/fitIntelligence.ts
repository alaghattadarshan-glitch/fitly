/**
 * FITLY AI Fit Intelligence Layer
 *
 * Wraps deterministic sizing engine results with grounded natural-language
 * explanations, cross-brand comparisons, smart product analyses, and
 * customer fit feedback intelligence.
 *
 * Safety Invariants:
 *  - AI NEVER calculates or overrides recommended sizes.
 *  - AI explanations MUST reference actual deterministic outputs.
 *  - No PII is sent to external AI providers.
 */

import { runStructuredAI } from "./provider";
import { SizeRecommendationResult } from "@/lib/sizing/recommendationTypes";

export interface FitExplanationOutput {
  headline: string;
  summary: string;
  keyReasons: string[];
  alternativeNote: string | null;
}

export interface CrossBrandComparisonNarrative {
  summary: string;
  brandDifferences: Array<{ brandName: string; recommendedSize: string; note: string }>;
}

export interface SmartProductAnalysisOutput {
  sizingProfile: string;
  fabricAndStretchImpact: string;
  buyerGuidance: string;
}

export interface FitFeedbackIntelligenceOutput {
  dominantTrend: string;
  recurringIssues: Array<{ issue: string; count: number }>;
  recommendedAction: string;
}

/**
 * Feature 2: Natural Language Fit Explanation grounded in deterministic engine output.
 */
export async function generateFitExplanation(params: {
  brandName: string;
  productName: string;
  result: SizeRecommendationResult;
}) {
  const { brandName, productName, result } = params;

  const fallback = (): FitExplanationOutput => {
    if (!result.isRecommendationPossible || !result.primaryRecommendation) {
      return {
        headline: "Unable to compute a size recommendation",
        summary:
          result.confidenceExplanation ||
          result.dataQualityNotes[0] ||
          "Required measurements are missing for this product.",
        keyReasons:
          result.missingBodyMeasurements.length > 0
            ? result.missingBodyMeasurements.map((m) => `Missing measurement: ${m}`)
            : result.dataQualityNotes,
        alternativeNote: null,
      };
    }

    const primary = result.primaryRecommendation;
    const keyReasons = primary.dimensions.map(
      (d) =>
        `${d.dimensionLabel}: ${d.assessment.replace(/_/g, " ")} (${
          d.easeCm !== null ? `${d.easeCm >= 0 ? "+" : ""}${d.easeCm} cm ease` : "matched"
        })`
    );

    return {
      headline: `FITLY recommends Size ${primary.sizeLabel} for ${brandName} ${productName}`,
      summary: primary.explanation,
      keyReasons: keyReasons.slice(0, 4),
      alternativeNote: result.alternativeRecommendation
        ? `Alternative: Size ${result.alternativeRecommendation.sizeLabel} — ${result.alternativeRecommendation.tradeOffExplanation}`
        : null,
    };
  };

  return runStructuredAI<FitExplanationOutput>({
    analysisType: "fit_explanation",
    systemPrompt: `You are FITLY's Fit Explanation Assistant.
Summarize the deterministic recommendation strictly using the provided calculation results.
Do NOT invent measurements or change the recommended size.
Return JSON: { "headline": string, "summary": string, "keyReasons": string[], "alternativeNote": string | null }`,
    userPrompt: JSON.stringify({
      brandName,
      productName,
      recommendedSize: result.primaryRecommendation?.sizeLabel || null,
      alternativeSize: result.alternativeRecommendation?.sizeLabel || null,
      alternativeReason: result.alternativeRecommendation?.tradeOffExplanation || null,
      confidence: result.confidenceLevel,
      fitPreference: result.fitPreference,
      explanation: result.primaryRecommendation?.explanation || result.confidenceExplanation,
      missingDataWarnings: result.missingBodyMeasurements,
      dataQualityNotes: result.dataQualityNotes,
    }),
    validate: (raw) => {
      if (!raw || typeof raw !== "object") return null;
      const o = raw as Record<string, unknown>;
      if (typeof o.headline !== "string" || typeof o.summary !== "string" || !Array.isArray(o.keyReasons)) {
        return null;
      }
      return {
        headline: o.headline,
        summary: o.summary,
        keyReasons: o.keyReasons.filter((x): x is string => typeof x === "string"),
        alternativeNote: typeof o.alternativeNote === "string" ? o.alternativeNote : null,
      };
    },
    fallback,
  });
}

/**
 * Feature 3: Cross-Brand Comparison Narrative
 */
export async function generateCrossBrandNarrative(
  comparisons: Array<{ brandName: string; productName: string; recommendedSize: string | null; reason: string }>
) {
  const fallback = (): CrossBrandComparisonNarrative => {
    const valid = comparisons.filter((c) => c.recommendedSize);
    const distinctSizes = new Set(valid.map((c) => c.recommendedSize));
    const summary =
      distinctSizes.size > 1
        ? `Across ${valid.length} brands, your measurements map to ${Array.from(distinctSizes).join(" / ")} depending on each brand's garment cut and ease.`
        : `Across ${valid.length} brands, your measurements consistently align with Size ${Array.from(distinctSizes)[0] || "N/A"}.`;

    return {
      summary,
      brandDifferences: valid.map((c) => ({
        brandName: c.brandName,
        recommendedSize: c.recommendedSize || "N/A",
        note: c.reason,
      })),
    };
  };

  return runStructuredAI<CrossBrandComparisonNarrative>({
    analysisType: "cross_brand_comparison",
    systemPrompt: `Explain why the user receives different (or consistent) sizes across brands based strictly on the provided deterministic comparisons.
Return JSON: { "summary": string, "brandDifferences": [{ "brandName": string, "recommendedSize": string, "note": string }] }`,
    userPrompt: JSON.stringify(comparisons),
    validate: (raw) => {
      if (!raw || typeof raw !== "object") return null;
      const o = raw as Record<string, unknown>;
      if (typeof o.summary !== "string" || !Array.isArray(o.brandDifferences)) return null;
      return {
        summary: o.summary,
        brandDifferences: o.brandDifferences
          .filter((b): b is { brandName: string; recommendedSize: string; note: string } =>
            Boolean(b && typeof b === "object" && typeof (b as Record<string, unknown>).brandName === "string")
          ),
      };
    },
    fallback,
  });
}

/**
 * Feature 4: Smart Product Analysis
 */
export async function generateSmartProductAnalysis(params: {
  brandName: string;
  productName: string;
  category: string;
  stretchLevel: string;
  fabricComposition?: string | null;
  sizingNotes?: string | null;
}) {
  const fallback = (): SmartProductAnalysisOutput => ({
    sizingProfile: `${params.brandName} ${params.productName} (${params.category}) uses ${params.sizingNotes || "standard brand grading"}.`,
    fabricAndStretchImpact:
      params.stretchLevel === "None"
        ? `Non-stretch construction (${params.fabricComposition || "rigid weave"}): prioritize exact chest/waist ease without relying on fabric give.`
        : `${params.stretchLevel} stretch (${params.fabricComposition || "stretch blend"}): provides forgiving ease across high-tension zones.`,
    buyerGuidance: "Compare your primary circumference against the verified size chart above before selecting a size.",
  });

  return runStructuredAI<SmartProductAnalysisOutput>({
    analysisType: "smart_product_analysis",
    systemPrompt: `Analyze the garment's sizing profile and fabric stretch impact without inventing measurements.
Return JSON: { "sizingProfile": string, "fabricAndStretchImpact": string, "buyerGuidance": string }`,
    userPrompt: JSON.stringify(params),
    validate: (raw) => {
      if (!raw || typeof raw !== "object") return null;
      const o = raw as Record<string, unknown>;
      if (
        typeof o.sizingProfile !== "string" ||
        typeof o.fabricAndStretchImpact !== "string" ||
        typeof o.buyerGuidance !== "string"
      ) {
        return null;
      }
      return {
        sizingProfile: o.sizingProfile,
        fabricAndStretchImpact: o.fabricAndStretchImpact,
        buyerGuidance: o.buyerGuidance,
      };
    },
    fallback,
  });
}

/**
 * Feature 5: Fit Feedback Intelligence
 */
export async function analyzeFitFeedbackIntelligence(
  feedbackRows: Array<{
    fit_satisfaction: string;
    overall_fit: string;
    dimension_feedback?: Record<string, unknown>;
  }>
) {
  const fallback = (): FitFeedbackIntelligenceOutput => {
    const counts = new Map<string, number>();
    let smallCount = 0;
    let largeCount = 0;

    for (const row of feedbackRows) {
      if (row.overall_fit === "runs_small") smallCount++;
      if (row.overall_fit === "runs_large") largeCount++;

      const df = row.dimension_feedback || {};
      for (const [dim, val] of Object.entries(df)) {
        if (typeof val === "string" && val !== "perfect" && val !== "good") {
          const label = `${dim} ${val}`.replace(/_/g, " ");
          counts.set(label, (counts.get(label) || 0) + 1);
        }
      }
      if (row.fit_satisfaction === "too_tight" || row.fit_satisfaction === "slightly_tight") {
        counts.set("Overall tightness reported", (counts.get("Overall tightness reported") || 0) + 1);
      }
      if (row.fit_satisfaction === "too_loose" || row.fit_satisfaction === "slightly_loose") {
        counts.set("Overall looseness reported", (counts.get("Overall looseness reported") || 0) + 1);
      }
    }

    const recurringIssues = Array.from(counts.entries())
      .map(([issue, count]) => ({ issue, count }))
      .sort((a, b) => b.count - a.count)
      .slice(0, 5);

    const dominantTrend =
      feedbackRows.length === 0
        ? "No customer fit feedback recorded yet."
        : smallCount > largeCount
          ? `Skews small (${smallCount} of ${feedbackRows.length} responses report running small).`
          : largeCount > smallCount
            ? `Skews large (${largeCount} of ${feedbackRows.length} responses report running large).`
            : `Balanced fit across ${feedbackRows.length} feedback submissions.`;

    return {
      dominantTrend,
      recurringIssues,
      recommendedAction:
        recurringIssues.length > 0
          ? `Review ${recurringIssues[0].issue} against the garment's current size chart ease tolerances.`
          : "Continue collecting post-purchase fit feedback to monitor sizing consistency.",
    };
  };

  return runStructuredAI<FitFeedbackIntelligenceOutput>({
    analysisType: "fit_feedback_intelligence",
    systemPrompt: `Analyze aggregated garment fit feedback and identify recurring fit issues.
Return JSON: { "dominantTrend": string, "recurringIssues": [{ "issue": string, "count": number }], "recommendedAction": string }`,
    userPrompt: JSON.stringify({ sampleCount: feedbackRows.length, feedbackRows: feedbackRows.slice(0, 50) }),
    validate: (raw) => {
      if (!raw || typeof raw !== "object") return null;
      const o = raw as Record<string, unknown>;
      if (
        typeof o.dominantTrend !== "string" ||
        !Array.isArray(o.recurringIssues) ||
        typeof o.recommendedAction !== "string"
      ) {
        return null;
      }
      return {
        dominantTrend: o.dominantTrend,
        recurringIssues: o.recurringIssues.filter(
          (i): i is { issue: string; count: number } =>
            Boolean(i && typeof i === "object" && typeof (i as Record<string, unknown>).issue === "string")
        ),
        recommendedAction: o.recommendedAction,
      };
    },
    fallback,
  });
}
