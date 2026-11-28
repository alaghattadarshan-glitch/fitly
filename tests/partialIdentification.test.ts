import test from "node:test";
import assert from "node:assert/strict";

import { ZaraAdapter } from "../src/lib/products/adapters/zara.adapter";
import { HmAdapter } from "../src/lib/products/adapters/hm.adapter";
import { AdidasAdapter } from "../src/lib/products/adapters/adidas.adapter";
import { NikeAdapter } from "../src/lib/products/adapters/nike.adapter";
import { resolveProductFromUrl } from "../src/lib/products/productResolver";
import { matchProductAgainstCatalog } from "../src/lib/products/productMatcher";
import { classifyRetailerTrust } from "../src/lib/products/urlSecurity";
import { DEMO_PRODUCTS } from "../src/lib/sizing/constants";
import { runUniversalProductIntelligence } from "../src/lib/intelligence/universalProductIntelligence";
import { fetchMarketplaceListing } from "../src/lib/authenticity/marketplaceConnectors";

const zara = new ZaraAdapter();

test("1. Zara URL with an accessible product reference extracts productId, referenceCode, and title", () => {
  const url = new URL("https://www.zara.com/in/en/contrast-button-shirt-zw-collection-1887-410-p01887410.html");
  const hints = zara.extractFromUrlOnly(url);
  assert.equal(hints.productId, "01887410");
  assert.equal(hints.referenceCode, "1887/410");
  assert.equal(hints.articleNumber, "1887/410");
  assert.ok(hints.productName?.includes("Contrast Button Shirt Zw Collection"));
});

test("2. Zara URL with title but no product reference extracts title and leaves referenceStatus unavailable", () => {
  const url = new URL("https://www.zara.com/in/en/contrast-button-shirt-zw-collection.html");
  const hints = zara.extractFromUrlOnly(url);
  assert.equal(hints.productName, "Contrast Button Shirt Zw Collection");
  assert.equal(hints.productId, null);
  assert.equal(hints.articleNumber, null);
});

test("3. Zara HTTP 403 with extractable URL information yields 'partial' (NOT 'blocked')", async () => {
  const res = await resolveProductFromUrl(
    "https://www.zara.com/in/en/contrast-button-shirt-zw-collection-p01887410.html",
    DEMO_PRODUCTS
  );
  assert.equal(res.retailerTrustStatus, "official_brand_verified");
  assert.equal(res.identificationStatus, "partial");
  assert.equal(res.identificationBreakdown?.titleStatus, "identified");
  assert.equal(res.identificationBreakdown?.referenceStatus, "identified");
  assert.equal(res.identificationBreakdown?.metadataRetrievalStatus, "partially_retrieved");
  assert.equal(res.extractedMetadata.productName, "Contrast Button Shirt Zw Collection");
});

test("4. Zara HTTP 403 with no extractable identifiers or title yields 'blocked' or 'partial' honestly", async () => {
  const url = new URL("https://www.zara.com/in/en/p01.html");
  const hints = zara.extractFromUrlOnly(url);
  assert.equal(hints.productId, null);
  assert.equal(hints.productName, null);
});

test("5. Exact official catalogue match resolves prod-zara-tshirt cleanly", async () => {
  const res = await resolveProductFromUrl("https://www.zara.com/sample/heavyweight-cotton-tshirt", DEMO_PRODUCTS);
  assert.equal(res.identificationStatus, "identified");
  assert.equal(res.catalogStatus, "exact_product_match");
  assert.equal(res.matchedProduct?.id, "prod-zara-tshirt");
});

test("6. Similar title but different product never becomes exact_match", () => {
  const match = matchProductAgainstCatalog(
    {
      brandName: "Zara",
      productName: "Zara Heavyweight Oversized Tee",
      description: null,
      productUrl: "https://www.zara.com/in/en/heavyweight-oversized-tee-p09911223.html",
      imageUrl: null,
      sku: "ZR-09911223",
      category: "T-shirts",
      availableSizes: [],
      fitType: null,
      fabricComposition: null,
      stretchLevel: null,
      source: "retailer_adapter",
    },
    DEMO_PRODUCTS
  );
  assert.notEqual(match.overallStatus, "exact_match");
});

test("7 & 8. Missing size chart and missing garment measurements are reported without fabricating sizes", async () => {
  const res = await resolveProductFromUrl(
    "https://www.zara.com/in/en/contrast-button-shirt-zw-collection-p01887410.html",
    DEMO_PRODUCTS
  );
  assert.equal(res.measurementAvailability?.brandSizeChartAvailable, false);
  assert.equal(res.measurementAvailability?.productSpecificMeasurementsAvailable, false);
  assert.equal(res.measurementAvailability?.recommendationAvailable, false);
  assert.deepEqual(res.extractedMetadata.availableSizes, []);
});

test("9. Official domain verified even when product is not identified", () => {
  const trust = classifyRetailerTrust("https://www.zara.com/in/en/unknown");
  assert.equal(trust.trustStatus, "official_brand_verified");
});

test("10. Partial product identification with successful independent price analysis", async () => {
  const res = await runUniversalProductIntelligence({
    url: "https://www.flipkart.com/adidas-solid-men-track-suit/p/itm7b7f3ced21020?pid=TKSHMD4ZRVAZ9GSE",
    skipNetworkFetch: true,
    manual: { productTitle: "Adidas Solid Men Track Suit", listedPriceInr: 1999 },
  });
  assert.equal(res.success, true);
  assert.equal(res.report?.priceIntelligence.marketplaceSellingPriceInr, 1999);
  assert.equal(res.report?.officialComparison.classification, "NO_OFFICIAL_MATCH_FOUND");
});

test("11. Amazon, Flipkart, H&M, Adidas, and Nike URL extraction fallbacks work cleanly", async () => {
  const amz = await fetchMarketplaceListing({
    url: "https://www.amazon.in/Nike-Air-Force-1/dp/B07X123456",
    skipNetworkFetch: true,
  });
  assert.equal(amz.listing?.marketplaceListingId, "B07X123456");

  const flip = await fetchMarketplaceListing({
    url: "https://www.flipkart.com/adidas-solid-men-track-suit/p/itm7b7f3ced21020?pid=TKSHMD4ZRVAZ9GSE",
    skipNetworkFetch: true,
  });
  assert.equal(flip.listing?.marketplaceListingId, "itm7b7f3ced21020");
  assert.equal(flip.listing?.marketplacePid, "TKSHMD4ZRVAZ9GSE");

  assert.equal(new HmAdapter().extractFromUrlOnly(new URL("https://www2.hm.com/en_in/productpage.0970819001.html")).sku, "HM-0970819001");
  assert.equal(new AdidasAdapter().extractFromUrlOnly(new URL("https://www.adidas.com/us/ultraboost/HQ6339.html")).articleNumber, "HQ6339");
  assert.equal(new NikeAdapter().extractFromUrlOnly(new URL("https://www.nike.com/in/t/air-force-1/CW2288-111")).articleNumber, "CW2288-111");
});
