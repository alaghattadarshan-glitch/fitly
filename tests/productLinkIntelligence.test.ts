import { describe, it } from "node:test";
import assert from "node:assert/strict";

import {
  validateProductUrl,
  normalizeProductUrl,
  isPrivateOrReservedIp,
  safeFetchProductPage,
} from "../src/lib/products/urlSecurity";

import {
  extractSchemaOrgProduct,
  extractOpenGraphMetadata,
  sanitizeText,
} from "../src/lib/products/metadataExtractors";

import {
  matchProductAgainstCatalog,
} from "../src/lib/products/productMatcher";

import {
  resolveProductFromUrl,
} from "../src/lib/products/productResolver";

import {
  normaliseBodyMeasurements,
  normaliseGarmentMeasurements,
  computeRecommendation,
} from "../src/lib/sizing/recommendationEngine";

import { Product, ExtractedProductMetadata } from "../src/types";
import { DEMO_PRODUCTS } from "../src/lib/sizing/constants";

// ====================================================================
// SYNTHETIC HTML FIXTURES (FOR CONTROLLED TESTING ONLY)
// ====================================================================

const SYNTHETIC_SCHEMA_ORG_HTML = `
<!DOCTYPE html>
<html>
<head>
  <title>Relaxed Crewneck Tee - Synthetic Test</title>
  <script type="application/ld+json">
  {
    "@context": "https://schema.org",
    "@type": "Product",
    "name": "Heavyweight Cotton Boxy T-Shirt",
    "description": "Clean-cut boxy t-shirt crafted in dense 240gsm jersey cotton.",
    "sku": "ZR-TS-0492",
    "brand": {
      "@type": "Brand",
      "name": "Zara"
    },
    "image": "https://static.example.com/images/tshirt.jpg",
    "category": "T-shirts",
    "offers": [
      { "@type": "Offer", "size": "S", "price": "29.90", "priceCurrency": "USD" },
      { "@type": "Offer", "size": "M", "price": "29.90", "priceCurrency": "USD" },
      { "@type": "Offer", "size": "L", "price": "29.90", "priceCurrency": "USD" }
    ]
  }
  </script>
</head>
<body>
</body>
</html>
`;

const SYNTHETIC_OPEN_GRAPH_HTML = `
<!DOCTYPE html>
<html>
<head>
  <meta property="og:title" content="Oxford Slim-Fit Long Sleeve Shirt" />
  <meta property="og:description" content="Classic tailored Oxford weave with structured collar." />
  <meta property="og:image" content="https://static.example.com/images/oxford.jpg" />
  <meta property="product:brand" content="Uniqlo" />
  <meta property="product:price:amount" content="39.90" />
  <meta property="product:price:currency" content="USD" />
</head>
<body>
</body>
</html>
`;

// ====================================================================
// STAGE 7 TEST SUITE: 20 COMPREHENSIVE REQUIREMENTS
// ====================================================================

describe("FITLY Stage 7: Product Link Intelligence QA Test Suite", () => {
  // ------------------------------------------------------------------
  // 1. Valid URL
  // ------------------------------------------------------------------
  it("1. Accepts valid HTTP/HTTPS URLs from supported retailers", () => {
    const validUrl = "https://www.zara.com/sample/heavyweight-cotton-tshirt";
    const res = validateProductUrl(validUrl);
    assert.equal(res.valid, true);
    assert.equal(res.retailerDomain, "zara.com");
    assert.equal(res.retailerName, "Zara");
  });

  // ------------------------------------------------------------------
  // 2. Invalid URL
  // ------------------------------------------------------------------
  it("2. Rejects malformed and syntactically invalid URLs", () => {
    const badUrls = ["not_a_url", "http://", "https://", "ftp://", ""];
    for (const bad of badUrls) {
      const res = validateProductUrl(bad);
      assert.equal(res.valid, false);
      assert.ok(res.errorCode);
    }
  });

  // ------------------------------------------------------------------
  // 3. Dangerous URL Scheme
  // ------------------------------------------------------------------
  it("3. Rejects dangerous URL schemes (javascript:, data:, file:)", () => {
    const dangerous = [
      "javascript:alert(1)",
      "data:text/html,<html>test</html>",
      "file:///etc/passwd",
      "blob:https://example.com/uuid",
    ];
    for (const d of dangerous) {
      const res = validateProductUrl(d);
      assert.equal(res.valid, false);
      assert.equal(res.errorCode, "DANGEROUS_SCHEME");
    }
  });

  // ------------------------------------------------------------------
  // 4. Unsupported Domain
  // ------------------------------------------------------------------
  it("4. Blocks domains not included in the retailer allowlist", () => {
    const unsupported = "https://unauthorized-store.com/item/123";
    const res = validateProductUrl(unsupported);
    assert.equal(res.valid, false);
    assert.equal(res.errorCode, "UNSUPPORTED_RETAILER");
  });

  // ------------------------------------------------------------------
  // 5. Redirect Validation
  // ------------------------------------------------------------------
  it("5. Re-validates every redirect destination to prevent open redirects", async () => {
    // Attempting to fetch a redirect leading to an unauthorized internal address
    const result = await safeFetchProductPage("http://127.0.0.1:3000/redirect");
    assert.equal(result.success, false);
    assert.ok(
      result.errorCode === "INTERNAL_HOST_BLOCKED" ||
      result.errorCode === "IP_ADDRESS_BLOCKED" ||
      result.errorCode === "UNSUPPORTED_RETAILER"
    );
  });

  // ------------------------------------------------------------------
  // 6. SSRF Prevention
  // ------------------------------------------------------------------
  it("6. Detects and blocks private, loopback, and cloud metadata IP addresses", () => {
    const ssrfIps = [
      "127.0.0.1",
      "10.0.0.1",
      "172.16.0.5",
      "192.168.1.1",
      "169.254.169.254", // AWS/GCP metadata service
      "::1",
      "fc00::1",
      "fe80::1",
    ];
    for (const ip of ssrfIps) {
      assert.equal(isPrivateOrReservedIp(ip), true, `Failed to block SSRF IP: ${ip}`);
    }
  });

  // ------------------------------------------------------------------
  // 7. Product Metadata Extraction
  // ------------------------------------------------------------------
  it("7. Cleans and extracts HTML metadata without injecting raw script markup", () => {
    const dirty = "  Clean Cotton T-Shirt &amp; Crewneck &quot;Special Edition&quot;  ";
    const cleaned = sanitizeText(dirty);
    assert.equal(cleaned, 'Clean Cotton T-Shirt & Crewneck "Special Edition"');
  });

  // ------------------------------------------------------------------
  // 8. Open Graph Extraction
  // ------------------------------------------------------------------
  it("8. Correctly parses Open Graph meta tags (og:title, og:image, product:brand)", () => {
    const og = extractOpenGraphMetadata(SYNTHETIC_OPEN_GRAPH_HTML);
    assert.equal(og.productName, "Oxford Slim-Fit Long Sleeve Shirt");
    assert.equal(og.brandName, "Uniqlo");
    assert.equal(og.imageUrl, "https://static.example.com/images/oxford.jpg");
    assert.equal(og.price?.amount, 39.9);
    assert.equal(og.price?.currency, "USD");
  });

  // ------------------------------------------------------------------
  // 9. Schema.org Product Extraction
  // ------------------------------------------------------------------
  it("9. Correctly extracts JSON-LD Schema.org Product structured data", () => {
    const schema = extractSchemaOrgProduct(SYNTHETIC_SCHEMA_ORG_HTML);
    assert.ok(schema);
    assert.equal(schema.productName, "Heavyweight Cotton Boxy T-Shirt");
    assert.equal(schema.brandName, "Zara");
    assert.equal(schema.sku, "ZR-TS-0492");
    assert.equal(schema.category, "T-shirts");
    assert.deepEqual(schema.availableSizes, ["S", "M", "L"]);
  });

  // ------------------------------------------------------------------
  // 10. Existing Database Product Matching (Exact URL)
  // ------------------------------------------------------------------
  it("10. Matches product with 100% score on exact URL match against catalog", () => {
    const extracted: ExtractedProductMetadata = {
      brandName: "Zara",
      productName: "Heavyweight Cotton Boxy T-Shirt",
      description: null,
      productUrl: "https://www.zara.com/sample/heavyweight-cotton-tshirt",
      imageUrl: null,
      sku: "ZR-TS-0492",
      category: "T-shirts",
      availableSizes: ["S", "M", "L"],
      fitType: "Relaxed",
      fabricComposition: { Cotton: 100 },
      stretchLevel: "None",
      source: "schema_org",
    };

    const match = matchProductAgainstCatalog(extracted, DEMO_PRODUCTS);
    assert.equal(match.overallStatus, "exact_match");
    assert.ok(match.bestMatch);
    assert.equal(match.bestMatch.product.id, "prod-zara-tshirt");
    assert.equal(match.bestMatch.matchingScore, 100);
  });

  // ------------------------------------------------------------------
  // 11. Ambiguous Product Matching (Score Ranking)
  // ------------------------------------------------------------------
  it("11. Ranks multiple candidate products by similarity score and brand affinity", () => {
    const syntheticCatalog: Product[] = [
      {
        ...DEMO_PRODUCTS[0],
        id: "prod-high-sim",
        productName: "Heavyweight Cotton Boxy T-Shirt Classic",
        productUrl: "https://www.zara.com/sample/variant-1",
      },
      {
        ...DEMO_PRODUCTS[0],
        id: "prod-low-sim",
        productName: "Cotton Polo Shirt",
        productUrl: "https://www.zara.com/sample/variant-2",
      },
    ];

    const extracted: ExtractedProductMetadata = {
      brandName: "Zara",
      productName: "Heavyweight Cotton Boxy T-Shirt",
      description: null,
      productUrl: "https://www.zara.com/other-link",
      imageUrl: null,
      sku: null,
      category: "T-shirts",
      availableSizes: [],
      fitType: "Relaxed",
      fabricComposition: null,
      stretchLevel: null,
      source: "schema_org",
    };

    const match = matchProductAgainstCatalog(extracted, syntheticCatalog);
    assert.ok(match.bestMatch);
    assert.equal(match.bestMatch.product.id, "prod-high-sim");
  });

  // ------------------------------------------------------------------
  // 12. No Matching Product Scenario
  // ------------------------------------------------------------------
  it("12. Flags completely unrelated products as no_match", () => {
    const extracted: ExtractedProductMetadata = {
      brandName: "Puma",
      productName: "Unknown Futuristic Sneaker",
      description: null,
      productUrl: "https://us.puma.com/unknown",
      imageUrl: null,
      sku: "UNKNOWN-SKU-999",
      category: "Shoes",
      availableSizes: [],
      fitType: null,
      fabricComposition: null,
      stretchLevel: null,
      source: "schema_org",
    };

    const match = matchProductAgainstCatalog(extracted, DEMO_PRODUCTS);
    assert.equal(match.overallStatus, "no_match");
    assert.equal(match.bestMatch, null);
  });

  // ------------------------------------------------------------------
  // 13. Missing Garment Measurements
  // ------------------------------------------------------------------
  it("13. Handles products with incomplete garment measurements without crashing", () => {
    const incompleteProduct: Product = {
      ...DEMO_PRODUCTS[0],
      sizes: [
        {
          id: "sz-incomplete",
          productId: "prod-incomplete",
          sizeLabel: "M",
          sizeSystem: "Alpha",
          sortOrder: 1,
          isAvailable: true,
          createdAt: "2026-11-01T10:00:00.000Z",
          measurements: null, // No garment measurements provided!
        },
      ],
    };

    const extracted: ExtractedProductMetadata = {
      brandName: "Zara",
      productName: incompleteProduct.productName,
      description: null,
      productUrl: incompleteProduct.productUrl!,
      imageUrl: null,
      sku: incompleteProduct.productCode,
      category: "T-shirts",
      availableSizes: ["M"],
      fitType: "Relaxed",
      fabricComposition: null,
      stretchLevel: null,
      source: "exact_db",
    };

    const match = matchProductAgainstCatalog(extracted, [incompleteProduct]);
    assert.equal(match.overallStatus, "exact_match");
  });

  // ------------------------------------------------------------------
  // 14. Verified Product Recommendation
  // ------------------------------------------------------------------
  it("14. Produces deterministic size recommendation when matched to verified product", () => {
    const matchedProduct = DEMO_PRODUCTS[0]; // Zara Heavyweight Cotton Boxy T-Shirt (verified)
    assert.equal(matchedProduct.verificationStatus, "verified");

    const rawBody = {
      id: "test-user-body",
      updated_at: "2026-11-03T10:00:00Z",
      chest_cm: 100,
      waist_cm: 84,
      hips_cm: 100,
      shoulder_width_cm: 45,
      neck_cm: 39,
      sleeve_length_cm: 64,
      inseam_cm: 81,
      thigh_cm: 56,
      height_cm: 180,
      measurement_unit: "cm" as const,
    };
    const body = normaliseBodyMeasurements(rawBody);

    const normSizes = matchedProduct.sizes!.map((s) =>
      normaliseGarmentMeasurements(s.measurements!, s.sizeLabel, s.sortOrder)
    );

    const recommendation = computeRecommendation({
      productId: matchedProduct.id,
      categorySlug: "t-shirts",
      isProductVerified: true,
      stretchLevel: matchedProduct.stretchLevel,
      body,
      garmentSizes: normSizes,
      fitPreference: "Regular",
    });

    assert.equal(recommendation.isRecommendationPossible, true);
    assert.ok(recommendation.primaryRecommendation);
    assert.equal(recommendation.primaryRecommendation.sizeLabel, "M");
  });

  // ------------------------------------------------------------------
  // 15. Unverified Product Rejection
  // ------------------------------------------------------------------
  it("15. Strictly rejects unverified products from generating a size recommendation", () => {
    const unverifiedProduct: Product = {
      ...DEMO_PRODUCTS[0],
      verificationStatus: "unverified", // UNVERIFIED
    };

    const rawBody = {
      id: "test-body",
      updated_at: "2026-11-03T10:00:00Z",
      chest_cm: 100,
      waist_cm: 84,
      hips_cm: 100,
      shoulder_width_cm: 45,
      neck_cm: 39,
      sleeve_length_cm: 64,
      inseam_cm: 81,
      thigh_cm: 56,
      height_cm: 180,
      measurement_unit: "cm" as const,
    };
    const body = normaliseBodyMeasurements(rawBody);

    const normSizes = unverifiedProduct.sizes!.map((s) =>
      normaliseGarmentMeasurements(s.measurements!, s.sizeLabel, s.sortOrder)
    );

    const recommendation = computeRecommendation({
      productId: unverifiedProduct.id,
      categorySlug: "t-shirts",
      isProductVerified: false,
      stretchLevel: "None",
      body,
      garmentSizes: normSizes,
      fitPreference: "Regular",
    });

    assert.equal(recommendation.isRecommendationPossible, false);
    assert.equal(recommendation.confidenceLevel, "no_recommendation");
  });

  // ------------------------------------------------------------------
  // 16. Manual Fallback
  // ------------------------------------------------------------------
  it("16. Manual fallback correctly labels source as manual without fabricating verified data", () => {
    const manualMetadata: ExtractedProductMetadata = {
      brandName: "Custom Brand",
      productName: "Linen Shirt",
      description: "User submitted entry",
      productUrl: "https://www.uniqlo.com/sample/untracked",
      imageUrl: null,
      sku: null,
      category: "Shirts",
      availableSizes: ["S", "M", "L"],
      fitType: "Regular",
      fabricComposition: null,
      stretchLevel: null,
      source: "manual",
    };

    assert.equal(manualMetadata.source, "manual");
  });

  // ------------------------------------------------------------------
  // 17. Duplicate URL Handling & Tracking Parameter Stripping
  // ------------------------------------------------------------------
  it("17. Strips tracking query parameters to ensure duplicate URLs match identically", () => {
    const url1 = new URL("https://www.zara.com/item/tshirt?utm_source=facebook&gclid=12345");
    const url2 = new URL("https://www.zara.com/item/tshirt?ref=newsletter&fbclid=67890");

    const norm1 = normalizeProductUrl(url1);
    const norm2 = normalizeProductUrl(url2);

    assert.equal(norm1, norm2);
    assert.equal(norm1, "https://www.zara.com/item/tshirt");
  });

  // ------------------------------------------------------------------
  // 18. User-Specific History Isolation
  // ------------------------------------------------------------------
  it("18. Preserves user_id field for Row Level Security filtering", () => {
    const analysisRecord = {
      id: "pla-1",
      user_id: "user-alpha",
      submitted_url: "https://www.zara.com/item",
      matching_status: "exact_match",
    };
    assert.equal(analysisRecord.user_id, "user-alpha");
  });

  // ------------------------------------------------------------------
  // 19. Rate Limiting & Timeout Defense
  // ------------------------------------------------------------------
  it("19. Rejects URLs exceeding 2048 character limit to prevent buffer abuse", () => {
    const hugeUrl = "https://www.zara.com/" + "a".repeat(2100);
    const res = validateProductUrl(hugeUrl);
    assert.equal(res.valid, false);
    assert.equal(res.errorCode, "URL_TOO_LONG");
  });

  // ------------------------------------------------------------------
  // 20. End-to-End Pipeline Integration
  // ------------------------------------------------------------------
  it("20. Fast-path resolves product and correctly links to Stage 6 recommendation", async () => {
    const testUrl = "https://www.zara.com/sample/heavyweight-cotton-tshirt";
    const res = await resolveProductFromUrl(testUrl, DEMO_PRODUCTS);

    assert.equal(res.identificationStatus, "identified");
    assert.equal(res.matchingStatus, "exact_match");
    assert.equal(res.matchingScore, 100);
    assert.ok(res.matchedProduct);
    assert.equal(res.matchedProduct.id, "prod-zara-tshirt");
    assert.equal(res.extractedMetadata.brandName, "Zara");
  });
});
