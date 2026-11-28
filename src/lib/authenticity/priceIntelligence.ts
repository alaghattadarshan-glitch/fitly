/**
 * FITLY Price Intelligence, Offer Classification & Price Anomaly Engine
 *
 * Strictly separates MRP, selling price, official price, coupon offers,
 * bank offers, cashback, exchange, and EMI promotions.
 *
 * Rules:
 *  - EMI promotions are NEVER treated as cash discounts.
 *  - Coupon and bank offers remain separate.
 *  - A low price or large discount NEVER triggers a counterfeit classification.
 *  - Price anomalies are kept independent from authenticity risk and seller auth.
 */

import { MarketplaceListingData, OfficialBrandProductRecord } from "./types";

export type OfferCategory =
  | "direct_price_reduction"
  | "coupon_discount"
  | "bank_card_discount"
  | "wallet_discount"
  | "cashback"
  | "exchange_offer"
  | "emi_promotion"
  | "member_only_discount"
  | "first_order_discount"
  | "bundle_offer"
  | "conditional_offer"
  | "unverified_offer";

export interface ClassifiedOffer {
  rawText: string;
  category: OfferCategory;
  discountAmountInr: number | null;
  eligibility: string;
  minTransactionInr: number | null;
  paymentMethod: string | null;
  validityPeriod: string | null;
  conditions: string;
  changesCheckoutPayable: boolean;
  availableToAllCustomers: boolean;
}

export type PriceExplanationReason =
  | "official_promotional_sale"
  | "seasonal_sale"
  | "old_collection_clearance"
  | "end_of_season_inventory"
  | "independent_reseller_pricing"
  | "marketplace_funded_promotion"
  | "coupon_discount"
  | "bank_discount"
  | "open_box_condition"
  | "refurbished_condition"
  | "different_product_variant"
  | "unexplained_price_discrepancy"
  | "insufficient_price_data";

export interface PriceIntelligenceReport {
  officialMrpInr: number | null;
  marketplaceMrpInr: number | null;
  marketplaceSellingPriceInr: number | null;
  officialCurrentPriceInr: number | null;
  officialPromotionalPriceInr: number | null;
  otherRetailerPriceInr: number | null;
  couponAdjustedPriceInr: number | null;
  bankOfferPriceInr: number | null;
  exchangeAdjustedPriceInr: number | null;
  cashbackAdjustedPriceInr: number | null;
  emiMonthlyAmountInr: number | null;
  effectivePayablePriceInr: number | null;
  historicalPriceInr: number | null;
  actualDiscountPercent: number | null;
  priceDifferenceInr: number | null;
  priceVariationPercent: number | null;
  classifiedOffers: ClassifiedOffer[];
  priceExplanationReason: PriceExplanationReason;
  priceExplanationText: string;
  priceAnomalyIndicators: string[];
}

export function classifyRawOffer(rawText: string): ClassifiedOffer {
  const lower = rawText.toLowerCase();
  const amtMatch = rawText.match(/(?:rs\.?|₹|inr)\s*([\d,]+)/i);
  const discountAmountInr = amtMatch ? parseFloat(amtMatch[1].replace(/,/g, "")) : null;

  if (/\bemi\b|no[- ]cost emi/i.test(lower)) {
    return {
      rawText,
      category: "emi_promotion",
      discountAmountInr: null, // EMI is NEVER a cash discount
      eligibility: "Eligible credit/debit card holders",
      minTransactionInr: null,
      paymentMethod: "EMI Card",
      validityPeriod: null,
      conditions: "Installment financing only; does not reduce total cash price.",
      changesCheckoutPayable: false,
      availableToAllCustomers: false,
    };
  }
  if (/\bcoupon\b|\bvoucher\b/i.test(lower)) {
    return {
      rawText,
      category: "coupon_discount",
      discountAmountInr,
      eligibility: "Requires manual coupon application at checkout",
      minTransactionInr: null,
      paymentMethod: null,
      validityPeriod: null,
      conditions: "Subject to coupon terms and minimum cart value.",
      changesCheckoutPayable: discountAmountInr !== null,
      availableToAllCustomers: true,
    };
  }
  if (/\bcashback\b/i.test(lower)) {
    return {
      rawText,
      category: "cashback",
      discountAmountInr,
      eligibility: "Post-purchase credit",
      minTransactionInr: null,
      paymentMethod: "Wallet / Card",
      validityPeriod: null,
      conditions: "Cashback credited post-order; does not reduce upfront checkout total.",
      changesCheckoutPayable: false,
      availableToAllCustomers: false,
    };
  }
  if (/\bbank\b|\bhdfc\b|\bicici\b|\bsbi\b|\baxis\b|\bcard\b/i.test(lower)) {
    return {
      rawText,
      category: "bank_card_discount",
      discountAmountInr,
      eligibility: "Specific bank card holders only",
      minTransactionInr: null,
      paymentMethod: "Bank Card",
      validityPeriod: null,
      conditions: "Requires qualifying bank card payment.",
      changesCheckoutPayable: false,
      availableToAllCustomers: false,
    };
  }
  if (/\bexchange\b/i.test(lower)) {
    return {
      rawText,
      category: "exchange_offer",
      discountAmountInr,
      eligibility: "Trade-in required",
      minTransactionInr: null,
      paymentMethod: null,
      validityPeriod: null,
      conditions: "Requires eligible trade-in item.",
      changesCheckoutPayable: false,
      availableToAllCustomers: false,
    };
  }

  return {
    rawText,
    category: "unverified_offer",
    discountAmountInr,
    eligibility: "Unverified promotional claim",
    minTransactionInr: null,
    paymentMethod: null,
    validityPeriod: null,
    conditions: "Offer terms could not be independently verified.",
    changesCheckoutPayable: false,
    availableToAllCustomers: false,
  };
}

export function evaluatePriceIntelligence(params: {
  listing: MarketplaceListingData;
  officialProduct: OfficialBrandProductRecord | null;
}): PriceIntelligenceReport {
  const { listing, officialProduct } = params;

  const officialMrpInr = officialProduct?.officialMrpInr ?? null;
  const officialCurrentPriceInr = officialProduct?.officialCurrentPriceInr ?? null;
  const officialPromotionalPriceInr = officialProduct?.officialPromotionalPriceInr ?? null;
  const marketplaceMrpInr = listing.mrpInr ?? null;
  const marketplaceSellingPriceInr = listing.listedPriceInr ?? null;

  const classifiedOffers = (listing.rawOffers || []).map(classifyRawOffer);

  // Separate coupon and bank offers (never merged, EMI never treated as cash discount)
  const couponOffer = classifiedOffers.find((o) => o.category === "coupon_discount" && o.discountAmountInr);
  const bankOffer = classifiedOffers.find((o) => o.category === "bank_card_discount" && o.discountAmountInr);
  const cashbackOffer = classifiedOffers.find((o) => o.category === "cashback" && o.discountAmountInr);
  const exchangeOffer = classifiedOffers.find((o) => o.category === "exchange_offer" && o.discountAmountInr);

  const couponAdjustedPriceInr =
    marketplaceSellingPriceInr !== null && couponOffer?.discountAmountInr
      ? Math.max(0, Number((marketplaceSellingPriceInr - couponOffer.discountAmountInr).toFixed(2)))
      : null;
  const bankOfferPriceInr =
    marketplaceSellingPriceInr !== null && bankOffer?.discountAmountInr
      ? Math.max(0, Number((marketplaceSellingPriceInr - bankOffer.discountAmountInr).toFixed(2)))
      : null;
  const cashbackAdjustedPriceInr =
    marketplaceSellingPriceInr !== null && cashbackOffer?.discountAmountInr
      ? Math.max(0, Number((marketplaceSellingPriceInr - cashbackOffer.discountAmountInr).toFixed(2)))
      : null;
  const exchangeAdjustedPriceInr =
    marketplaceSellingPriceInr !== null && exchangeOffer?.discountAmountInr
      ? Math.max(0, Number((marketplaceSellingPriceInr - exchangeOffer.discountAmountInr).toFixed(2)))
      : null;

  const mrpForDiscount = marketplaceMrpInr ?? officialMrpInr;
  const actualDiscountPercent =
    mrpForDiscount && marketplaceSellingPriceInr !== null && mrpForDiscount > 0
      ? Number((((mrpForDiscount - marketplaceSellingPriceInr) / mrpForDiscount) * 100).toFixed(1))
      : null;

  const referencePrice = officialCurrentPriceInr ?? officialMrpInr;
  const priceDifferenceInr =
    referencePrice !== null && marketplaceSellingPriceInr !== null
      ? Number((referencePrice - marketplaceSellingPriceInr).toFixed(2))
      : null;
  const priceVariationPercent =
    referencePrice !== null && marketplaceSellingPriceInr !== null && referencePrice > 0
      ? Number((((marketplaceSellingPriceInr - referencePrice) / referencePrice) * 100).toFixed(1))
      : null;

  // Independent Price Anomaly Detection (NEVER implies counterfeit on its own)
  const priceAnomalyIndicators: string[] = [];
  if (officialMrpInr !== null && marketplaceMrpInr !== null && Math.abs(officialMrpInr - marketplaceMrpInr) > 10) {
    priceAnomalyIndicators.push(
      `Marketplace MRP (₹${marketplaceMrpInr}) differs from official brand MRP (₹${officialMrpInr}).`
    );
  }
  if (priceVariationPercent !== null && priceVariationPercent < -55) {
    priceAnomalyIndicators.push(
      `Marketplace selling price is ${Math.abs(priceVariationPercent)}% below official reference price (₹${referencePrice}). Verify condition, variant, and seller warranty independently—low price alone does not prove counterfeit.`
    );
  }

  let priceExplanationReason: PriceExplanationReason = "insufficient_price_data";
  let priceExplanationText =
    "Complete pricing or official reference MRP was not available from the listing.";

  if (marketplaceSellingPriceInr !== null) {
    if (priceVariationPercent !== null && priceVariationPercent < -55) {
      priceExplanationReason = "unexplained_price_discrepancy";
      priceExplanationText =
        "The selling price is substantially lower than the official reference price. Check whether this is old-season clearance, an independent reseller markdown, or a different variant.";
    } else if (actualDiscountPercent !== null && actualDiscountPercent >= 25) {
      priceExplanationReason = "seasonal_sale";
      priceExplanationText = `Listed at a ${actualDiscountPercent}% discount from MRP, typical of seasonal or marketplace promotional pricing.`;
    } else if (listing.marketplace === "official_brand") {
      priceExplanationReason = "official_promotional_sale";
      priceExplanationText = "Priced directly by the official brand storefront.";
    } else {
      priceExplanationReason = "independent_reseller_pricing";
      priceExplanationText =
        priceVariationPercent !== null
          ? `Marketplace price is within ${Math.abs(priceVariationPercent)}% of the official reference price.`
          : "Marketplace selling price captured; official brand reference price unavailable for comparison.";
    }
  }

  return {
    officialMrpInr,
    marketplaceMrpInr,
    marketplaceSellingPriceInr,
    officialCurrentPriceInr,
    officialPromotionalPriceInr,
    otherRetailerPriceInr: null,
    couponAdjustedPriceInr,
    bankOfferPriceInr,
    exchangeAdjustedPriceInr,
    cashbackAdjustedPriceInr,
    emiMonthlyAmountInr: null,
    effectivePayablePriceInr: couponAdjustedPriceInr ?? marketplaceSellingPriceInr,
    historicalPriceInr: null,
    actualDiscountPercent,
    priceDifferenceInr,
    priceVariationPercent,
    classifiedOffers,
    priceExplanationReason,
    priceExplanationText,
    priceAnomalyIndicators,
  };
}

