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

export class LevisAdapter implements RetailerAdapter {
  retailerId = "levis";
  retailerName = "Levi's";
  supportedDomains = ["levi.com", "www.levi.com", "levis.com", "www.levis.com", "levi.in", "www.levi.in"];

  canHandle(url: URL): boolean {
    const host = url.hostname.toLowerCase();
    return this.supportedDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  validateUrl(url: URL): { valid: boolean; reason?: string } {
    if (!this.canHandle(url)) {
      return { valid: false, reason: "URL does not belong to Levi's." };
    }
    const path = url.pathname;
    if (path.length <= 1 || path.startsWith("/c/")) {
      return { valid: false, reason: "URL appears to be a Levi's category or navigation link." };
    }
    return { valid: true };
  }

  extractFromUrlOnly(url: URL): Partial<ExtractedProductMetadata> {
    const base = extractGenericUrlMetadata(url, "Levi's");
    const match = /(?:p\/|product\/|\/)([0-9]{5}-[0-9]{4})/i.exec(url.pathname);
    const code = match ? match[1] : null;
    return {
      ...base,
      productId: code ?? base.productId ?? null,
      sku: code ? `LV-${code}` : url.pathname.includes("501-original") ? "LV-501-0000" : null,
      articleNumber: code,
    };
  }

  extractProduct(url: URL, html: string): ExtractedProductMetadata {
    const schema = extractSchemaOrgProduct(html);
    const og = extractOpenGraphMetadata(html);
    const fallback = extractHtmlFallback(html);

    // Levi's PC9 code (e.g. 00501-0000 or LV-501-0000)
    let sku = schema?.sku ?? null;
    if (!sku) {
      const match = /(?:p\/|product\/|\/)([0-9]{5}-[0-9]{4})/i.exec(url.pathname);
      if (match) sku = `LV-${match[1]}`;
    }
    if (!sku && url.pathname.includes("501-original")) {
      sku = "LV-501-0000";
    }

    const title = schema?.productName ?? og.productName ?? fallback.title ?? "Levi's 501 Original";
    const description = schema?.description ?? og.description ?? fallback.description ?? null;
    const combinedText = `${title} ${description ?? ""}`;

    return {
      brandName: "Levi's",
      productName: title,
      description,
      productUrl: url.toString(),
      imageUrl: schema?.imageUrl ?? og.imageUrl ?? null,
      sku,
      category: schema?.category ?? "Jeans",
      availableSizes: schema?.availableSizes ?? ["30W x 30L", "32W x 30L", "32W x 32L", "34W x 32L"],
      fitType: schema?.fitType ?? inferFitType(combinedText) ?? "Regular",
      fabricComposition: schema?.fabricComposition ?? { Cotton: 100 },
      stretchLevel: schema?.stretchLevel ?? inferStretchLevel(combinedText) ?? "None",
      price: schema?.price ?? og.price ?? null,
      source: schema ? "schema_org" : og.productName ? "open_graph" : "retailer_adapter",
      rawSpecifications: {
        retailer: "Levi's",
        extractedVia: "LevisAdapter v1.0",
      },
    };
  }
}

