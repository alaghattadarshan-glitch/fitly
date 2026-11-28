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

function parsePublicHtmlMetadata(html: string): {
  title: string | null;
  brand: string | null;
  description: string | null;
  image: string | null;
  priceInr: number | null;
  seller: string | null;
  sku: string | null;
  isBlockedChallenge: boolean;
} {
  const lower = html.toLowerCase();
  const isBlockedChallenge =
    lower.includes("captcha") ||
    lower.includes("verify you are human") ||
    lower.includes("access denied") ||
    lower.includes("robot check");

  if (isBlockedChallenge) {
    return {
      title: null,
      brand: null,
      description: null,
      image: null,
      priceInr: null,
      seller: null,
      sku: null,
      isBlockedChallenge: true,
    };
  }

  const ogTitle = html.match(/<meta[^>]+property=["']og:title["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;
  const titleTag = html.match(/<title[^>]*>([^<]+)<\/title>/i)?.[1]?.trim() || null;
  const ogDesc = html.match(/<meta[^>]+property=["']og:description["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;
  const ogImg = html.match(/<meta[^>]+property=["']og:image["'][^>]+content=["']([^"']+)["']/i)?.[1] || null;

  let brand: string | null = null;
  let priceInr: number | null = null;
  let sku: string | null = null;
  let seller: string | null = null;

  const ldBlocks = html.match(/<script[^>]+type=["']application\/ld\+json["'][^>]*>([\s\S]*?)<\/script>/gi) || [];
  for (const block of ldBlocks) {
    const inner = block.replace(/<script[^>]*>|<\/script>/gi, "").trim();
    try {
      const parsed = JSON.parse(inner) as Record<string, unknown>;
      if (parsed["@type"] === "Product") {
        if (typeof parsed.brand === "string") brand = parsed.brand;
        else if (parsed.brand && typeof parsed.brand === "object") {
          brand = String((parsed.brand as Record<string, unknown>).name || "") || null;
        }
        if (typeof parsed.sku === "string") sku = parsed.sku;
        if (parsed.offers && typeof parsed.offers === "object") {
          const offers = parsed.offers as Record<string, unknown>;
          const p = parseFloat(String(offers.price || ""));
          if (!isNaN(p) && p > 0) priceInr = p;
          if (offers.seller && typeof offers.seller === "object") {
            seller = String((offers.seller as Record<string, unknown>).name || "") || null;
          }
        }
      }
    } catch {
      // Ignore malformed JSON-LD
    }
  }

  return {
    title: ogTitle || titleTag,
    brand,
    description: ogDesc,
    image: ogImg,
    priceInr,
    seller,
    sku,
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
  let retrievalNote = "Automated fetch skipped; using URL structure and user-supplied details.";
  let fetched = {
    title: null as string | null,
    brand: null as string | null,
    description: null as string | null,
    image: null as string | null,
    priceInr: null as number | null,
    seller: null as string | null,
    sku: null as string | null,
  };

  if (!params.skipNetworkFetch) {
    try {
      const res = await fetch(check.url.toString(), {
        method: "GET",
        headers: {
          "User-Agent": "FITLY-Authenticity-Inspector/1.0 (+https://fitly.fashion)",
          Accept: "text/html,application/xhtml+xml",
        },
        redirect: "manual",
        signal: AbortSignal.timeout(4500),
      });

      if (res.status >= 200 && res.status < 300) {
        const html = (await res.text()).slice(0, 250_000);
        const parsed = parsePublicHtmlMetadata(html);
        if (parsed.isBlockedChallenge) {
          retrievalStatus = "blocked_or_unavailable";
          retrievalNote =
            "Marketplace returned an anti-bot or CAPTCHA check. FITLY respects access restrictions and did not bypass it. Enter missing details manually or upload screenshots.";
        } else {
          fetched = parsed;
          retrievalStatus = parsed.title ? (parsed.seller ? "retrieved" : "partial") : "partial";
          retrievalNote =
            retrievalStatus === "retrieved"
              ? "Permitted public listing metadata retrieved."
              : "Partial public metadata retrieved; seller or identifier fields may require manual entry.";
        }
      } else {
        retrievalStatus = "blocked_or_unavailable";
        retrievalNote = `Marketplace returned HTTP ${res.status}. Enter missing listing details manually or upload product screenshots.`;
      }
    } catch {
      retrievalStatus = "blocked_or_unavailable";
      retrievalNote =
        "Marketplace page could not be reached within timeout or blocked automated access. Provide manual listing details or screenshots to continue.";
    }
  }

  const m = params.manual || {};
  const productTitle = m.productTitle?.trim() || fetched.title || hints.titleHint || null;
  const brandName = m.brandName?.trim() || fetched.brand || check.detectedBrandFromDomain || null;
  const articleNumber = m.articleNumber?.trim() || fetched.sku || hints.articleHint || null;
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
    productImages: fetched.image ? [fetched.image] : [],
    sellerName:
      m.sellerName?.trim() ||
      fetched.seller ||
      (check.marketplace === "official_brand" && brandName ? `${brandName} Official Store` : null),
    sellerIdentifier: null,
    sellerRating: null,
    sellerRatingCount: null,
    sellerTenure: null,
    fulfilmentInfo: null,
    productRating: null,
    productIdentifier: articleNumber,
    modelNumber,
    articleNumber,
    sku: fetched.sku || articleNumber,
    colour: m.colour?.trim() || null,
    availableSizes: [],
    specifications: {},
    mrpInr: null,
    listedPriceInr: m.listedPriceInr ?? fetched.priceInr,
    discountText: null,
    rawOffers: [],
    returnPolicy: m.returnPolicy?.trim() || null,
    warrantyInfo: m.warrantyInfo?.trim() || null,
    countryOfOrigin: m.countryOfOrigin?.trim() || null,
    manufacturerOrImporter: null,
    lastCheckedAt: now,
  };

  return { valid: true, listing };
}
