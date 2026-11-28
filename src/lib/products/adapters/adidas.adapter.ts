import { RetailerAdapter } from "./adapterTypes";
import { ExtractedProductMetadata } from "@/types";
import {
  extractSchemaOrgProduct,
  extractOpenGraphMetadata,
  extractGenericUrlMetadata,
  extractHtmlFallback,
  inferFitType,
  inferStretchLevel,
} from "../metadataExtractors";

export class AdidasAdapter implements RetailerAdapter {
  retailerId = "adidas";
  retailerName = "Adidas";
  supportedDomains = ["adidas.com", "www.adidas.com", "adidas.co.in", "www.adidas.co.in"];

  canHandle(url: URL): boolean {
    const host = url.hostname.toLowerCase();
    return this.supportedDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  validateUrl(url: URL): { valid: boolean; reason?: string } {
    if (!this.canHandle(url)) {
      return { valid: false, reason: "URL does not belong to Adidas." };
    }
    const path = url.pathname;
    if (path.length <= 1 || path.startsWith("/browse")) {
      return { valid: false, reason: "URL appears to be an Adidas browse/category page." };
    }
    return { valid: true };
  }

  extractFromUrlOnly(url: URL): Partial<ExtractedProductMetadata> {
    const base = extractGenericUrlMetadata(url, "Adidas");
    const match = /\/([A-Z0-9]{5,8})\.html/i.exec(url.pathname);
    const code = match ? match[1].toUpperCase() : null;
    return {
      ...base,
      productId: code ?? base.productId ?? null,
      sku: code ? `AD-${code}` : null,
      articleNumber: code,
    };
  }

  extractProduct(url: URL, html: string): ExtractedProductMetadata {
    const schema = extractSchemaOrgProduct(html);
    const og = extractOpenGraphMetadata(html);
    const fallback = extractHtmlFallback(html);

    // Adidas article number (e.g. GL0068.html)
    let sku = schema?.sku ?? null;
    if (!sku) {
      const match = /\/([A-Z0-9]{5,8})\.html/i.exec(url.pathname);
      if (match) sku = `AD-${match[1].toUpperCase()}`;
    }

    const title = schema?.productName ?? og.productName ?? fallback.title ?? "Adidas Apparel";
    const description = schema?.description ?? og.description ?? fallback.description ?? null;
    const combinedText = `${title} ${description ?? ""}`;

    return {
      brandName: "Adidas",
      productName: title,
      description,
      productUrl: url.toString(),
      imageUrl: schema?.imageUrl ?? og.imageUrl ?? null,
      sku,
      category: schema?.category ?? "T-shirts",
      availableSizes: schema?.availableSizes ?? ["XS", "S", "M", "L", "XL"],
      fitType: schema?.fitType ?? inferFitType(combinedText) ?? "Regular",
      fabricComposition: schema?.fabricComposition ?? { Cotton: 100 },
      stretchLevel: schema?.stretchLevel ?? inferStretchLevel(combinedText) ?? "None",
      price: schema?.price ?? og.price ?? null,
      source: schema ? "schema_org" : og.productName ? "open_graph" : "retailer_adapter",
      rawSpecifications: {
        retailer: "Adidas",
        extractedVia: "AdidasAdapter v1.0",
      },
    };
  }
}

