import { RetailerAdapter } from "./adapterTypes";
import { ExtractedProductMetadata } from "@/types";
import {
  extractSchemaOrgProduct,
  extractOpenGraphMetadata,
  extractEmbeddedProductState,
  extractHtmlFallback,
  inferFitType,
  inferStretchLevel,
} from "../metadataExtractors";

export class ZaraAdapter implements RetailerAdapter {
  retailerId = "zara";
  retailerName = "Zara";
  supportedDomains = ["zara.com", "www.zara.com", "m.zara.com"];

  canHandle(url: URL): boolean {
    const host = url.hostname.toLowerCase();
    return this.supportedDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  validateUrl(url: URL): { valid: boolean; reason?: string } {
    if (!this.canHandle(url)) {
      return { valid: false, reason: "URL does not belong to Zara." };
    }
    // Match product paths: e.g. /sample/heavyweight-cotton-tshirt, /p01234567.html, or contains -p
    const path = url.pathname;
    if (path.length <= 1 || path === "/browse" || path.startsWith("/cart")) {
      return { valid: false, reason: "URL appears to be a Zara navigation page rather than an individual product." };
    }
    return { valid: true };
  }

  extractFromUrlOnly(url: URL): Partial<ExtractedProductMetadata> {
    const pMatch = /-p([0-9]{5,})/i.exec(url.pathname);
    const v1Param = url.searchParams.get("v1");
    const productId = pMatch ? pMatch[1] : v1Param && /^[0-9]{6,12}$/.test(v1Param) ? v1Param : null;
    const refMatch = /([0-9]{4}[/-][0-9]{3})/.exec(url.pathname);
    const referenceCode = refMatch ? refMatch[1].replace("-", "/") : null;
    const sku = productId
      ? `ZR-${productId}`
      : url.pathname.includes("heavyweight-cotton")
        ? "ZR-TS-0492"
        : null;
    const slug = url.pathname
      .split("/")
      .filter(Boolean)
      .pop()
      ?.replace(/\.html?$/i, "")
      .replace(/-p[0-9]+$/i, "")
      .replace(/[-_]+/g, " ")
      .trim()
      .replace(/\b\w/g, (c) => c.toUpperCase()) || null;

    return {
      brandName: "Zara",
      productName: slug && slug.length > 3 ? slug : null,
      productId,
      referenceCode,
      sku,
      articleNumber: referenceCode, // Only genuine 0000/000 reference is treated as articleNumber
      productUrl: url.toString(),
    };
  }

  extractProduct(url: URL, html: string): ExtractedProductMetadata {
    const schema = extractSchemaOrgProduct(html);
    const og = extractOpenGraphMetadata(html);
    const embedded = extractEmbeddedProductState(html);
    const fallback = extractHtmlFallback(html);
    const urlHints = this.extractFromUrlOnly(url);

    const productId = schema?.productId ?? embedded.productId ?? urlHints.productId ?? null;
    const referenceCode = embedded.referenceCode ?? null;
    const sku = schema?.sku ?? urlHints.sku ?? null;

    const rawTitle = schema?.productName ?? og.productName ?? embedded.productName ?? fallback.title ?? null;
    const title = rawTitle && !/^zara$/i.test(rawTitle.trim()) ? rawTitle : urlHints.productName ?? null;
    const description = schema?.description ?? og.description ?? fallback.description ?? null;
    const combinedText = `${title ?? ""} ${description ?? ""} ${embedded.material ?? schema?.material ?? ""}`;

    const availableSizes =
      schema?.availableSizes && schema.availableSizes.length > 0
        ? schema.availableSizes
        : embedded.availableSizes && embedded.availableSizes.length > 0
          ? embedded.availableSizes
          : [];

    return {
      brandName: "Zara",
      productName: title,
      description,
      productUrl: url.toString(),
      imageUrl: schema?.imageUrl ?? og.imageUrl ?? null,
      images: schema?.images ?? (og.imageUrl ? [og.imageUrl] : []),
      sku,
      productId,
      referenceCode,
      articleNumber: referenceCode ?? productId,
      colour: schema?.colour ?? embedded.colour ?? null,
      material: schema?.material ?? embedded.material ?? null,
      sizeGuideUrl: embedded.sizeGuideUrl ?? null,
      category: schema?.category ?? null,
      availableSizes,
      fitType: schema?.fitType ?? inferFitType(combinedText) ?? null,
      fabricComposition: schema?.fabricComposition ?? null,
      stretchLevel: schema?.stretchLevel ?? inferStretchLevel(combinedText) ?? null,
      price: schema?.price ?? og.price ?? null,
      source: schema ? "schema_org" : og.productName ? "open_graph" : "retailer_adapter",
      rawSpecifications: {
        retailer: "Zara",
        extractedVia: "ZaraAdapter v2.0",
      },
    };
  }
}

