import test from "node:test";
import assert from "node:assert/strict";

import { ZaraAdapter } from "../src/lib/products/adapters/zara.adapter";
import { classifyRetailerTrust, validateProductUrl } from "../src/lib/products/urlSecurity";
import { matchProductAgainstCatalog } from "../src/lib/products/productMatcher";
import { resolveProductFromUrl } from "../src/lib/products/productResolver";
import { DEMO_PRODUCTS } from "../src/lib/sizing/constants";
import { computeRecommendation, normaliseBodyMeasurements } from "../src/lib/sizing/recommendationEngine";
import { discoverOfficialProduct } from "../src/lib/authenticity/officialDiscovery";
import { fetchMarketplaceListing } from "../src/lib/authenticity/marketplaceConnectors";

const zaraAdapter = new ZaraAdapter();

test("1. Official Zara product URL validates and matches ZaraAdapter", () => {
  const url = "https://www.zara.com/in/en/basic-heavyweight-t-shirt-p01887410.html";
  const v = validateProductUrl(url);
  assert.equal(v.valid, true);
  assert.equal(v.retailerDomain, "zara.com");
  assert.equal(zaraAdapter.canHandle(new URL(url)), true);
  assert.equal(zaraAdapter.validateUrl(new URL(url)).valid, true);
});

test("2. Zara product URL with valid product identifier extracts productId and sku", () => {
  const url = new URL("https://www.zara.com/in/en/basic-heavyweight-t-shirt-p01887410.html");
  const hints = zaraAdapter.extractFromUrlOnly(url);
  assert.equal(hints.productId, "01887410");
  assert.equal(hints.sku, "ZR-01887410");
  assert.equal(hints.productName, "Basic Heavyweight T Shirt");
});

test("3. Zara URL with missing product identifier rejects navigation/browse paths", () => {
  const browseUrl = new URL("https://www.zara.com/browse");
  assert.equal(zaraAdapter.validateUrl(browseUrl).valid, false);
  const rootUrl = new URL("https://www.zara.com/");
  assert.equal(zaraAdapter.validateUrl(rootUrl).valid, false);
});

test("4. Zara URL redirect to unverified domain is blocked by validateProductUrl", () => {
  const evilRedirect = validateProductUrl("https://evil-zara-clone.com/in/en/shirt-p01887410.html");
  assert.equal(evilRedirect.valid, false);
  assert.equal(evilRedirect.errorCode, "UNSUPPORTED_RETAILER");
});

test("5. Official domain verification marks zara.com as official_brand_verified", () => {
  const trust = classifyRetailerTrust("https://www.zara.com/in/en/shirt-p01887410.html");
  assert.equal(trust.trustStatus, "official_brand_verified");
  assert.ok(trust.label.includes("Zara"));
});

test("6. Lookalike Zara domain rejection never trusts substring 'zara' in hostname", () => {
  for (const fake of [
    "https://zara-outlet.com/shirt",
    "https://zara.attacker.com/shirt",
    "https://myzara.co/shirt",
  ]) {
    assert.equal(validateProductUrl(fake).valid, false);
    assert.notEqual(classifyRetailerTrust(fake).trustStatus, "official_brand_verified");
  }
});

test("7. Successful product metadata extraction from Zara JSON-LD + embedded state", () => {
  const html = `
    <html><head>
      <script type="application/ld+json">{
        "@type": "Product",
        "name": "Zara Heavyweight Boxy T-Shirt",
        "sku": "1887410",
        "color": "Ecru",
        "material": "100% Cotton",
        "image": ["https://static.zara.net/photos/1.jpg"],
        "offers": [{"size": "M", "price": 2290, "priceCurrency": "INR"}, {"size": "L", "price": 2290, "priceCurrency": "INR"}]
      }</script>
    </head><body>
      <a href="/in/en/size-guide">Size Guide</a>
      <script>window.zara = {"reference":"1887/410"};</script>
    </body></html>
  `;
  const extracted = zaraAdapter.extractProduct(
    new URL("https://www.zara.com/in/en/heavyweight-boxy-t-shirt-p01887410.html"),
    html
  );
  assert.equal(extracted.productName, "Zara Heavyweight Boxy T-Shirt");
  assert.equal(extracted.referenceCode, "1887/410");
  assert.equal(extracted.colour, "Ecru");
  assert.equal(extracted.material, "100% Cotton");
  assert.deepEqual(extracted.availableSizes, ["M", "L"]);
  assert.equal(extracted.sizeGuideUrl, "/in/en/size-guide");
});

test("8. Product identification without garment measurements does not fabricate sizes", () => {
  const extracted = zaraAdapter.extractProduct(
    new URL("https://www.zara.com/in/en/linen-overshirt-p04422110.html"),
    `<html><head><meta property="og:title" content="Zara Linen Overshirt"/></head></html>`
  );
  assert.equal(extracted.productName, "Zara Linen Overshirt");
  assert.deepEqual(extracted.availableSizes, []);
  assert.equal(extracted.fabricComposition, null);
});

test("9. General brand size chart without garment-specific measurements flags unverified/unavailable", () => {
  const body = normaliseBodyMeasurements({
    id: "b1",
    updated_at: new Date().toISOString(),
    chest_cm: 100,
    waist_cm: 84,
    hips_cm: 100,
    shoulder_width_cm: 45,
    neck_cm: 39,
    sleeve_length_cm: 64,
    inseam_cm: 81,
    thigh_cm: 56,
    height_cm: 180,
    measurement_unit: "cm",
  });
  const rec = computeRecommendation({
    productId: "zara-general-only",
    categorySlug: "t-shirts",
    isProductVerified: false,
    stretchLevel: null,
    body,
    garmentSizes: [],
    fitPreference: "Regular",
  });
  assert.equal(rec.isRecommendationPossible, false);
});

test("10. Exact product catalogue match resolves prod-zara-tshirt via official sample URL", async () => {
  const res = await resolveProductFromUrl("https://www.zara.com/sample/heavyweight-cotton-tshirt", DEMO_PRODUCTS);
  assert.equal(res.identificationStatus, "identified");
  assert.equal(res.matchingStatus, "exact_match");
  assert.equal(res.catalogStatus, "exact_product_match");
  assert.equal(res.retailerTrustStatus, "official_brand_verified");
  assert.equal(res.matchedProduct?.id, "prod-zara-tshirt");
});

test("11. Missing catalogue entry returns no_match without fabricating a product", () => {
  const res = matchProductAgainstCatalog(
    {
      brandName: "Zara",
      productName: "Zara Limited Metallic Bomber Jacket 2099",
      description: null,
      productUrl: "https://www.zara.com/in/en/metallic-bomber-p09999999.html",
      imageUrl: null,
      sku: "ZR-09999999",
      category: "Jackets",
      availableSizes: [],
      fitType: null,
      fabricComposition: null,
      stretchLevel: null,
      source: "retailer_adapter",
    },
    DEMO_PRODUCTS
  );
  assert.equal(res.bestMatch, null);
  assert.equal(res.overallStatus, "no_match");
});

test("12. Similar product must not be classified as exact_match", () => {
  const res = matchProductAgainstCatalog(
    {
      brandName: "Zara",
      productName: "Zara Heavyweight Boxy Crewneck",
      description: null,
      productUrl: "https://www.zara.com/in/en/heavyweight-boxy-crewneck-p07777777.html",
      imageUrl: null,
      sku: "ZR-07777777",
      category: "T-shirts",
      availableSizes: [],
      fitType: null,
      fabricComposition: null,
      stretchLevel: null,
      source: "retailer_adapter",
    },
    DEMO_PRODUCTS
  );
  assert.notEqual(res.overallStatus, "exact_match");
});

test("13. Anti-bot / malformed HTML handling does not throw or fabricate", () => {
  const malformed = `<html><head><script type="application/ld+json">{bad json</script></head><body><div>`;
  const extracted = zaraAdapter.extractProduct(
    new URL("https://www.zara.com/in/en/relaxed-shirt-p05555555.html"),
    malformed
  );
  assert.equal(extracted.brandName, "Zara");
  assert.equal(extracted.productId, "05555555");
  assert.deepEqual(extracted.availableSizes, []);
});

test("14. Existing Adidas and Flipkart product analysis regression remains intact", async () => {
  const flip = await fetchMarketplaceListing({
    url: "https://www.flipkart.com/adidas-solid-men-track-suit/p/itm7b7f3ced21020?pid=TKSHMD4ZRVAZ9GSE",
    skipNetworkFetch: true,
    manual: { brandName: "Adidas", productTitle: "Adidas Solid Men Track Suit" },
  });
  assert.equal(flip.valid, true);
  assert.equal(flip.listing?.marketplaceListingId, "itm7b7f3ced21020");
  assert.equal(flip.listing?.marketplacePid, "TKSHMD4ZRVAZ9GSE");

  const off = await discoverOfficialProduct(flip.listing!);
  assert.equal(off.classification, "NO_OFFICIAL_MATCH_FOUND");
});
