/**
 * FITLY Product Link Intelligence — HTML Metadata Extractors
 *
 * Safe parsing for Schema.org JSON-LD, Open Graph meta tags,
 * and HTML product specifications.
 */

import { ExtractedProductMetadata, StretchLevel } from "@/types";

/**
 * Clean & unescape HTML strings
 */
export function sanitizeText(text: string | null | undefined): string | null {
  if (!text) return null;
  return text
    .replace(/&amp;/g, "&")
    .replace(/&lt;/g, "<")
    .replace(/&gt;/g, ">")
    .replace(/&quot;/g, '"')
    .replace(/&#39;/g, "'")
    .replace(/&nbsp;/g, " ")
    .replace(/\s+/g, " ")
    .trim() || null;
}

/**
 * Extract Open Graph meta tags from raw HTML
 */
export function extractOpenGraphMetadata(html: string): Partial<ExtractedProductMetadata> {
  const ogTags: Record<string, string> = {};

  // Match <meta property="og:..." content="..."> or name="og:..."
  const metaRegex = /<meta\s+[^>]*?(?:property|name)=["'](og:[^"']+|product:[^"']+)["'][^>]*?content=["']([^"']*?)["'][^>]*?>/gi;
  let match: RegExpExecArray | null;

  while ((match = metaRegex.exec(html)) !== null) {
    const key = match[1].toLowerCase();
    const content = match[2];
    if (content) ogTags[key] = content;
  }

  // Also check reverse attribute order: content="..." property="og:..."
  const reverseMetaRegex = /<meta\s+[^>]*?content=["']([^"']*?)["'][^>]*?(?:property|name)=["'](og:[^"']+|product:[^"']+)["'][^>]*?>/gi;
  while ((match = reverseMetaRegex.exec(html)) !== null) {
    const content = match[1];
    const key = match[2].toLowerCase();
    if (content && !ogTags[key]) ogTags[key] = content;
  }

  const brand = ogTags["product:brand"] || ogTags["og:brand"] || null;
  const title = ogTags["og:title"] || null;
  const description = ogTags["og:description"] || null;
  const image = ogTags["og:image"] || ogTags["og:image:secure_url"] || null;

  let price: { amount: number; currency: string } | null = null;
  const priceAmount = ogTags["product:price:amount"];
  const priceCurrency = ogTags["product:price:currency"] || "USD";
  if (priceAmount) {
    const parsedAmount = parseFloat(priceAmount);
    if (!isNaN(parsedAmount) && parsedAmount > 0) {
      price = { amount: parsedAmount, currency: priceCurrency.toUpperCase() };
    }
  }

  return {
    brandName: sanitizeText(brand),
    productName: sanitizeText(title),
    description: sanitizeText(description),
    imageUrl: image ? image.trim() : null,
    price,
  };
}

/**
 * Extract Schema.org JSON-LD Product structured data
 */
export function extractSchemaOrgProduct(html: string): Partial<ExtractedProductMetadata> | null {
  const scriptRegex = /<script\s+[^>]*?type=["']application\/ld\+json["'][^>]*?>([\s\S]*?)<\/script>/gi;
  let match: RegExpExecArray | null;

  while ((match = scriptRegex.exec(html)) !== null) {
    const rawJson = match[1].trim();
    if (!rawJson) continue;

    try {
      const parsed = JSON.parse(rawJson);
      const productObj = findProductInJsonLd(parsed);
      if (productObj) {
        return parseSchemaOrgProductObject(productObj);
      }
    } catch {
      // Malformed JSON-LD in retailer page, continue to next block
    }
  }

  return null;
}

/**
 * Traverse JSON-LD structure (single object, array, or @graph) to locate Product
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function findProductInJsonLd(obj: any): any | null {
  if (!obj || typeof obj !== "object") return null;

  if (Array.isArray(obj)) {
    for (const item of obj) {
      const found = findProductInJsonLd(item);
      if (found) return found;
    }
    return null;
  }

  const type = obj["@type"];
  if (
    type === "Product" ||
    type === "ProductGroup" ||
    (Array.isArray(type) && (type.includes("Product") || type.includes("ProductGroup")))
  ) {
    return obj;
  }

  if (obj["@graph"] && Array.isArray(obj["@graph"])) {
    return findProductInJsonLd(obj["@graph"]);
  }

  return null;
}

/**
 * Parse fields out of a Schema.org Product object
 */
// eslint-disable-next-line @typescript-eslint/no-explicit-any
function parseSchemaOrgProductObject(prod: any): Partial<ExtractedProductMetadata> {
  const name = typeof prod.name === "string" ? prod.name : null;
  const description = typeof prod.description === "string" ? prod.description : null;
  const sku = typeof prod.sku === "string" || typeof prod.sku === "number" ? String(prod.sku) : null;
  const productId =
    typeof prod.productID === "string" || typeof prod.productID === "number"
      ? String(prod.productID)
      : typeof prod.mpn === "string"
        ? prod.mpn
        : null;
  const category = typeof prod.category === "string" ? prod.category : null;
  const colour = typeof prod.color === "string" ? prod.color : null;
  const material = typeof prod.material === "string" ? prod.material : null;

  // Extract brand
  let brandName: string | null = null;
  if (prod.brand) {
    if (typeof prod.brand === "string") {
      brandName = prod.brand;
    } else if (typeof prod.brand === "object" && prod.brand.name) {
      brandName = String(prod.brand.name);
    }
  }

  // Extract image(s)
  let imageUrl: string | null = null;
  const images: string[] = [];
  if (prod.image) {
    if (typeof prod.image === "string") {
      imageUrl = prod.image;
      images.push(prod.image);
    } else if (Array.isArray(prod.image) && prod.image.length > 0) {
      for (const item of prod.image) {
        const u = typeof item === "string" ? item : item?.url;
        if (typeof u === "string" && u.trim()) images.push(u.trim());
      }
      imageUrl = images[0] ?? null;
    } else if (typeof prod.image === "object" && prod.image.url) {
      imageUrl = String(prod.image.url);
      images.push(imageUrl);
    }
  }

  // Extract sizes and price from offers
  const availableSizes: string[] = [];
  let price: { amount: number; currency: string } | null = null;

  interface SchemaOffer {
    size?: string;
    price?: string | number;
    priceCurrency?: string;
  }

  const processOffer = (offer: unknown) => {
    if (!offer || typeof offer !== "object") return;
    const o = offer as SchemaOffer;
    if (o.size && typeof o.size === "string") {
      availableSizes.push(o.size.trim());
    }
    if (!price && o.price !== undefined) {
      const amt = typeof o.price === "number" ? o.price : parseFloat(String(o.price));
      if (!isNaN(amt) && amt > 0) {
        price = {
          amount: amt,
          currency: (o.priceCurrency ?? "USD").toUpperCase(),
        };
      }
    }
  };

  if (prod.offers) {
    if (Array.isArray(prod.offers)) {
      prod.offers.forEach(processOffer);
    } else {
      processOffer(prod.offers);
    }
  }

  return {
    brandName: sanitizeText(brandName),
    productName: sanitizeText(name),
    description: sanitizeText(description),
    imageUrl: imageUrl ? imageUrl.trim() : null,
    images,
    sku: sku ? sku.trim() : null,
    productId: productId ? productId.trim() : null,
    colour: sanitizeText(colour),
    material: sanitizeText(material),
    category: sanitizeText(category),
    availableSizes: Array.from(new Set(availableSizes)),
    price,
  };
}

/**
 * Extract embedded JSON/state metadata (e.g., Zara dataLayer, __NEXT_DATA__, size-guide links)
 */
export function extractEmbeddedProductState(html: string): Partial<ExtractedProductMetadata> {
  if (!html || typeof html !== "string") return {};

  const sizeGuideMatch = html.match(/href=["']([^"']*(?:size[-_]?guide|size[-_]?chart|guia[-_]?tallas)[^"']*)["']/i);
  const sizeGuideUrl = sizeGuideMatch?.[1] || null;

  let productId: string | null = null;
  let referenceCode: string | null = null;
  let colour: string | null = null;
  let material: string | null = null;
  let productName: string | null = null;
  const availableSizes: string[] = [];

  // Look for Zara / generic embedded product JSON fields safely
  const refMatch = html.match(/"(?:reference|displayReference)"\s*:\s*"([0-9]{4}\/[0-9]{3}(?:\/[0-9]{3})?|[A-Z0-9\/-]{5,20})"/i);
  if (refMatch) referenceCode = refMatch[1];

  const idMatch = html.match(/"productId"\s*:\s*"?([0-9]{5,12})"?/i);
  if (idMatch) productId = idMatch[1];

  const colorMatch = html.match(/"(?:colorName|colour)"\s*:\s*"([^"]{2,40})"/i);
  if (colorMatch) colour = sanitizeText(colorMatch[1]);

  const matMatch = html.match(/"(?:composition|material)"\s*:\s*"([^"]{3,120})"/i);
  if (matMatch) material = sanitizeText(matMatch[1]);

  const nextDataMatch = html.match(/<script[^>]+id=["']__NEXT_DATA__["'][^>]*>([\s\S]*?)<\/script>/i);
  if (nextDataMatch?.[1]) {
    try {
      const parsed = JSON.parse(nextDataMatch[1]) as Record<string, unknown>;
      const str = JSON.stringify(parsed);
      if (!productName) {
        const nm = str.match(/"productName"\s*:\s*"([^"]{3,120})"/);
        if (nm) productName = sanitizeText(nm[1]);
      }
      const sizeMatches = str.match(/"sizeLabel"\s*:\s*"([A-Z0-9\/-]{1,8})"/g) || [];
      for (const sm of sizeMatches) {
        const val = sm.split(":")[1]?.replace(/["\s]/g, "");
        if (val) availableSizes.push(val);
      }
    } catch {
      // Ignore malformed embedded JSON
    }
  }

  return {
    productId,
    referenceCode,
    colour,
    material,
    productName,
    sizeGuideUrl,
    availableSizes: Array.from(new Set(availableSizes)),
  };
}

/**
 * Reusable URL-based product metadata fallback across all retailer adapters.
 * Never fabricates manufacturer article numbers from arbitrary URL tokens.
 */
export function extractGenericUrlMetadata(
  url: URL,
  brandName: string
): Partial<ExtractedProductMetadata> {
  const segments = url.pathname.split("/").filter(Boolean);
  const candidateSlug = segments
    .filter((s) => !/^(in|us|uk|en|en_in|en_us|p|dp|pd|gp|buy|products|product)$/i.test(s))
    .sort((a, b) => b.length - a.length)[0];

  const cleanedTitle = candidateSlug
    ? candidateSlug
        .replace(/\.html?$/i, "")
        .replace(/-p[0-9]{5,}$/i, "")
        .replace(/\b[A-Z0-9]{5,12}$/i, (m) => (/[0-9]/.test(m) && /[a-z]/i.test(m) ? "" : m))
        .replace(/[-_]+/g, " ")
        .trim()
        .replace(/\b\w/g, (c) => c.toUpperCase())
    : null;

  const pidParam = url.searchParams.get("pid") || url.searchParams.get("v1") || null;

  return {
    brandName,
    productName: cleanedTitle && cleanedTitle.length > 3 ? cleanedTitle : null,
    productId: pidParam,
    productUrl: url.toString(),
  };
}

/**
 * Extract HTML title and meta description fallback
 */
export function extractHtmlFallback(html: string): { title: string | null; description: string | null } {
  let title: string | null = null;
  const titleMatch = /<title[^>]*>([\s\S]*?)<\/title>/i.exec(html);
  if (titleMatch && titleMatch[1]) {
    title = sanitizeText(titleMatch[1]);
  }

  let description: string | null = null;
  const descMatch = /<meta\s+[^>]*?name=["']description["'][^>]*?content=["']([^"']*?)["'][^>]*?>/i.exec(html);
  if (descMatch && descMatch[1]) {
    description = sanitizeText(descMatch[1]);
  }

  return { title, description };
}

/**
 * Detect fabric stretch level from text keywords
 */
export function inferStretchLevel(text: string): StretchLevel | null {
  const lower = text.toLowerCase();
  if (lower.includes("super stretch") || lower.includes("ultra stretch") || lower.includes("4-way stretch") || lower.includes("high stretch") || lower.includes("spandex 5%") || lower.includes("elastane 5%")) {
    return "High";
  }
  if (lower.includes("stretch") || lower.includes("elastane") || lower.includes("spandex") || lower.includes("comfort stretch") || lower.includes("medium stretch")) {
    return "Medium";
  }
  if (lower.includes("low stretch") || lower.includes("subtle stretch") || lower.includes("1% elastane") || lower.includes("1% spandex")) {
    return "Low";
  }
  if (lower.includes("100% cotton") || lower.includes("rigid") || lower.includes("non-stretch") || lower.includes("no stretch")) {
    return "None";
  }
  return null;
}

/**
 * Detect fit type from text keywords
 */
export function inferFitType(text: string): string | null {
  const lower = text.toLowerCase();
  if (lower.includes("oversized") || lower.includes("boxy") || lower.includes("baggy")) return "Oversized";
  if (lower.includes("relaxed") || lower.includes("loose")) return "Relaxed";
  if (lower.includes("slim") || lower.includes("skinny") || lower.includes("fitted") || lower.includes("tight")) return "Slim";
  if (lower.includes("regular") || lower.includes("standard") || lower.includes("classic")) return "Regular";
  if (lower.includes("tailored")) return "Tailored";
  if (lower.includes("athletic")) return "Athletic";
  return null;
}
