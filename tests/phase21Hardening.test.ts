import test from "node:test";
import assert from "node:assert/strict";

import {
  isPrivateOrReservedIp,
  parsePublicHtmlMetadata,
  validateRedirectLocation,
} from "../src/lib/authenticity/marketplaceConnectors";
import { discoverOfficialProduct } from "../src/lib/authenticity/officialDiscovery";
import { verifySeller } from "../src/lib/authenticity/sellerVerifier";
import { evaluatePriceIntelligence } from "../src/lib/authenticity/priceIntelligence";
import { evaluateAuthenticityRisk } from "../src/lib/authenticity/riskEngine";
import { getAuthenticitySizeGuidance } from "../src/lib/authenticity/sizeBridge";
import { authenticityRepository } from "../src/lib/db/repositories/authenticityRepository";
import type { MarketplaceListingData } from "../src/lib/authenticity/types";

function makeBaseListing(overrides: Partial<MarketplaceListingData> = {}): MarketplaceListingData {
  return {
    marketplace: "flipkart",
    marketplaceLabel: "Flipkart",
    listingUrl: "https://www.flipkart.com/adidas-solid-men-track-suit/p/itm7b7f3ced21020?pid=TKSHMD4ZRVAZ9GSE",
    retrievalStatus: "retrieved",
    retrievalNote: "Test fixture",
    marketplaceListingId: "itm7b7f3ced21020",
    marketplacePid: "TKSHMD4ZRVAZ9GSE",
    productTitle: "ADIDAS Solid Men Track Suit",
    brandName: "Adidas",
    productCategory: "Apparel",
    productDomain: "clothing",
    productDescription: null,
    productImages: [],
    sellerName: "HSAtlastradeFashion",
    sellerIdentifier: "e5c763d953f74a07",
    sellerRating: 4.5,
    sellerRatingCount: null,
    sellerTenure: "4 years with Flipkart",
    fulfilmentInfo: null,
    productRating: 3.8,
    productIdentifier: null,
    modelNumber: null,
    articleNumber: null,
    sku: null,
    colour: "GREFOU",
    availableSizes: [],
    specifications: {},
    mrpInr: 3999,
    listedPriceInr: 1999,
    discountText: "50% off",
    rawOffers: [],
    returnPolicy: "7 days return",
    warrantyInfo: null,
    countryOfOrigin: null,
    manufacturerOrImporter: null,
    lastCheckedAt: new Date().toISOString(),
    ...overrides,
  };
}

test("1. Flipkart Assured without Flipkart fulfilment keeps marketplaceFulfilment null", () => {
  const html = `
    <html><head><title>Sample Product</title></head><body>
    <script>window.__INITIAL_STATE__ = {"multiWidgetState":{"isFBF":false,"isFAssured":true,"text":"Fulfilled by ThirdPartySeller"}};</script>
    </body></html>
  `;
  const parsed = parsePublicHtmlMetadata(html, "PID123");
  assert.equal(parsed.fulfilmentDetails.flipkartAssured, true);
  assert.equal(parsed.fulfilmentDetails.marketplaceFulfilment, null);
  assert.equal(parsed.fulfilmentDetails.sellerFulfilment, "Fulfilled by ThirdPartySeller");
});

test("2. Seller fulfilment without Flipkart Assured sets sellerFulfilment and flipkartAssured=false", () => {
  const html = `
    <html><body>
    <script>window.__INITIAL_STATE__ = {"multiWidgetState":{"isFBF":false,"isFAssured":false,"label_1":{"value":{"text":"4.5"}},"icon_0":{"value":{"name":"SellOnFlipkartIcon"}},"label_0":{"value":{"text":"Fulfilled by HSAtlastradeFashion"}}}};</script>
    </body></html>
  `;
  const parsed = parsePublicHtmlMetadata(html, "TKSHMD4ZRVAZ9GSE");
  assert.equal(parsed.fulfilmentDetails.sellerFulfilment, "Fulfilled by HSAtlastradeFashion");
  assert.equal(parsed.fulfilmentDetails.flipkartAssured, false);
  assert.equal(parsed.fulfilmentDetails.marketplaceFulfilment, null);
});

test("3. Different rating counts across JSON-LD and page state are preserved separately without merging", () => {
  const html = `
    <html><head>
      <script type="application/ld+json">[{"@type":"Product","name":"Adidas Track Suit","aggregateRating":{"ratingValue":3.8,"ratingCount":478,"reviewCount":37}}]</script>
    </head><body>
      <script>window.__INITIAL_STATE__ = {"overallRating":{"average":4.1,"count":1200}};</script>
    </body></html>
  `;
  const parsed = parsePublicHtmlMetadata(html, "TKSHMD4ZRVAZ9GSE");
  assert.equal(parsed.ratingSources.length, 2);
  assert.equal(parsed.ratingSources[0].ratingCount, 478);
  assert.equal(parsed.ratingSources[0].reviewCount, 37);
  assert.equal(parsed.ratingSources[1].ratingCount, 1200);
  assert.ok(parsed.ratingDiscrepancyNote && parsed.ratingDiscrepancyNote.includes("differ"));
});

test("4. Marketplace style code is stored separately from brand article number and does not force EXACT_OFFICIAL_MATCH", async () => {
  const html = `
    <html><body>
      <script>window.__INITIAL_STATE__ = {"Style Code":{"value":{"text":["HQ6339"]}}};</script>
    </body></html>
  `;
  const parsed = parsePublicHtmlMetadata(html, "SHOG123");
  assert.equal(parsed.marketplaceStyleCode, "HQ6339");
  assert.equal(parsed.articleNumber, null);

  const listing = makeBaseListing({
    brandName: "Adidas",
    productTitle: "Adidas Ultraboost Light Running Shoes",
    marketplaceStyleCode: "HQ6339",
    articleNumber: null,
    modelNumber: null,
    brandArticleNumber: null,
  });
  const official = await discoverOfficialProduct(listing);
  assert.notEqual(official.classification, "EXACT_OFFICIAL_MATCH");
});

test("5. Seller authorization never inferred from ratings or fulfilment, and preserves source provenance", async () => {
  const listing = makeBaseListing({
    sellerName: "HSAtlastradeFashion",
    sellerIdentifier: "e5c763d953f74a07",
    sellerRating: 4.9,
    fulfilmentInfo: "Fulfilled by Flipkart · Flipkart Assured",
  });
  const seller = await verifySeller(listing);
  assert.equal(seller.classification, "SELLER_IDENTITY_VERIFIED_AUTH_UNKNOWN");
  assert.ok(seller.verificationSources[0].sourceUrl);
  assert.ok(seller.verificationSources[0].retrievedAt);
  assert.ok(seller.verificationSources[0].exactEvidence);
  assert.equal(seller.verificationSources[0].verificationStatus, "unverified");
  assert.equal(seller.explanation.toLowerCase().includes("liquidator"), false);
});

test("6. Official catalogue search failure yields OFFICIAL_CATALOGUE_UNAVAILABLE and never counterfeit", async () => {
  const originalList = authenticityRepository.listOfficialProducts;
  authenticityRepository.listOfficialProducts = async () => {
    throw new Error("Simulated official catalogue outage");
  };
  try {
    const listing = makeBaseListing();
    const official = await discoverOfficialProduct(listing);
    assert.equal(official.classification, "OFFICIAL_CATALOGUE_UNAVAILABLE");
    assert.ok(official.searchesExecuted && official.searchesExecuted[0].status === "unavailable");

    const seller = await verifySeller(listing);
    const size = await getAuthenticitySizeGuidance({ userId: null, listing });
    const report = evaluateAuthenticityRisk({
      investigationId: "inv-cat-outage",
      listing,
      officialComparison: official,
      sellerVerification: seller,
      sizeGuidance: size,
    });
    assert.equal(report.outcome, "INSUFFICIENT_EVIDENCE");
  } finally {
    authenticityRepository.listOfficialProducts = originalList;
  }
});

test("7. Discontinued product yields PRODUCT_DISCONTINUED without counterfeit classification", async () => {
  const listing = makeBaseListing({ isDiscontinued: true });
  const official = await discoverOfficialProduct(listing);
  assert.equal(official.classification, "PRODUCT_DISCONTINUED");

  const seller = await verifySeller(listing);
  const size = await getAuthenticitySizeGuidance({ userId: null, listing });
  const report = evaluateAuthenticityRisk({
    investigationId: "inv-discontinued",
    listing,
    officialComparison: official,
    sellerVerification: seller,
    sizeGuidance: size,
  });
  assert.notEqual(report.outcome, "STRONG_COUNTERFEIT_INDICATORS");
});

test("8. Conditional bank discount is never marked universally available or merged into unconditional price", () => {
  const listing = makeBaseListing({
    mrpInr: 3999,
    listedPriceInr: 1999,
    rawOffers: ["IndusInd Credit Card (₹160 off)"],
  });
  const price = evaluatePriceIntelligence({ listing, officialProduct: null });
  assert.equal(price.classifiedOffers[0].category, "bank_card_discount");
  assert.equal(price.classifiedOffers[0].availableToAllCustomers, false);
  assert.equal(price.classifiedOffers[0].changesCheckoutPayable, false);
  assert.equal(price.bankOfferPriceInr, 1839);
  assert.equal(price.effectivePayablePriceInr, 1999);
});

test("9. Unconditional price computes actualDiscountPercent and effectivePayablePriceInr accurately", () => {
  const listing = makeBaseListing({
    mrpInr: 3999,
    listedPriceInr: 1999,
    rawOffers: [],
  });
  const price = evaluatePriceIntelligence({ listing, officialProduct: null });
  assert.equal(price.marketplaceMrpInr, 3999);
  assert.equal(price.marketplaceSellingPriceInr, 1999);
  assert.equal(price.effectivePayablePriceInr, 1999);
  assert.equal(price.actualDiscountPercent, 50);
});

test("10. Conflicting product identifiers yield SIMILAR_PRODUCT_NOT_EXACT and POTENTIAL_RISK_INDICATORS", async () => {
  const listing = makeBaseListing({
    brandName: "Adidas",
    productTitle: "Adidas Ultraboost Light Running Shoes",
    colour: "Core Black",
    articleNumber: "WRONG-9999",
    modelNumber: "WRONG-9999",
    brandArticleNumber: "WRONG-9999",
  });
  const official = await discoverOfficialProduct(listing);
  assert.equal(official.classification, "SIMILAR_PRODUCT_NOT_EXACT");
  assert.ok(official.conflictingFields.includes("articleNumber"));

  const seller = await verifySeller(listing);
  const size = await getAuthenticitySizeGuidance({ userId: null, listing });
  const report = evaluateAuthenticityRisk({
    investigationId: "inv-conflict-ids",
    listing,
    officialComparison: official,
    sellerVerification: seller,
    sizeGuidance: size,
  });
  assert.equal(report.outcome, "POTENTIAL_RISK_INDICATORS");
});

test("11. Redirect to a private or loopback IP is blocked by SSRF policy", () => {
  const base = new URL("https://www.flipkart.com/adidas-solid-men-track-suit/p/itm7b7f3ced21020");
  assert.equal(validateRedirectLocation("http://127.0.0.1:8080/internal", base).allowed, false);
  assert.equal(validateRedirectLocation("http://169.254.169.254/latest/meta-data", base).allowed, false);
  assert.equal(validateRedirectLocation("http://localhost:3000/admin", base).allowed, false);
  assert.equal(isPrivateOrReservedIp("::ffff:127.0.0.1"), true);
  assert.equal(isPrivateOrReservedIp("10.20.30.40"), true);
});

test("12. Malformed marketplace HTML and invalid JSON-LD do not throw", () => {
  const malformedHtml = `
    <html><head>
      <script type="application/ld+json">{bad json: [unclosed</script>
      <title>Broken HTML Listing
    </head><body><div><span>unclosed`;
  const parsed = parsePublicHtmlMetadata(malformedHtml, null);
  assert.equal(parsed.isBlockedChallenge, false);
  assert.equal(parsed.priceInr, null);
  assert.deepEqual(parsed.ratingSources, []);
});
