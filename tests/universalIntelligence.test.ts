import test from "node:test";
import assert from "node:assert/strict";

import { runUniversalProductIntelligence } from "../src/lib/intelligence/universalProductIntelligence";
import { ingestBrandSizeChart, validateMeasurementUnits } from "../src/lib/intelligence/brandChartIngestion";
import { buildProvenanceLedger } from "../src/lib/intelligence/provenanceLedger";
import { fetchMarketplaceListing } from "../src/lib/authenticity/marketplaceConnectors";
import { classifyRawOffer, evaluatePriceIntelligence } from "../src/lib/authenticity/priceIntelligence";
import { getAuthenticitySizeGuidance } from "../src/lib/authenticity/sizeBridge";

test("Universal Intelligence: supports Amazon India, Flipkart, Myntra, AJIO, Zara, H&M, Nike, Adidas URLs", async () => {
  const urls = [
    "https://www.amazon.in/Nike-Air-Force-1/dp/B07X123456",
    "https://www.flipkart.com/adidas-solid-men-track-suit/p/itm7b7f3ced21020?pid=TKSHMD4ZRVAZ9GSE",
    "https://www.myntra.com/jeans/levis/levis-501/24681357/buy",
    "https://www.ajio.com/puma-velocity-nitro-2/p/469501234_black",
    "https://www.zara.com/in/en/basic-heavyweight-t-shirt-p01887410.html",
    "https://www2.hm.com/en_in/productpage.0970819001.html",
    "https://www.nike.com/in/t/air-force-1-07/CW2288-111",
    "https://www.adidas.co.in/ultraboost-light-shoes/HQ6339.html",
  ];
  for (const url of urls) {
    const res = await fetchMarketplaceListing({ url, skipNetworkFetch: true });
    assert.equal(res.valid, true, `Expected ${url} to validate`);
    assert.ok(res.listing);
  }
});

test("Failure Isolation 45: Marketplace succeeds even when official catalogue provider throws", async () => {
  const res = await runUniversalProductIntelligence(
    {
      url: "https://www.flipkart.com/adidas-solid-men-track-suit/p/itm7b7f3ced21020?pid=TKSHMD4ZRVAZ9GSE",
      skipNetworkFetch: true,
      manual: { brandName: "Adidas", productTitle: "Adidas Solid Men Track Suit", listedPriceInr: 1999 },
    },
    {
      discoverOfficial: async () => {
        throw new Error("Official catalogue timeout");
      },
    }
  );
  assert.equal(res.success, true);
  assert.ok(res.providerFailures.includes("official_catalogue"));
  assert.equal(res.report?.officialComparison.classification, "OFFICIAL_CATALOGUE_UNAVAILABLE");
  assert.equal(res.report?.priceIntelligence.marketplaceSellingPriceInr, 1999);
});

test("Failure Isolation 46: Product identification succeeds even when fit intelligence throws", async () => {
  const res = await runUniversalProductIntelligence(
    {
      url: "https://www.flipkart.com/adidas-ultraboost-light/p/itm12345?pid=SHOG123",
      skipNetworkFetch: true,
      manual: { brandName: "Adidas", productTitle: "Adidas Ultraboost Light", articleNumber: "HQ6339" },
    },
    {
      getSizeGuidanceFn: async () => {
        throw new Error("Python Fit Engine unavailable");
      },
    }
  );
  assert.equal(res.success, true);
  assert.ok(res.providerFailures.includes("fit_intelligence"));
  assert.equal(res.report?.sizeGuidance.available, false);
  assert.equal(res.report?.officialComparison.classification, "EXACT_OFFICIAL_MATCH");
});

test("Failure Isolation 48 & 50: Seller verifier & all downstream providers failing still return structured partial report", async () => {
  const res = await runUniversalProductIntelligence(
    {
      url: "https://www.flipkart.com/adidas-solid-men-track-suit/p/itm7b7f3ced21020?pid=TKSHMD4ZRVAZ9GSE",
      skipNetworkFetch: true,
    },
    {
      discoverOfficial: async () => {
        throw new Error("Official down");
      },
      verifySellerFn: async () => {
        throw new Error("Seller verifier down");
      },
      getSizeGuidanceFn: async () => {
        throw new Error("Fit engine down");
      },
    }
  );
  assert.equal(res.success, true);
  assert.equal(res.providerFailures.length, 3);
  assert.ok(res.report);
  assert.ok(res.provenanceLedger);
});

test("Fit Intelligence 36-44: Brand chart ingestion, invalid unit rejection, and demo-data guard", () => {
  assert.equal(validateMeasurementUnits("cm").valid, true);
  assert.equal(validateMeasurementUnits("in").valid, true);
  assert.equal(validateMeasurementUnits("uk").valid, true);
  assert.equal(validateMeasurementUnits("stones").valid, false);

  // Demo data can NEVER appear as verified production data
  const demoChart = ingestBrandSizeChart({
    brandName: "Zara",
    category: "T-shirts",
    productDomain: "clothing",
    measurementType: "brand_size_chart_measurements",
    units: "cm",
    sizeLabels: ["M", "L"],
    dimensions: { M: { chest: 102 }, L: { chest: 108 } },
    sourceUrl: "https://www.zara.com/in/en/size-guide",
    isVerifiedOfficialSource: true,
    isDemoData: true,
  });
  assert.equal(demoChart.valid, true);
  assert.equal(demoChart.chart?.verificationStatus, "unverified");
  assert.equal(demoChart.chart?.provenance, "SEEDED_DEVELOPMENT_DATA");

  // Unparsed size guide URL stops at size_guide_url_discovered
  const discoveredOnly = ingestBrandSizeChart({
    brandName: "Zara",
    category: "T-shirts",
    productDomain: "clothing",
    measurementType: "brand_size_chart_measurements",
    units: "cm",
    sizeLabels: [],
    dimensions: {},
    sourceUrl: "https://www.zara.com/in/en/size-guide",
  });
  assert.equal(discoveredOnly.chart?.chartStage, "size_guide_url_discovered");

  // Verified product-specific garment measurements
  const verifiedGarment = ingestBrandSizeChart({
    brandName: "Adidas",
    category: "Tracksuits",
    productDomain: "clothing",
    measurementType: "product_specific_garment_measurements",
    units: "cm",
    sizeLabels: ["M", "L"],
    dimensions: { M: { chest: 106, garment_length: 71 }, L: { chest: 112, garment_length: 73 } },
    sourceUrl: "https://www.adidas.co.in/size-chart",
    isVerifiedOfficialSource: true,
    isDemoData: false,
  });
  assert.equal(verifiedGarment.chart?.chartStage, "product_specific_garment_measurements_available");
  assert.equal(verifiedGarment.chart?.verificationStatus, "verified");
});

test("Provenance Ledger & Price Offers: separates conditional/EMI offers and tracks origins", async () => {
  const res = await runUniversalProductIntelligence({
    url: "https://www.flipkart.com/adidas-ultraboost-light/p/itm123?pid=SHOG123",
    skipNetworkFetch: true,
    manual: { brandName: "Adidas", productTitle: "Adidas Ultraboost Light", articleNumber: "HQ6339", listedPriceInr: 13299 },
  });
  assert.ok(res.report);
  const ledger = buildProvenanceLedger(res.report);
  assert.ok(ledger.seededData.length > 0);
  assert.ok(ledger.derivedCalculations.length > 0);

  const emi = classifyRawOffer("No Cost EMI ₹1108/month");
  assert.equal(emi.category, "emi_promotion");
  assert.equal(emi.changesCheckoutPayable, false);

  const price = evaluatePriceIntelligence({ listing: res.report.listing, officialProduct: null });
  assert.equal(price.historicalPriceInr, null);

  const guidance = await getAuthenticitySizeGuidance({ userId: null, listing: res.report.listing });
  assert.equal(guidance.available, false);
});
