import { describe, it } from "node:test";
import assert from "node:assert/strict";
import { validateAuthenticityUrl, fetchMarketplaceListing } from "../src/lib/authenticity/marketplaceConnectors";
import { discoverOfficialProduct } from "../src/lib/authenticity/officialDiscovery";
import { verifySeller } from "../src/lib/authenticity/sellerVerifier";
import { evaluateAuthenticityRisk } from "../src/lib/authenticity/riskEngine";
import { evaluatePhysicalUpload } from "../src/lib/authenticity/physicalVerifier";
import { analyzeProductImages, validateImageDataUrl } from "../src/lib/authenticity/visionAnalyzer";
import { extractOcrFromImage, parseStructuredLabelFields, redactInvoicePii } from "../src/lib/authenticity/ocrExtractor";
import { getAuthenticitySizeGuidance } from "../src/lib/authenticity/sizeBridge";
import { authenticityRepository } from "../src/lib/db/repositories/authenticityRepository";
import { measurementRepository } from "../src/lib/db/repositories/measurementRepository";

describe("FITLY Authenticity Intelligence Suite", () => {
  it("1. Recognizes Indian marketplaces and blocks malicious SSRF URLs", () => {
    assert.equal(validateAuthenticityUrl("https://www.amazon.in/dp/B0TEST1234").marketplace, "amazon_india");
    assert.equal(validateAuthenticityUrl("https://www.flipkart.com/adidas-shoe/p/itm123").marketplace, "flipkart");
    assert.equal(validateAuthenticityUrl("https://www.myntra.com/jeans/levis/1234/buy").marketplace, "myntra");
    assert.equal(validateAuthenticityUrl("https://www.ajio.com/puma-shoes/p/460123").marketplace, "ajio");
    assert.equal(validateAuthenticityUrl("https://www.adidas.co.in/ultraboost-light-shoes/HQ6339.html").marketplace, "official_brand");

    assert.equal(validateAuthenticityUrl("http://127.0.0.1:8080/admin").valid, false);
    assert.equal(validateAuthenticityUrl("http://169.254.169.254/latest/meta-data").valid, false);
    assert.equal(validateAuthenticityUrl("javascript:alert(1)").valid, false);
  });

  it("2. Exact official match + authorized seller yields STRONG_SUPPORTING_EVIDENCE", async () => {
    const res = await fetchMarketplaceListing({
      url: "https://www.amazon.in/adidas-ultraboost-light/dp/B0TEST",
      skipNetworkFetch: true,
      manual: {
        brandName: "Adidas",
        productTitle: "Adidas Ultraboost Light Running Shoes",
        articleNumber: "HQ6339",
        sellerName: "adidas India Marketing Private Limited",
      },
    });
    assert.ok(res.listing);
    const official = await discoverOfficialProduct(res.listing);
    const seller = await verifySeller(res.listing);
    const sizeGuidance = await getAuthenticitySizeGuidance({ userId: null, listing: res.listing });
    const report = evaluateAuthenticityRisk({
      investigationId: "inv-1",
      listing: res.listing,
      officialComparison: official,
      sellerVerification: seller,
      sizeGuidance,
    });

    assert.equal(official.matchStatus, "exact_article_match");
    assert.equal(seller.classification, "AUTHORIZED_SELLER_VERIFIED");
    // Gate: manual/self-reported listing without physical corroboration caps at PARTIAL_SUPPORTING_EVIDENCE
    assert.equal(report.outcome, "PARTIAL_SUPPORTING_EVIDENCE");
    // With physical label corroboration, upgrades to STRONG_SUPPORTING_EVIDENCE
    const physOk = evaluatePhysicalUpload({
      uploadType: "shoe_box",
      rawOcrText: "ADIDAS ART HQ6339",
      expectedArticleNumber: "HQ6339",
    });
    const corroborated = evaluateAuthenticityRisk({
      investigationId: "inv-1b",
      listing: res.listing,
      officialComparison: official,
      sellerVerification: seller,
      physicalUploads: [physOk],
      sizeGuidance,
    });
    assert.equal(corroborated.outcome, "STRONG_SUPPORTING_EVIDENCE");
  });

  it("3. Genuine product sold by independent reseller is NOT flagged counterfeit", async () => {
    const res = await fetchMarketplaceListing({
      url: "https://www.flipkart.com/adidas-ultraboost/p/itm99",
      skipNetworkFetch: true,
      manual: {
        brandName: "Adidas",
        productTitle: "Adidas Ultraboost Light Running Shoes",
        articleNumber: "HQ6339",
        sellerName: "Metro Sports Resellers",
      },
    });
    assert.ok(res.listing);
    const official = await discoverOfficialProduct(res.listing);
    const seller = await verifySeller(res.listing);
    const sizeGuidance = await getAuthenticitySizeGuidance({ userId: null, listing: res.listing });
    const report = evaluateAuthenticityRisk({
      investigationId: "inv-2",
      listing: res.listing,
      officialComparison: official,
      sellerVerification: seller,
      sizeGuidance,
    });

    assert.equal(seller.classification, "SELLER_IDENTITY_VERIFIED_AUTH_UNKNOWN");
    assert.equal(report.outcome, "PARTIAL_SUPPORTING_EVIDENCE");
    assert.notEqual(report.outcome, "STRONG_COUNTERFEIT_INDICATORS");
  });

  it("4. Product with no official catalogue match yields INSUFFICIENT_EVIDENCE", async () => {
    const res = await fetchMarketplaceListing({
      url: "https://www.ajio.com/unknown-label-jacket/p/123",
      skipNetworkFetch: true,
      manual: {
        brandName: "Indie Brand",
        productTitle: "Limited Canvas Jacket",
      },
    });
    assert.ok(res.listing);
    const official = await discoverOfficialProduct(res.listing);
    const seller = await verifySeller(res.listing);
    const sizeGuidance = await getAuthenticitySizeGuidance({ userId: null, listing: res.listing });
    const report = evaluateAuthenticityRisk({
      investigationId: "inv-3",
      listing: res.listing,
      officialComparison: official,
      sellerVerification: seller,
      sizeGuidance,
    });

    assert.equal(official.matchStatus, "no_official_match_found");
    assert.equal(seller.classification, "SELLER_INFORMATION_INSUFFICIENT");
    assert.equal(report.outcome, "INSUFFICIENT_EVIDENCE");
  });

  it("5. Colourway mismatch flags POTENTIAL_RISK_INDICATORS", async () => {
    const res = await fetchMarketplaceListing({
      url: "https://www.myntra.com/shoes/nike/air-force-1/CW2288-111/buy",
      skipNetworkFetch: true,
      manual: {
        brandName: "Nike",
        productTitle: "Nike Air Force 1 '07",
        articleNumber: "CW2288-111",
        colour: "Neon Green",
      },
    });
    assert.ok(res.listing);
    const official = await discoverOfficialProduct(res.listing);
    const seller = await verifySeller(res.listing);
    const sizeGuidance = await getAuthenticitySizeGuidance({ userId: null, listing: res.listing });
    const report = evaluateAuthenticityRisk({
      investigationId: "inv-4",
      listing: res.listing,
      officialComparison: official,
      sellerVerification: seller,
      sizeGuidance,
    });

    assert.equal(report.outcome, "POTENTIAL_RISK_INDICATORS");
    assert.ok(report.warningsAndMissing.some((w) => w.includes("Colourway difference")));
  });

  it("6. Physical box label mismatch flags discrepancy and supports OCR correction", () => {
    const mismatched = evaluatePhysicalUpload({
      uploadType: "shoe_box",
      rawOcrText: "ADIDAS ART XYZ456 SIZE UK 9",
      expectedArticleNumber: "HQ6339",
    });
    assert.equal(mismatched.extractedArticleNumber, "XYZ456");
    assert.equal(mismatched.mismatchFlags.length, 1);

    const corrected = evaluatePhysicalUpload({
      uploadType: "shoe_box",
      rawOcrText: "ADIDAS ART XYZ456",
      correctedOcrText: "ADIDAS ART HQ6339",
      expectedArticleNumber: "HQ6339",
    });
    assert.equal(corrected.extractedArticleNumber, "HQ6339");
    assert.equal(corrected.mismatchFlags.length, 0);
  });

  it("7. Clothing size suitability runs independently of authenticity assessment", async () => {
    await measurementRepository.upsertMeasurements("auth-size-user", {
      chest_cm: 102,
      shoulder_width_cm: 45,
      measurement_unit: "cm",
    });
    const res = await fetchMarketplaceListing({
      url: "https://www.zara.com/in/en/heavyweight-tee-p12345.html",
      skipNetworkFetch: true,
      manual: {
        brandName: "Zara",
        productTitle: "Heavyweight Crew T-Shirt",
        productDomain: "clothing",
      },
    });
    assert.ok(res.listing);
    const sizeGuidance = await getAuthenticitySizeGuidance({
      userId: "auth-size-user",
      listing: res.listing,
    });
    assert.equal(sizeGuidance.available, true);
    assert.ok(sizeGuidance.recommendedSize !== null);
  });

  it("8. Enforces strict user isolation on saved investigations", async () => {
    const res = await fetchMarketplaceListing({
      url: "https://www.amazon.in/dp/B0ISOLATE",
      skipNetworkFetch: true,
      manual: { brandName: "Nike", productTitle: "Nike Tee" },
    });
    const official = await discoverOfficialProduct(res.listing!);
    const seller = await verifySeller(res.listing!);
    const sizeGuidance = await getAuthenticitySizeGuidance({ userId: "user-1", listing: res.listing! });
    const report = evaluateAuthenticityRisk({
      investigationId: "inv-isolated-1",
      listing: res.listing!,
      officialComparison: official,
      sellerVerification: seller,
      sizeGuidance,
    });
    await authenticityRepository.saveInvestigation("user-1", report);

    assert.ok(await authenticityRepository.getInvestigationForUser("inv-isolated-1", "user-1"));
    assert.equal(await authenticityRepository.getInvestigationForUser("inv-isolated-1", "user-2"), null);
  });

  it("9. Title match with incorrect article number flags POTENTIAL_RISK_INDICATORS", async () => {
    const res = await fetchMarketplaceListing({
      url: "https://www.flipkart.com/adidas-ultraboost-light/p/itm-bad",
      skipNetworkFetch: true,
      manual: {
        brandName: "Adidas",
        productTitle: "Adidas Ultraboost Light Running Shoes",
        articleNumber: "FAKE999",
      },
    });
    const official = await discoverOfficialProduct(res.listing!);
    const seller = await verifySeller(res.listing!);
    const sizeGuidance = await getAuthenticitySizeGuidance({ userId: null, listing: res.listing! });
    const report = evaluateAuthenticityRisk({
      investigationId: "inv-bad-art",
      listing: res.listing!,
      officialComparison: official,
      sellerVerification: seller,
      sizeGuidance,
    });
    assert.equal(report.outcome, "POTENTIAL_RISK_INDICATORS");
    assert.ok(report.warningsAndMissing.some((w) => w.includes("Article number discrepancy")));
  });

  it("10. Vision analysis validates images and returns unavailable when no vision key is set", async () => {
    assert.equal(validateImageDataUrl("not-an-image").valid, false);
    const tinyPng = "data:image/png;base64,iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAQAAAC1HAwCAAAAC0lEQVR42mNk+A8AAQUBAScY42YAAAAASUVORK5CYII=";
    assert.equal(validateImageDataUrl(tinyPng).valid, true);

    const prevOpenAI = process.env.OPENAI_API_KEY;
    const prevGemini = process.env.GEMINI_API_KEY;
    delete process.env.OPENAI_API_KEY;
    delete process.env.GEMINI_API_KEY;

    const vis = await analyzeProductImages({ domain: "footwear", purchasedImageDataUrl: tinyPng });
    assert.equal(vis.status, "unavailable");

    const ocr = await extractOcrFromImage(tinyPng);
    assert.equal(ocr.status, "unavailable");

    if (prevOpenAI) process.env.OPENAI_API_KEY = prevOpenAI;
    if (prevGemini) process.env.GEMINI_API_KEY = prevGemini;
  });

  it("11. Redacts invoice PII and parses structured label fields", () => {
    const redacted = redactInvoicePii("Customer: test@example.com Phone: +91 9876543210 PAN: ABCDE1234F ART: HQ6339");
    assert.ok(!redacted.includes("test@example.com"));
    assert.ok(!redacted.includes("9876543210"));
    assert.ok(!redacted.includes("ABCDE1234F"));
    const parsed = parseStructuredLabelFields("Adidas ART HQ6339 UK 9 Made in Vietnam");
    assert.equal(parsed.brandName, "Adidas");
    assert.equal(parsed.articleNumber, "HQ6339");
  });

  it("12. Official reference catalogue covers all 8 target brands", async () => {
    const all = await authenticityRepository.listOfficialProducts();
    const brands = new Set(all.map((p) => p.brandName));
    for (const b of ["Adidas", "Nike", "Puma", "Reebok", "New Balance", "Levi's", "Zara", "H&M"]) {
      assert.ok(brands.has(b), `Missing reference record for ${b}`);
    }
  });
});
