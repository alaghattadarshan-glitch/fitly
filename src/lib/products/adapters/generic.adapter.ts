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
import { SUPPORTED_RETAILERS } from "../urlSecurity";

export class GenericRetailerAdapter implements RetailerAdapter {
  retailerId = "generic";
  retailerName = "Supported Retailer";
  supportedDomains: string[];

  constructor() {
    this.supportedDomains = SUPPORTED_RETAILERS.flatMap((r) => r.allowedHosts);
  }

  canHandle(url: URL): boolean {
    const host = url.hostname.toLowerCase();
    return this.supportedDomains.some((d) => host === d || host.endsWith(`.${d}`));
  }

  validateUrl(url: URL): { valid: boolean; reason?: string } {
    if (!this.canHandle(url)) {
      return { valid: false, reason: "URL domain is not in the supported retailers list." };
    }
    return { valid: true };
  }

  extractFromUrlOnly(url: URL): Partial<ExtractedProductMetadata> {
    const host = url.hostname.toLowerCase();
    const matched = SUPPORTED_RETAILERS.find((r) =>
      r.allowedHosts.some((h) => host === h || host.endsWith(`.${h}`))
    );
    return extractGenericUrlMetadata(url, matched?.name ?? "Supported Retailer");
  }

  extractProduct(url: URL, html: string): ExtractedProductMetadata {
    const schema = extractSchemaOrgProduct(html);
    const og = extractOpenGraphMetadata(html);
    const fallback = extractHtmlFallback(html);

    // Identify retailer name from host
    const host = url.hostname.toLowerCase();
    const matched = SUPPORTED_RETAILERS.find((r) =>
      r.allowedHosts.some((h) => host === h || host.endsWith(`.${h}`))
    );

    const brandName = schema?.brandName ?? og.brandName ?? matched?.name ?? "Retailer";
    const title = schema?.productName ?? og.productName ?? fallback.title ?? `${brandName} Product`;
    const description = schema?.description ?? og.description ?? fallback.description ?? null;
    const combinedText = `${title} ${description ?? ""}`;

    return {
      brandName,
      productName: title,
      description,
      productUrl: url.toString(),
      imageUrl: schema?.imageUrl ?? og.imageUrl ?? null,
      sku: schema?.sku ?? null,
      category: schema?.category ?? "Clothing",
      availableSizes: schema?.availableSizes ?? [],
      fitType: schema?.fitType ?? inferFitType(combinedText) ?? "Regular",
      fabricComposition: schema?.fabricComposition ?? null,
      stretchLevel: schema?.stretchLevel ?? inferStretchLevel(combinedText) ?? "None",
      price: schema?.price ?? og.price ?? null,
      source: schema ? "schema_org" : og.productName ? "open_graph" : "retailer_adapter",
      rawSpecifications: {
        retailer: brandName,
        extractedVia: "GenericRetailerAdapter v1.0",
      },
    };
  }
}

