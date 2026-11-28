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

export class HmAdapter implements RetailerAdapter {
  retailerId = "hm";
  retailerName = "H&M";
  supportedDomains = ["hm.com", "www.hm.com", "www2.hm.com"];

  canHandle(url: URL): boolean {
    const host = url.hostname.toLowerCase();
    return this.supportedDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  validateUrl(url: URL): { valid: boolean; reason?: string } {
    if (!this.canHandle(url)) {
      return { valid: false, reason: "URL does not belong to H&M." };
    }
    const path = url.pathname;
    if (path.length <= 1 || path === "/en_us/index.html") {
      return { valid: false, reason: "URL appears to be an H&M category or homepage link." };
    }
    return { valid: true };
  }

  extractFromUrlOnly(url: URL): Partial<ExtractedProductMetadata> {
    const base = extractGenericUrlMetadata(url, "H&M");
    const match = /(?:productpage\.|\/)([0-9]{8,10})(?:\.html|\/|$)/i.exec(url.pathname);
    return {
      ...base,
      productId: match?.[1] ?? base.productId ?? null,
      sku: match ? `HM-${match[1]}` : null,
      articleNumber: match?.[1] ?? null,
    };
  }

  extractProduct(url: URL, html: string): ExtractedProductMetadata {
    const schema = extractSchemaOrgProduct(html);
    const og = extractOpenGraphMetadata(html);
    const fallback = extractHtmlFallback(html);

    // H&M article code detection (typically 10-digit number like 0987654001)
    let sku = schema?.sku ?? null;
    if (!sku) {
      const match = /(?:productpage\.|\/)([0-9]{8,10})(?:\.html|\/|$)/i.exec(url.pathname);
      if (match) sku = `HM-${match[1]}`;
    }

    const title = schema?.productName ?? og.productName ?? fallback.title ?? "H&M Product";
    const description = schema?.description ?? og.description ?? fallback.description ?? null;
    const combinedText = `${title} ${description ?? ""}`;

    return {
      brandName: "H&M",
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
        retailer: "H&M",
        extractedVia: "HmAdapter v1.0",
      },
    };
  }
}

