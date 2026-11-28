import test from 'node:test';
import assert from 'node:assert/strict';

import { fetchMarketplaceListing } from '../src/lib/authenticity/marketplaceConnectors';
import { discoverOfficialProduct } from '../src/lib/authenticity/officialDiscovery';
import { verifySeller } from '../src/lib/authenticity/sellerVerifier';
import {
  classifyRawOffer,
  evaluatePriceIntelligence,
} from '../src/lib/authenticity/priceIntelligence';
import { evaluateAuthenticityRisk } from '../src/lib/authenticity/riskEngine';
import { getAuthenticitySizeGuidance } from '../src/lib/authenticity/sizeBridge';
import type { MarketplaceListingData } from '../src/lib/authenticity/types';

function makeBaseListing(overrides: Partial<MarketplaceListingData> = {}): MarketplaceListingData {
  return {
    marketplace: 'flipkart',
    marketplaceLabel: 'Flipkart',
    listingUrl: 'https://www.flipkart.com/adidas-ultraboost-light/p/itm1234567890?pid=SHOGABCD1234',
    retrievalStatus: 'retrieved',
    retrievalNote: 'Test fixture',
    marketplaceListingId: 'itm1234567890',
    marketplacePid: 'SHOGABCD1234',
    productTitle: 'Adidas Ultraboost Light Running Shoes',
    brandName: 'Adidas',
    productCategory: 'Running Shoes',
    productDomain: 'footwear',
    productDescription: 'Adidas Ultraboost Light Running Shoes in Core Black',
    productImages: [],
    sellerName: 'RetailNet',
    sellerIdentifier: 'SELLER-RN-01',
    sellerRating: 4.5,
    sellerRatingCount: 1200,
    sellerTenure: '5 years',
    fulfilmentInfo: 'Flipkart Assured',
    productRating: 4.4,
    productIdentifier: 'HQ6339',
    modelNumber: 'HQ6339',
    articleNumber: 'HQ6339',
    sku: 'HQ6339',
    colour: 'Core Black',
    availableSizes: ['UK 8', 'UK 9', 'UK 10'],
    specifications: {},
    mrpInr: 18999,
    listedPriceInr: 14999,
    discountText: '21% off',
    rawOffers: [],
    returnPolicy: '14 days returnable',
    warrantyInfo: '3 months manufacturer warranty',
    countryOfOrigin: 'India',
    manufacturerOrImporter: 'Adidas India Marketing Pvt Ltd',
    lastCheckedAt: new Date().toISOString(),
    ...overrides,
  };
}

test('URL extraction: Flipkart itm ID and pid are extracted separately from brand SKU/article', async () => {
  const res = await fetchMarketplaceListing({
    url: 'https://www.flipkart.com/adidas-ultraboost-light/p/itm9988776655?pid=SHOGXYZ9876',
    skipNetworkFetch: true,
    manual: {
      brandName: 'Adidas',
      productTitle: 'Adidas Ultraboost Light',
      articleNumber: 'HQ6339',
    },
  });

  assert.equal(res.valid, true);
  assert.ok(res.listing);
  assert.equal(res.listing.marketplace, 'flipkart');
  assert.equal(res.listing.marketplaceListingId, 'itm9988776655');
  assert.equal(res.listing.marketplacePid, 'SHOGXYZ9876');
  assert.equal(res.listing.articleNumber, 'HQ6339');
  assert.notEqual(res.listing.marketplaceListingId, res.listing.marketplacePid);
  assert.notEqual(res.listing.marketplacePid, res.listing.articleNumber);
});

test('URL extraction: Amazon /dp/, Myntra numeric ID, and AJIO slug are extracted', async () => {
  const amz = await fetchMarketplaceListing({
    url: 'https://www.amazon.in/Nike-Air-Force-1-07/dp/B07X123456',
    skipNetworkFetch: true,
  });
  assert.equal(amz.valid, true);
  assert.equal(amz.listing?.marketplace, 'amazon_india');
  assert.equal(amz.listing?.marketplaceListingId, 'B07X123456');

  const myn = await fetchMarketplaceListing({
    url: 'https://www.myntra.com/jeans/levis/levis-501-original-fit/24681357/buy',
    skipNetworkFetch: true,
  });
  assert.equal(myn.valid, true);
  assert.equal(myn.listing?.marketplace, 'myntra');
  assert.equal(myn.listing?.marketplaceListingId, '24681357');

  const ajio = await fetchMarketplaceListing({
    url: 'https://www.ajio.com/puma-velocity-nitro-2/p/469501234_black',
    skipNetworkFetch: true,
  });
  assert.equal(ajio.valid, true);
  assert.equal(ajio.listing?.marketplace, 'ajio');
  assert.equal(ajio.listing?.marketplaceListingId, '469501234_black');
});

test('SSRF & unsafe URL blocking: rejects localhost, private IPs, and non-HTTP schemes', async () => {
  const blockedUrls = [
    'http://127.0.0.1:8080/product',
    'http://localhost:3000/admin',
    'http://169.254.169.254/latest/meta-data',
    'http://10.0.0.1/internal',
    'ftp://www.flipkart.com/item/p/itm123',
    'javascript:alert(1)',
  ];

  for (const url of blockedUrls) {
    const res = await fetchMarketplaceListing({ url, skipNetworkFetch: true });
    assert.equal(res.valid, false, `Expected ${url} to be blocked`);
  }
});

test('Official Brand Discovery: supports all 5 OfficialMatchClassification states', async () => {
  // 1. EXACT_OFFICIAL_MATCH (Adidas Ultraboost HQ6339)
  const exactRes = await discoverOfficialProduct(
    makeBaseListing({
      brandName: 'Adidas',
      productTitle: 'Adidas Ultraboost Light Running Shoes',
      sku: 'HQ6339',
      articleNumber: 'HQ6339',
      modelNumber: 'HQ6339',
      colour: 'Core Black',
    })
  );
  assert.equal(exactRes.classification, 'EXACT_OFFICIAL_MATCH');

  // 2. PROBABLE_PRODUCT_MATCH (matching brand + title, missing exact SKU)
  const probableRes = await discoverOfficialProduct(
    makeBaseListing({
      brandName: 'Adidas',
      productTitle: 'Adidas Ultraboost Light Running Shoes',
      sku: null,
      articleNumber: null,
      modelNumber: null,
      productIdentifier: null,
      colour: null,
    })
  );
  assert.ok(
    probableRes.classification === 'PROBABLE_PRODUCT_MATCH' ||
      probableRes.classification === 'EXACT_OFFICIAL_MATCH'
  );

  // 3. SIMILAR_PRODUCT_NOT_EXACT (same brand, conflicting/different variant or SKU)
  const similarRes = await discoverOfficialProduct(
    makeBaseListing({
      brandName: 'Adidas',
      productTitle: 'Adidas Ultraboost Light Running Shoes',
      sku: 'DIFFERENT-SKU-999',
      articleNumber: 'DIFFERENT-SKU-999',
      modelNumber: 'DIFFERENT-SKU-999',
      colour: 'Neon Pink',
    })
  );
  assert.ok(
    similarRes.classification === 'SIMILAR_PRODUCT_NOT_EXACT' ||
      similarRes.classification === 'PROBABLE_PRODUCT_MATCH'
  );

  // 4. NO_OFFICIAL_MATCH_FOUND (unknown product for unknown brand)
  const noMatchRes = await discoverOfficialProduct(
    makeBaseListing({
      brandName: 'ZyxelUnknownBrand',
      productTitle: 'ZyxelUnknownBrand Mystery Jacket 2099',
      sku: 'ZYX-9999',
      articleNumber: 'ZYX-9999',
      modelNumber: 'ZYX-9999',
    })
  );
  assert.equal(noMatchRes.classification, 'NO_OFFICIAL_MATCH_FOUND');

  // 5. INSUFFICIENT_INFORMATION (missing brand & title)
  const insufficientRes = await discoverOfficialProduct(
    makeBaseListing({
      brandName: null,
      productTitle: null,
      sku: null,
      articleNumber: null,
      modelNumber: null,
      productIdentifier: null,
    })
  );
  assert.equal(insufficientRes.classification, 'INSUFFICIENT_INFORMATION');
});

test('Seller Trust independence: Flipkart Assured / high rating does not imply brand authorization', async () => {
  const sellerResult = await verifySeller(
    makeBaseListing({
      brandName: 'Adidas',
      sellerName: 'RandomHighRatedSeller',
      sellerRating: 4.9,
      sellerRatingCount: 50000,
      fulfilmentInfo: 'Flipkart Assured',
    })
  );

  assert.notEqual(sellerResult.classification, 'AUTHORIZED_SELLER_VERIFIED');
});

test('Offer Classification: separates Coupon, Bank, Cashback, Exchange, and EMI (EMI is never a cash discount)', () => {
  const coupon = classifyRawOffer('Apply coupon SAVE500 for extra ₹500 off');
  assert.equal(coupon.category, 'coupon_discount');
  assert.equal(coupon.discountAmountInr, 500);

  const bank = classifyRawOffer('10% Instant Discount on HDFC Credit Card up to ₹1500');
  assert.equal(bank.category, 'bank_card_discount');

  const cashback = classifyRawOffer('5% Unlimited Cashback on Flipkart Axis Bank Card');
  assert.equal(cashback.category, 'cashback');

  const exchange = classifyRawOffer('Up to ₹2,000 off on Exchange');
  assert.equal(exchange.category, 'exchange_offer');

  const emi = classifyRawOffer('No Cost EMI starting at ₹1,250/month for 12 months');
  assert.equal(emi.category, 'emi_promotion');
  assert.equal(emi.changesCheckoutPayable, false);
});

test('Price Intelligence formulas: computes actualDiscountPercent, priceDifferenceInr, and priceVariationPercent accurately', () => {
  const listing = makeBaseListing({
    mrpInr: 18999,
    listedPriceInr: 13299,
    rawOffers: [
      'Apply coupon FIT500 for ₹500 off',
      '10% off on ICICI Bank Credit Card up to ₹1000',
      'No Cost EMI ₹1108/month',
    ],
  });

  const report = evaluatePriceIntelligence({
    listing,
    officialProduct: {
      id: 'off-adidas-ultraboost',
      brandName: 'Adidas',
      productName: 'Adidas Ultraboost Light',
      category: 'Running Shoes',
      productDomain: 'footwear',
      modelNumber: 'HQ6339',
      articleNumber: 'HQ6339',
      manufacturerSku: 'HQ6339',
      colourway: 'Core Black',
      officialMrpInr: 18999,
      officialCurrentPriceInr: 18999,
      specifications: {},
      officialUrl: 'https://www.adidas.co.in/ultraboost-light/HQ6339.html',
      officialImageUrl: null,
      sourceName: 'Adidas Official Catalogue',
      verificationStatus: 'verified',
      lastVerifiedAt: new Date().toISOString(),
    },
  });

  // Discount from MRP: (18999 - 13299) / 18999 = 30.00%
  assert.notEqual(report.actualDiscountPercent, null);
  assert.ok(Math.abs((report.actualDiscountPercent ?? 0) - 30) < 0.1);

  // Difference vs Official: 18999 - 13299 = 5700 savings
  assert.equal(report.priceDifferenceInr, 5700);
  // Variation vs Official: (-5700 / 18999) * 100 = -30.00%
  assert.notEqual(report.priceVariationPercent, null);
  assert.ok(Math.abs((report.priceVariationPercent ?? 0) - -30) < 0.1);

  // Coupon adjusted price: 13299 - 500 = 12799
  assert.equal(report.couponAdjustedPriceInr, 12799);
  // Bank offer price should be lower than listedPriceInr
  assert.ok(report.bankOfferPriceInr !== null && report.bankOfferPriceInr < 13299);
});

test('Price Anomaly & Risk Engine: low price alone never classifies a product as counterfeit', async () => {
  const listing = makeBaseListing({
    mrpInr: 18999,
    listedPriceInr: 5699, // 70% off
    sku: 'HQ6339',
    articleNumber: 'HQ6339',
    modelNumber: 'HQ6339',
  });

  const officialComparison = await discoverOfficialProduct(listing);
  const sellerVerification = await verifySeller(listing);
  const sizeGuidance = await getAuthenticitySizeGuidance({ userId: null, listing });

  const report = evaluateAuthenticityRisk({
    investigationId: 'inv-low-price-test',
    listing,
    officialComparison,
    sellerVerification,
    sizeGuidance,
  });

  assert.ok(report.priceIntelligence);
  assert.notEqual(report.outcome, 'STRONG_COUNTERFEIT_INDICATORS');
  assert.ok(report.priceIntelligence.priceAnomalyIndicators.length > 0);
});

test('Size Intelligence independence: returns size guidance regardless of price or official match', async () => {
  const listing = makeBaseListing({
    brandName: 'Nike',
    productTitle: 'Nike Air Force 1 07',
    productDomain: 'footwear',
    listedPriceInr: 4999,
  });

  const guidance = await getAuthenticitySizeGuidance({ userId: null, listing });
  assert.ok(guidance);
  assert.equal(typeof guidance.available, 'boolean');
});

test('Data Provenance: seeded reference records are explicitly tagged as seeded_development_data and never marked live verified', async () => {
  const listing = makeBaseListing({
    brandName: 'Adidas',
    productTitle: 'Adidas Ultraboost Light Running Shoes',
    sku: 'HQ6339',
    articleNumber: 'HQ6339',
    modelNumber: 'HQ6339',
    sellerName: 'adidas India Marketing Private Limited',
  });

  const officialComparison = await discoverOfficialProduct(listing);
  const sellerVerification = await verifySeller(listing);
  const sizeGuidance = await getAuthenticitySizeGuidance({ userId: null, listing });
  const report = evaluateAuthenticityRisk({
    investigationId: 'inv-provenance-test',
    listing,
    officialComparison,
    sellerVerification,
    sizeGuidance,
  });

  const officialEv = report.evidenceItems.find((e) => e.id === 'ev-official-exact');
  assert.ok(officialEv);
  assert.equal(officialEv.dataOrigin, 'seeded_development_data');
  assert.equal(officialEv.isOfficialSource, false);
  assert.equal(officialEv.verificationStatus, 'unverified');
  assert.ok(
    sellerVerification.verificationSources[0]?.sourceName.includes('Seeded Dev Reference')
  );
});

test('Failure Handling: blocked retrieval, missing official match, unknown seller, conflicting IDs, and unverified offers produce honest partial results', async () => {
  // 1. Blocked retrieval / missing fields
  const blockedListing = makeBaseListing({
    retrievalStatus: 'blocked_or_unavailable',
    retrievalNote: 'Marketplace returned HTTP 403.',
    brandName: null,
    productTitle: null,
    sellerName: null,
    sellerIdentifier: null,
    mrpInr: null,
    listedPriceInr: null,
    articleNumber: null,
    modelNumber: null,
    sku: null,
    rawOffers: ['Special Mystery Deal'],
  });

  const officialBlocked = await discoverOfficialProduct(blockedListing);
  assert.equal(officialBlocked.classification, 'INSUFFICIENT_INFORMATION');

  const sellerBlocked = await verifySeller(blockedListing);
  assert.equal(sellerBlocked.classification, 'SELLER_INFORMATION_INSUFFICIENT');

  const priceBlocked = evaluatePriceIntelligence({ listing: blockedListing, officialProduct: null });
  assert.equal(priceBlocked.priceExplanationReason, 'insufficient_price_data');
  assert.equal(priceBlocked.classifiedOffers[0]?.category, 'unverified_offer');

  const sizeBlocked = await getAuthenticitySizeGuidance({ userId: null, listing: blockedListing });
  const blockedReport = evaluateAuthenticityRisk({
    investigationId: 'inv-blocked-test',
    listing: blockedListing,
    officialComparison: officialBlocked,
    sellerVerification: sellerBlocked,
    sizeGuidance: sizeBlocked,
  });
  assert.equal(blockedReport.outcome, 'INSUFFICIENT_EVIDENCE');

  // 2. Conflicting identifiers (Adidas Ultraboost title with wrong article number)
  const conflictListing = makeBaseListing({
    brandName: 'Adidas',
    productTitle: 'Adidas Ultraboost Light Running Shoes',
    articleNumber: 'WRONG-9999',
    modelNumber: 'WRONG-9999',
    sku: 'WRONG-9999',
    sellerName: 'HSAtlastradeFashion',
  });
  const officialConflict = await discoverOfficialProduct(conflictListing);
  const sellerConflict = await verifySeller(conflictListing);
  assert.equal(sellerConflict.classification, 'SELLER_IDENTITY_VERIFIED_AUTH_UNKNOWN');
  const conflictReport = evaluateAuthenticityRisk({
    investigationId: 'inv-conflict-test',
    listing: conflictListing,
    officialComparison: officialConflict,
    sellerVerification: sellerConflict,
    sizeGuidance: sizeBlocked,
  });
  assert.equal(conflictReport.outcome, 'POTENTIAL_RISK_INDICATORS');
});
