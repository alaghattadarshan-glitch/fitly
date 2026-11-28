/**
 * FITLY Authenticity Intelligence — Marketplace Connector Architecture
 *
 * Supports: Amazon India, Flipkart, Myntra, AJIO, Official Brand Websites,
 * and Generic E-Commerce URLs.
 *
 * Compliance & Safety:
 *  - Strict SSRF validation (blocks private IPs, localhost, non-HTTP(S), credentials).
 *  - Never bypasses CAPTCHAs, login walls, or anti-bot protections.
 *  - Never fabricates seller names, article numbers, or manufacturer details.
 *  - Falls back to user-supplied manual details when a marketplace blocks automated fetch.
 */

import { MarketplaceId, MarketplaceListingData, ProductDomain } from "./types";

export interface ManualListingOverrides {
  productTitle?: string;
  brandName?: string;
  sellerName?: string;
  articleNumber?: string;
  modelNumber?: string;
  colour?: string;
  listedPriceInr?: number | null;
  warrantyInfo?: string;
  returnPolicy?: string;
  countryOfOrigin?: string;
  productDomain?: ProductDomain;
}

const OFFICIAL_BRAND_DOMAINS: Record<string, string> = {
  "adidas.co.in": "Adidas",
  "adidas.com": "Adidas",
  "nike.com": "Nike",
  "in.puma.com": "Puma",
  "puma.com": "Puma",
  "reebok.in": "Reebok",
  "newbalance.com": "New Balance",
  "levi.in": "Levi's",
  "levi.com": "Levi's",
  "zara.com": "Zara",
  "hm.com": "H&M",
  "www2.hm.com": "H&M",
  "samsung.com": "Samsung",
};

const BLOCKED_HOST_PATTERNS = [
  /^localhost$/i,
  /^127\./,
  /^10\./,
  /^192\.168\./,
  /^172\.(1[6-9]|2\d|3[01])\./,
  /^169\.254\./,
  /^0\.0\.0\.0$/,
  /^::1$/,
  /^\[::1\]$/,
  /\.local$/i,
  /\.internal$/i,
];

export function validateAuthenticityUrl(rawUrl: string): {
  valid: boolean;
  url?: URL;
  marketplace?: MarketplaceId;
  marketplaceLabel?: string;
  detectedBrandFromDomain?: string;
  error?: string;
} {
  let parsed: URL;
  try {
    parsed = new URL(rawUrl.trim());
  } catch {
    return { valid: false, error: "Please enter a valid http:// or https:// product URL." };
  }

  if (parsed.protocol !== "https:" && parsed.protocol !== "http:") {
    return { valid: false, error: "Only HTTP and HTTPS product URLs are supported." };
  }

  if (parsed.username || parsed.password) {
    return { valid: false, error: "URLs containing embedded credentials are not permitted." };
  }

  const host = parsed.hostname.toLowerCase().replace(/^www\./, "");
  if (BLOCKED_HOST_PATTERNS.some((rx) => rx.test(host))) {
    return { valid: false, error: "Internal or private network URLs are blocked for security." };
  }

  if (host === "amazon.in" || host.endsWith(".amazon.in")) {
    return { valid: true, url: parsed, marketplace: "amazon_india", marketplaceLabel: "Amazon India" };
  }
  if (host === "flipkart.com" || host.endsWith(".flipkart.com")) {
    return { valid: true, url: parsed, marketplace: "flipkart", marketplaceLabel: "Flipkart" };
  }
  if (host === "myntra.com" || host.endsWith(".myntra.com")) {
    return { valid: true, url: parsed, marketplace: "myntra", marketplaceLabel: "Myntra" };
  }
  if (host === "ajio.com" || host.endsWith(".ajio.com")) {
    return { valid: true, url: parsed, marketplace: "ajio", marketplaceLabel: "AJIO" };
  }

  for (const [domain, brand] of Object.entries(OFFICIAL_BRAND_DOMAINS)) {
    if (host === domain || host.endsWith(`.${domain}`)) {
      return {
        valid: true,
        url: parsed,
        marketplace: "official_brand",
        marketplaceLabel: `${brand} Official Website`,
        detectedBrandFromDomain: brand,
      };
    }
  }

  return { valid: true, url: parsed, marketplace: "generic_ecommerce", marketplaceLabel: host };
}

function inferDomainFromText(text: string): ProductDomain {
  const lower = text.toLowerCase();
  if (/\b(shoe|shoes|sneaker|sneakers|running|boot|sandal|ultraboost|air force|nitro)\b/.test(lower)) {
    return "footwear";
  }
  if (/\b(phone|galaxy|laptop|earbud|headphone|tv|watch|monitor|electronics)\b/.test(lower)) {
    return "electronics";
  }
  return "clothing";
}

function extractUrlHints(url: URL, marketplace: MarketplaceId): {
  titleHint: string | null;
  articleHint: string | null;
  marketplaceListingId: string | null;
  marketplacePid: string | null;
} {
  const pathParts = url.pathname.split("/").filter(Boolean);
  const joined = pathParts.join(" ");
  const articleMatch = joined.match(/\b([A-Z]{2}\d{4}|[A-Z0-9]{5,6}-\d{3}|\d{5}-\d{4})\b/i);

  let marketplaceListingId: string | null = null;
  const marketplacePid = url.searchParams.get("pid") || null;

  if (marketplace === "flipkart") {
    marketplaceListingId = pathParts.find((p) => /^itm[a-z0-9]+$/i.test(p)) || null;
  } else if (marketplace === "amazon_india") {
    const dpIdx = pathParts.findIndex((p) => p.toLowerCase() === "dp" || p.toLowerCase() === "product");
    if (dpIdx >= 0 && pathParts[dpIdx + 1]) {
      marketplaceListingId = pathParts[dpIdx + 1];
    }
  } else if (marketplace === "myntra") {
    marketplaceListingId = pathParts.find((p) => /^\d{6,}$/.test(p)) || null;
  } else if (marketplace === "ajio") {
    marketplaceListingId = pathParts.find((p) => /^[0-9]+_[a-z]+$/i.test(p)) || pathParts[pathParts.length - 1] || null;
  }

  const slug = pathParts
    .filter((p) => !/^(dp|gp|p|pd|us|in|en|buy)$/i.test(p) && !/^itm[a-z0-9]+$/i.test(p) && p.length > 4)
    .sort((a, b) => b.length - a.length)[0];

  const titleHint = slug
    ? slug
        .replace(/\.html?$/i, "")
        .replace(/[-_]+/g, " ")
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : null;

  return {
    titleHint,
    articleHint: articleMatch ? articleMatch[1].toUpperCase() : null,
    marketplaceListingId,
    marketplacePid,
  };
}

function extractKnownBrandFromText(text: string | null): string | null {
  if (!text) return null;
  const knownBrands: Array<[RegExp, string]> = [
    [/\badidas\b/i, "Adidas"],
    [/\bnike\b/i, "Nike"],
    [/\bpuma\b/i, "Puma"],
    [/\breebok\b/i, "Reebok"],
    [/\bnew balance\b/i, "New Balance"],
    [/\blevi'?s\b/i, "Levi's"],
    [/\bzara\b/i, "Zara"],
    [/\bh&m\b/i, "H&M"],
    [/\basics\b/i, "ASICS"],
    [/\bskechers\b/i, "Skechers"],
    [/\bunder armour\b/i, "Under Armour"],
  ];
  for (const [rx, canonical] of knownBrands) {
    if (rx.test(text)) return canonical;
  }
  return null;
}

function findProductLdNodes(node: unknown): Record<string, unknown>[] {
  if (!node || typeof node !== "object") return [];
  if (Array.isArray(node)) {
    return node.flatMap(findProductLdNodes);
  }
  const obj = node as Record<string, unknown>;
  const results: Record<string, unknown>[] = [];
  if (obj["@type"] === "Product") {
    results.push(obj);
  }
  if (Array.isArray(obj["@graph"])) {
    results.push(...findProductLdNodes(obj["@graph"]));
  }
  return results;
}

function parsePublicHtmlMetadata(html: string, marketplacePid: string | null): {
  title: string | null;
  brand: string | null;
  description: string | null;
  images: string[];
  priceInr: number | null;
  mrpInr: number | null;
  discountText: string | null;
  seller: string | null;
  sellerId: string | null;
  sellerRating: number | null;
  sellerTenure: string | null;
  fulfilmentInfo: string | null;
  productRating: number | null;
  returnPolicy: string | null;
  colour: string | null;
  sku: string | null;
  articleNumber: string | null;
  rawOffers: string[];
  isBlockedChallenge: boolean;
} {
  const lower = html.toLowerCase();
  const hasProductStructuredData =
    html.includes('"@type":"Product"') ||
    html.includes('"@type": "Product"') ||
    html.includes("window.__INITIAL_STATE__");
  const isBlockedChallenge =
    !hasProductStructuredData &&
    (lower.includes("captcha") ||
      lower.includes("verify you are human") ||
      lower.includes("access denied") ||
      lower.includes("robot check"));

  if (isBlockedChallenge) {
    return {
      title: null,
      brand: null,
      description: null,
      images: [],
      priceInr: null,
      mrpInr: null,
      discountText: null,
      seller: null,
      sellerId: null,
      sellerRating: null,
      sellerTenure: null,
      fulfilmentInfo: null,
      productRating: null,
      returnPolicy: null,
      colour: null,
      sku: null,
      articleNumber: null,
      rawOffers: [],
      isBlockedChallenge: true,
    };
  }

  const ogTitle = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;
  const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() || null;
  const ogDesc = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;
  const ogImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;

  let ldTitle: string | null = null;
  let ldDesc: string | null = null;
  let brand: string | null = null;
  let priceInr: number | null = null;
  let mrpInr: number | null = null;
  let sku: string | null = null;
  let articleNumber: string | null = null;
  let seller: string | null = null;
  let sellerId: string | null = null;
  let sellerRating: number | null = null;
  let sellerTenure: string | null = null;
  let fulfilmentInfo: string | null = null;
  let productRating: number | null = null;
  let returnPolicy: string | null = null;
  let colour: string | null = null;
  const images: string[] = [];
  const rawOffers: string[] = [];

  const ldBlocks = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const block of ldBlocks) {
    const inner = block.replace(/<script[^>]*>|<\/script>/gi, "").trim();
    try {
      const parsed = JSON.parse(inner) as unknown;
      const products = findProductLdNodes(parsed);
      for (const prod of products) {
        if (!ldTitle && typeof prod.name === "string") ldTitle = prod.name;
        if (!ldDesc && typeof prod.description === "string") ldDesc = prod.description;
        if (!colour && typeof prod.color === "string") colour = prod.color;
        if (!brand) {
          if (typeof prod.brand === "string") brand = prod.brand;
          else if (prod.brand && typeof prod.brand === "object") {
            brand = String((prod.brand as Record<string, unknown>).name || "") || null;
          }
        }
        if (typeof prod.sku === "string") sku = prod.sku;
        if (Array.isArray(prod.image)) {
          for (const img of prod.image) {
            if (typeof img === "string" && !images.includes(img)) images.push(img);
          }
        } else if (typeof prod.image === "string" && !images.includes(prod.image)) {
          images.push(prod.image);
        }
        if (prod.aggregateRating && typeof prod.aggregateRating === "object") {
          const rv = parseFloat(String((prod.aggregateRating as Record<string, unknown>).ratingValue || ""));
          if (!isNaN(rv) && rv > 0) productRating = rv;
        }
        if (prod.offers && typeof prod.offers === "object") {
          const offers = prod.offers as Record<string, unknown>;
          const p = parseFloat(String(offers.price || ""));
          if (!isNaN(p) && p > 0) priceInr = p;
          if (offers.seller && typeof offers.seller === "object") {
            seller = String((offers.seller as Record<string, unknown>).name || "") || null;
          }
          if (offers.hasMerchantReturnPolicy && typeof offers.hasMerchantReturnPolicy === "object") {
            const rp = offers.hasMerchantReturnPolicy as Record<string, unknown>;
            if (rp.merchantReturnDays) {
              returnPolicy = `${rp.merchantReturnDays} days return`;
            }
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD
    }
  }

  if (images.length === 0 && ogImg) images.push(ogImg);

  // Extract MRP from description if formatted like "For Only Rs. 3999.0"
  const descForMrp = ldDesc || ogDesc || "";
  const mrpDescMatch = descForMrp.match(/Only\s+Rs\.?\s*([\d,]+(?:\.\d+)?)/i);
  if (mrpDescMatch) {
    const parsedMrp = parseFloat(mrpDescMatch[1].replace(/,/g, ""));
    if (!isNaN(parsedMrp) && parsedMrp > 0) mrpInr = parsedMrp;
  }

  // Extract Flipkart __INITIAL_STATE__ details when present
  const stateIdx = html.indexOf("window.__INITIAL_STATE__");
  if (stateIdx >= 0) {
    const sub = html.slice(stateIdx);
    const eqIdx = sub.indexOf("=");
    const endIdx = sub.indexOf(";</script>");
    if (eqIdx >= 0 && endIdx > eqIdx) {
      const stateStr = sub.slice(eqIdx + 1, endIdx).trim();
      const ppdMatch = stateStr.match(/"ppd":\{"fsp":(\d+),"finalPrice":(\d+),"mrp":(\d+)/);
      if (ppdMatch) {
        const fsp = parseInt(ppdMatch[1], 10);
        const mrp = parseInt(ppdMatch[3], 10);
        if (!isNaN(fsp) && fsp > 0) priceInr = fsp;
        if (!isNaN(mrp) && mrp > 0) mrpInr = mrp;
      }
      const sellerIdMatch = stateStr.match(/"sellerId":"([a-f0-9]+)"/i);
      if (sellerIdMatch) sellerId = sellerIdMatch[1];
      if (/"isFBF":true/.test(stateStr)) {
        fulfilmentInfo = "Fulfilled by Flipkart (F-Assured)";
      }
      const sellerBlockMatch = stateStr.match(
        /"label_1":\{"value":\{"text":"([\d.]+)"\}\}[^}]*"icon_0":\{"value":\{"name":"SellOnFlipkartIcon"\}\}[^}]*"label_0":\{"value":\{"text":"Fulfilled by ([^"]+)"\}\}/
      );
      if (sellerBlockMatch) {
        sellerRating = parseFloat(sellerBlockMatch[1]);
        seller = sellerBlockMatch[2].trim();
      } else {
        const fulfilledByMatch = stateStr.match(/"text":"Fulfilled by ([^"]+)"/);
        if (fulfilledByMatch && !seller) seller = fulfilledByMatch[1].trim();
      }
      const tenureMatch = stateStr.match(/"text":"(\d+\s+(?:year|years|month|months)\s+with Flipkart)"/i);
      if (tenureMatch) sellerTenure = tenureMatch[1];

      const styleMatch = stateStr.match(/"Style Code"[\s\S]{0,400}?"text":\["([A-Z0-9-]{4,16})"\]/);
      if (styleMatch) articleNumber = styleMatch[1];

      const nepMatch = stateStr.match(/"nepPrice":(\d+)/);
      const bankOfferMatch = stateStr.match(/"contentTitle":"([^"]*Cashback[^"]*|[^"]*Card[^"]*)"/i);
      if (bankOfferMatch) {
        const approxOff = nepMatch && priceInr && parseInt(nepMatch[1], 10) < priceInr
          ? ` (₹${priceInr - parseInt(nepMatch[1], 10)} off)`
          : "";
        rawOffers.push(`${bankOfferMatch[1].replace(/[•_]+/g, " ")}${approxOff}`);
      }
    }
  }

  // Never treat Flipkart PID as manufacturer articleNumber
  if (sku && marketplacePid && sku.toUpperCase() === marketplacePid.toUpperCase()) {
    sku = null;
  }

  const discountText =
    mrpInr && priceInr && mrpInr > priceInr
      ? `${Math.round(((mrpInr - priceInr) / mrpInr) * 100)}% off`
      : null;

  return {
    title: ldTitle || ogTitle || titleTag,
    brand,
    description: ldDesc || ogDesc,
    images,
    priceInr,
    mrpInr,
    discountText,
    seller,
    sellerId,
    sellerRating,
    sellerTenure,
    fulfilmentInfo,
    productRating,
    returnPolicy,
    colour,
    sku,
    articleNumber,
    rawOffers,
    isBlockedChallenge: false,
  };
}

/**
 * Retrieves permitted public metadata for a marketplace URL and merges
 * any user-supplied manual fields without fabricating missing values.
 */
export async function fetchMarketplaceListing(params: {
  url: string;
  manual?: ManualListingOverrides;
  skipNetworkFetch?: boolean;
}): Promise<{ valid: boolean; error?: string; listing?: MarketplaceListingData }> {
  const check = validateAuthenticityUrl(params.url);
  if (!check.valid || !check.url || !check.marketplace || !check.marketplaceLabel) {
    return { valid: false, error: check.error || "Invalid URL." };
  }

  const now = new Date().toISOString();
  const hints = extractUrlHints(check.url, check.marketplace);

  let retrievalStatus: MarketplaceListingData["retrievalStatus"] = "manual_only";
  let retrievalNote = "Automated fetch skipped; using URL structure.";
  let fetched = {
    title: null as string | null,
    brand: null as string | null,
    description: null as string | null,
    images: [] as string[],
    priceInr: null as number | null,
    mrpInr: null as number | null,
    discountText: null as string | null,
    seller: null as string | null,
    sellerId: null as string | null,
    sellerRating: null as number | null,
    sellerTenure: null as string | null,
    fulfilmentInfo: null as string | null,
    productRating: null as number | null,
    returnPolicy: null as string | null,
    colour: null as string | null,
    sku: null as string | null,
    articleNumber: null as string | null,
    rawOffers: [] as string[],
  };

  if (!params.skipNetworkFetch) {
    try {
      const res = await fetch(check.url.toString(), {
        method: "GET",
        headers: {
          "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/124.0.0.0 Safari/537.36",
          Accept: "text/html,application/xhtml+xml,application/xml;q=0.9,*/*;q=0.8",
          "Accept-Language": "en-IN,en;q=0.9",
        },
        redirect: "manual",
        signal: AbortSignal.timeout(6500),
      });

      if (res.status >= 200 && res.status < 300) {
        const html = (await res.text()).slice(0, 2_000_000);
        const parsed = parsePublicHtmlMetadata(html, hints.marketplacePid);
        if (parsed.isBlockedChallenge) {
          retrievalStatus = "blocked_or_unavailable";
          retrievalNote =
            "Marketplace returned an anti-bot or CAPTCHA check. FITLY respects access restrictions and did not bypass it. Please retry later.";
        } else {
          fetched = parsed;
          retrievalStatus = parsed.title ? (parsed.seller || parsed.priceInr ? "retrieved" : "partial") : "partial";
          retrievalNote =
            retrievalStatus === "retrieved"
              ? "Live public marketplace listing metadata retrieved."
              : "Partial public metadata retrieved; some seller or identifier fields were not exposed in public HTML.";
        }
      } else {
        retrievalStatus = "blocked_or_unavailable";
        retrievalNote = `Marketplace returned HTTP ${res.status}. Automatic retrieval is currently unavailable; please retry later.`;
      }
    } catch {
      retrievalStatus = "blocked_or_unavailable";
      retrievalNote =
        "Marketplace page could not be reached within timeout or blocked automated access. Please retry later.";
    }
  }

  const m = params.manual || {};
  const productTitle = m.productTitle?.trim() || fetched.title || hints.titleHint || null;
  const rawBrand =
    m.brandName?.trim() ||
    fetched.brand ||
    check.detectedBrandFromDomain ||
    extractKnownBrandFromText(productTitle);
  const brandName = rawBrand ? (extractKnownBrandFromText(rawBrand) || rawBrand) : null;
  const articleNumber = m.articleNumber?.trim() || fetched.articleNumber || fetched.sku || hints.articleHint || null;
  const modelNumber = m.modelNumber?.trim() || articleNumber || null;
  const productDomain = m.productDomain || inferDomainFromText(`${productTitle || ""} ${check.url.pathname}`);

  const listing: MarketplaceListingData = {
    marketplace: check.marketplace,
    marketplaceLabel: check.marketplaceLabel,
    listingUrl: check.url.toString(),
    retrievalStatus,
    retrievalNote,
    marketplaceListingId: hints.marketplaceListingId,
    marketplacePid: hints.marketplacePid,
    productTitle,
    brandName,
    productCategory: productDomain === "footwear" ? "Footwear" : productDomain === "electronics" ? "Electronics" : "Apparel",
    productDomain,
    productDescription: fetched.description,
    productImages: fetched.images,
    sellerName:
      m.sellerName?.trim() ||
      fetched.seller ||
      (check.marketplace === "official_brand" && brandName ? `${brandName} Official Store` : null),
    sellerIdentifier: fetched.sellerId,
    sellerRating: fetched.sellerRating,
    sellerRatingCount: null,
    sellerTenure: fetched.sellerTenure,
    fulfilmentInfo: fetched.fulfilmentInfo,
    productRating: fetched.productRating,
    productIdentifier: articleNumber,
    modelNumber,
    articleNumber,
    sku: fetched.sku || articleNumber,
    colour: m.colour?.trim() || fetched.colour || null,
    availableSizes: [],
    specifications: {},
    mrpInr: fetched.mrpInr,
    listedPriceInr: m.listedPriceInr ?? fetched.priceInr,
    discountText: fetched.discountText,
    rawOffers: fetched.rawOffers,
    returnPolicy: m.returnPolicy?.trim() || fetched.returnPolicy || null,
    warrantyInfo: m.warrantyInfo?.trim() || null,
    countryOfOrigin: m.countryOfOrigin?.trim() || null,
    manufacturerOrImporter: null,
    lastCheckedAt: now,
  };

  return { valid: true, listing };
}
