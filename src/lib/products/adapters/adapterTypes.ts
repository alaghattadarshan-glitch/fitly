/**
 * FITLY Retailer Adapter Architecture — Interface Definition
 */

import { ExtractedProductMetadata } from "@/types";

export interface RetailerAdapter {
  retailerId: string;
  retailerName: string;
  supportedDomains: string[];

  /** Returns true if this adapter handles the target URL */
  canHandle(url: URL): boolean;

  /** Validates that the URL matches this retailer's product page pattern */
  validateUrl(url: URL): { valid: boolean; reason?: string };

  /** Extracts product metadata from fetched HTML or URL parameters */
  extractProduct(url: URL, html: string): ExtractedProductMetadata;

  /** Optional: Extracts safe identifier hints from URL path when live HTML fetch is blocked */
  extractFromUrlOnly?(url: URL): Partial<ExtractedProductMetadata>;
}

