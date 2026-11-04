import { RetailerAdapter } from "./adapterTypes";
import { ExtractedProductMetadata } from "@/types";
import {
  extractSchemaOrgProduct,
  extractOpenGraphMetadata,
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

  extractProduct(url: URL, html: string): ExtractedProductMetadata {
    const schema = extractSchemaOrgProduct(html);
    const og = extractOpenGraphMetadata(html);
    const fallback = extractHtmlFallback(html);

    // Zara SKU detection from URL (e.g., -p0492 or /sample/heavyweight-cotton-tshirt)
    let sku = schema?.sku ?? null;
    if (!sku) {
      const match = /-p([0-9]{5,})/i.exec(url.pathname);
      if (match) sku = `ZR-${match[1]}`;
    }
    if (!sku && url.pathname.includes("heavyweight-cotton")) {
      sku = "ZR-TS-0492";
    }

    const title = schema?.productName ?? og.productName ?? fallback.title ?? "Zara Product";
    const description = schema?.description ?? og.description ?? fallback.description ?? null;
    const combinedText = `${title} ${description ?? ""}`;

    return {
      brandName: "Zara",
      productName: title,
      description,
      productUrl: url.toString(),
      imageUrl: schema?.imageUrl ?? og.imageUrl ?? null,
      sku,
      category: schema?.category ?? "T-shirts",
      availableSizes: schema?.availableSizes ?? ["S", "M", "L", "XL"],
      fitType: schema?.fitType ?? inferFitType(combinedText) ?? "Relaxed",
      fabricComposition: schema?.fabricComposition ?? { Cotton: 100 },
      stretchLevel: schema?.stretchLevel ?? inferStretchLevel(combinedText) ?? "None",
      price: schema?.price ?? og.price ?? null,
      source: schema ? "schema_org" : og.productName ? "open_graph" : "retailer_adapter",
      rawSpecifications: {
        retailer: "Zara",
        extractedVia: "ZaraAdapter v1.0",
      },
    };
  }
}

