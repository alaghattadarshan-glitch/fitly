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

export class NikeAdapter implements RetailerAdapter {
  retailerId = "nike";
  retailerName = "Nike";
  supportedDomains = ["nike.com", "www.nike.com"];

  canHandle(url: URL): boolean {
    const host = url.hostname.toLowerCase();
    return this.supportedDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  validateUrl(url: URL): { valid: boolean; reason?: string } {
    if (!this.canHandle(url)) {
      return { valid: false, reason: "URL does not belong to Nike." };
    }
    const path = url.pathname;
    if (path.length <= 1 || path.startsWith("/w/") || path === "/cart") {
      return { valid: false, reason: "URL appears to be a Nike search or category page." };
    }
    return { valid: true };
  }

  extractFromUrlOnly(url: URL): Partial<ExtractedProductMetadata> {
    const base = extractGenericUrlMetadata(url, "Nike");
    const match = /\/([A-Z0-9]{4,10}-[0-9]{3})(?:\/|$)/i.exec(url.pathname);
    const code = match ? match[1].toUpperCase() : null;
    return {
      ...base,
      productId: code ?? base.productId ?? null,
      sku: code ? `NK-${code}` : null,
      articleNumber: code,
    };
  }

  extractProduct(url: URL, html: string): ExtractedProductMetadata {
    const schema = extractSchemaOrgProduct(html);
    const og = extractOpenGraphMetadata(html);
    const fallback = extractHtmlFallback(html);

    // Nike style/color code (e.g. DZ2538-100 or final slug segment)
    let sku = schema?.sku ?? null;
    if (!sku) {
      const match = /\/([a-z0-9]{4,10}(?:-[0-9]{3})?)$/i.exec(url.pathname);
      if (match) sku = `NK-${match[1].toUpperCase()}`;
    }

    const title = schema?.productName ?? og.productName ?? fallback.title ?? "Nike Apparel";
    const description = schema?.description ?? og.description ?? fallback.description ?? null;
    const combinedText = `${title} ${description ?? ""}`;

    return {
      brandName: "Nike",
      productName: title,
      description,
      productUrl: url.toString(),
      imageUrl: schema?.imageUrl ?? og.imageUrl ?? null,
      sku,
      category: schema?.category ?? "Hoodies",
      availableSizes: schema?.availableSizes ?? ["S", "M", "L", "XL", "2XL"],
      fitType: schema?.fitType ?? inferFitType(combinedText) ?? "Standard",
      fabricComposition: schema?.fabricComposition ?? { Cotton: 80, Polyester: 20 },
      stretchLevel: schema?.stretchLevel ?? inferStretchLevel(combinedText) ?? "Low",
      price: schema?.price ?? og.price ?? null,
      source: schema ? "schema_org" : og.productName ? "open_graph" : "retailer_adapter",
      rawSpecifications: {
        retailer: "Nike",
        extractedVia: "NikeAdapter v1.0",
      },
    };
  }
}

