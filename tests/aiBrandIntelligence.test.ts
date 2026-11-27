import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { analyzeSizeChart, deterministicParseSizeChart } from "../src/lib/ai/sizeChartAnalyzer";
import {
  generateFitExplanation,
  generateCrossBrandNarrative,
  analyzeFitFeedbackIntelligence,
} from "../src/lib/ai/fitIntelligence";
import { compareBrandsForUser } from "../src/lib/sizing/crossBrandAnalyzer";
import { computeRecommendation, normaliseGarmentMeasurements } from "../src/lib/sizing/recommendationEngine";
import { wardrobeRepository } from "../src/lib/db/repositories/wardrobeRepository";
import { aiRepository } from "../src/lib/db/repositories/aiRepository";
import { validateMeasurementField } from "../src/lib/measurements";

describe("FITLY AI Brand Size Intelligence & Manual Profile Suite", () => {
  it("1. Parses Markdown size chart, detects cm units, and never invents missing columns", async () => {
    const res = await analyzeSizeChart({
      brandName: "Example Brand",
      productName: "Crew T-Shirt",
      category: "t-shirts",
      rawChartText: `| Size | Chest | Length | Shoulder |
| S | 96 cm | 66 cm | 42 cm |
| M | 102 cm | 68 cm | 44 cm |
| L | 108 cm | 70 cm | 46 cm |
| XL | 114 cm | 72 cm | 48 cm |`,
    });

    assert.equal(res.data.entries.length, 4);
    assert.equal(res.data.detectedUnit, "cm");
    assert.equal(res.data.entries[1].sizeLabel, "M");
    assert.equal(res.data.entries[1].chestCm, 102);
    assert.equal(res.data.entries[1].waistCm, null); // Never invented
    assert.equal(res.data.dataQualityStatus, "ai_extracted_pending_review");
    assert.equal(res.data.requiresAdminReview, true);
  });

  it("2. Detects inch units and converts accurately to cm", () => {
    const parsed = deterministicParseSizeChart({
      brandName: "US Brand",
      productName: "Boxy Tee",
      category: "t-shirts",
      rawChartText: `Size,Chest,Length
M,40 in,28 in
L,42 in,29 in`,
    });

    assert.equal(parsed.detectedUnit, "in");
    assert.equal(parsed.entries[0].chestCm, 101.6);
    assert.equal(parsed.entries[0].garmentLengthCm, 71.1);
  });

  it("3. Flags flat half-chest measurements and non-monotonic anomalies", () => {
    const parsed = deterministicParseSizeChart({
      brandName: "Test Brand",
      productName: "Tee",
      category: "t-shirts",
      rawChartText: `Size | Chest | Shoulder
S | 50 | 42
M | 48 | 44`,
    });

    assert.ok(parsed.qualityWarnings.some((w) => w.includes("flat half-chest")));
    assert.ok(parsed.qualityWarnings.some((w) => w.includes("Non-monotonic chest")));
  });

  it("4. Cross-brand comparison yields different sizes for different brand cuts for the same user", async () => {
    const comparisons = compareBrandsForUser({
      body: {
        recordId: "usr-test",
        updatedAt: new Date().toISOString(),
        chestCm: 102,
        waistCm: 84,
        hipsCm: 99,
        neckCm: null,
        thighCm: null,
        shoulderWidthCm: 45,
        sleeveLengthCm: null,
        inseamCm: null,
        heightCm: 180,
      },
      categorySlug: "t-shirts",
      fitPreference: "Regular",
    });

    assert.ok(comparisons.length >= 4);
    const zara = comparisons.find((c) => c.brandName === "Zara");
    const uniqlo = comparisons.find((c) => c.brandName === "Uniqlo");
    assert.ok(zara && uniqlo);
    assert.ok(zara.recommendedSize !== null && uniqlo.recommendedSize !== null);
    assert.notEqual(zara.recommendedSize, uniqlo.recommendedSize);

    const narrative = await generateCrossBrandNarrative(
      comparisons.map((c) => ({
        brandName: c.brandName,
        productName: c.productName,
        recommendedSize: c.recommendedSize,
        reason: c.reason,
      }))
    );
    assert.ok(narrative.data.summary.length > 10);
  });

  it("5. Natural language fit explanation stays grounded in deterministic engine output", async () => {
    const now = new Date().toISOString();
    const garmentSizes = [
      normaliseGarmentMeasurements(
        {
          id: "g1",
          garmentSizeId: "gs1",
          measurementType: "garment_circumference",
          chestCm: 104,
          waistCm: null,
          hipCm: null,
          shoulderWidthCm: 45,
          garmentLengthCm: 70,
          sleeveLengthCm: null,
          inseamCm: null,
          thighCm: null,
          riseCm: null,
          neckCm: null,
          measurementNotes: null,
          createdAt: now,
          updatedAt: now,
        },
        "M",
        1
      ),
      normaliseGarmentMeasurements(
        {
          id: "g2",
          garmentSizeId: "gs2",
          measurementType: "garment_circumference",
          chestCm: 110,
          waistCm: null,
          hipCm: null,
          shoulderWidthCm: 47,
          garmentLengthCm: 72,
          sleeveLengthCm: null,
          inseamCm: null,
          thighCm: null,
          riseCm: null,
          neckCm: null,
          measurementNotes: null,
          createdAt: now,
          updatedAt: now,
        },
        "L",
        2
      ),
    ];

    const engineResult = computeRecommendation({
      productId: "p1",
      categorySlug: "t-shirts",
      isProductVerified: true,
      stretchLevel: "Low",
      body: {
        recordId: "b1",
        updatedAt: new Date().toISOString(),
        chestCm: 100,
        waistCm: 84,
        hipsCm: 98,
        neckCm: null,
        thighCm: null,
        shoulderWidthCm: 45,
        sleeveLengthCm: null,
        inseamCm: null,
        heightCm: 178,
      },
      garmentSizes,
      fitPreference: "Regular",
    });

    const explanation = await generateFitExplanation({
      brandName: "Nike",
      productName: "Club Tee",
      result: engineResult,
    });

    assert.ok(explanation.data.headline.includes(`Size ${engineResult.primaryRecommendation?.sizeLabel}`));
    assert.ok(explanation.data.keyReasons.length > 0);
  });

  it("6. Fit feedback intelligence aggregates recurring dimension issues", async () => {
    const intel = await analyzeFitFeedbackIntelligence([
      {
        fit_satisfaction: "too_tight",
        overall_fit: "runs_small",
        dimension_feedback: { chest: "too_tight", shoulders: "perfect" },
      },
      {
        fit_satisfaction: "slightly_tight",
        overall_fit: "runs_small",
        dimension_feedback: { chest: "slightly_tight" },
      },
    ]);

    assert.ok(intel.data.dominantTrend.includes("Skews small"));
    assert.ok(intel.data.recurringIssues.length > 0);
  });

  it("7. Wardrobe repository persists and removes owned garments", async () => {
    const item = await wardrobeRepository.createItem("user-wardrobe-test", {
      brand_name: "Levi's",
      product_name: "501 Original",
      category: "jeans",
      size_purchased: "32",
      fit_preference: "Regular",
      fit_feedback: "perfect",
      purchase_date: "2026-10-01",
      notes: "Great waist fit",
    });
    const list = await wardrobeRepository.listByUserId("user-wardrobe-test");
    assert.equal(list.length, 1);
    assert.equal(list[0].size_purchased, "32");

    await wardrobeRepository.deleteItem("user-wardrobe-test", item.id);
    const after = await wardrobeRepository.listByUserId("user-wardrobe-test");
    assert.equal(after.length, 0);
  });

  it("8. Admin review workflow transitions AI-extracted size chart from pending to approved", async () => {
    const sub = await aiRepository.createSizeChartSubmission({
      submitted_by: "brand-user-1",
      brand_name: "COS",
      product_name: "Relaxed Tee",
      category: "t-shirts",
      regional_system: "EU",
      measurement_type: "garment_actual",
      source_unit: "cm",
      fabric_composition: "100% Organic Cotton",
      stretch_level: "Low",
      raw_input: "Size | Chest\nM | 108",
      extracted_entries: [{ sizeLabel: "M", chestCm: 108 }],
      quality_warnings: [],
      status: "ai_extracted_pending_review",
    });

    const approved = await aiRepository.reviewSizeChartSubmission({
      id: sub.id,
      status: "admin_approved",
      reviewedBy: "admin-1",
      reviewNotes: "Verified against brand spec sheet",
    });

    assert.equal(approved?.status, "admin_approved");
    assert.equal(approved?.reviewed_by, "admin-1");
  });

  it("9. Validates torso_length_cm manual measurement bounds", () => {
    assert.equal(validateMeasurementField("torso_length_cm", "48", "cm").isValid, true);
    assert.equal(validateMeasurementField("torso_length_cm", "5", "cm").isValid, false);
  });
});
