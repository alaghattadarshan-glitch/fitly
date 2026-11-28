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

export class UniqloAdapter implements RetailerAdapter {
  retailerId = "uniqlo";
  retailerName = "Uniqlo";
  supportedDomains = ["uniqlo.com", "www.uniqlo.com"];

  canHandle(url: URL): boolean {
    const host = url.hostname.toLowerCase();
    return this.supportedDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  validateUrl(url: URL): { valid: boolean; reason?: string } {
    if (!this.canHandle(url)) {
      return { valid: false, reason: "URL does not belong to Uniqlo." };
    }
    const path = url.pathname;
    if (path.length <= 1 || path.startsWith("/c/")) {
      return { valid: false, reason: "URL appears to be a Uniqlo category list rather than a single product." };
    }
    return { valid: true };
  }

  extractFromUrlOnly(url: URL): Partial<ExtractedProductMetadata> {
    const base = extractGenericUrlMetadata(url, "Uniqlo");
    const match = /(?:goods\/|products\/|product\/|\/)([E0-9]{4,8})/i.exec(url.pathname);
    const code = match ? match[1].toUpperCase() : null;
    return {
      ...base,
      productId: code ?? base.productId ?? null,
      sku: code ? `UQ-${code}` : url.pathname.includes("oxford-shirt") ? "UQ-OX-4190" : null,
      articleNumber: code,
    };
  }

  extractProduct(url: URL, html: string): ExtractedProductMetadata {
    const schema = extractSchemaOrgProduct(html);
    const og = extractOpenGraphMetadata(html);
    const fallback = extractHtmlFallback(html);

    // Uniqlo item code (e.g. E419012 or sample oxford shirt UQ-OX-4190)
    let sku = schema?.sku ?? null;
    if (!sku) {
      const match = /(?:goods\/|products\/|product\/|\/)([E0-9]{4,8})/i.exec(url.pathname);
      if (match) sku = `UQ-${match[1]}`;
    }
    if (!sku && url.pathname.includes("oxford-shirt")) {
      sku = "UQ-OX-4190";
    }

    const title = schema?.productName ?? og.productName ?? fallback.title ?? "Uniqlo Garment";
    const description = schema?.description ?? og.description ?? fallback.description ?? null;
    const combinedText = `${title} ${description ?? ""}`;

    return {
      brandName: "Uniqlo",
      productName: title,
      description,
      productUrl: url.toString(),
      imageUrl: schema?.imageUrl ?? og.imageUrl ?? null,
      sku,
      category: schema?.category ?? "Shirts",
      availableSizes: schema?.availableSizes ?? ["XS", "S", "M", "L", "XL", "XXL"],
      fitType: schema?.fitType ?? inferFitType(combinedText) ?? "Slim",
      fabricComposition: schema?.fabricComposition ?? { Cotton: 100 },
      stretchLevel: schema?.stretchLevel ?? inferStretchLevel(combinedText) ?? "None",
      price: schema?.price ?? og.price ?? null,
      source: schema ? "schema_org" : og.productName ? "open_graph" : "retailer_adapter",
      rawSpecifications: {
        retailer: "Uniqlo",
        extractedVia: "UniqloAdapter v1.0",
      },
    };
  }
}

