import {
  IntegrationProvider,
  WebhookVerificationResult,
} from "@/types";

export interface NormalizedExternalProductVariant {
  externalVariantId: string;
  sku: string | null;
  title: string; // e.g. "M / Black"
  sizeLabel: string; // e.g. "M"
  color?: string | null;
  price?: number | null;
  barcode?: string | null;
  inventoryQuantity?: number | null;
}

export interface NormalizedExternalProduct {
  externalProductId: string;
  title: string;
  description?: string | null;
  brandName?: string | null;
  productType?: string | null;
  categoryHint?: string | null;
  vendor?: string | null;
  productUrl?: string | null;
  images: string[];
  variants: NormalizedExternalProductVariant[];
  rawPayload?: unknown;
}

export interface NormalizedExternalOrderItem {
  externalLineItemId: string;
  externalProductId: string;
  externalVariantId?: string | null;
  sku?: string | null;
  productTitle: string;
  sizeLabel: string;
  quantity: number;
  unitPrice: number;
}

export interface NormalizedExternalOrder {
  externalOrderId: string;
  orderNumber: string;
  externalCustomerId?: string | null;
  currency: string;
  totalPrice: number;
  items: NormalizedExternalOrderItem[];
  placedAt: string;
  fulfillmentStatus?: string | null;
}

export interface NormalizedExternalReturnItem {
  externalLineItemId: string;
  externalProductId: string;
  sizeLabel: string;
  quantity: number;
  reason?: string | null;
  note?: string | null;
}

export interface NormalizedExternalReturn {
  externalReturnId: string;
  externalOrderId: string;
  externalCustomerId?: string | null;
  items: NormalizedExternalReturnItem[];
  reason: string;
  isExchange: boolean;
  exchangedForSize?: string | null;
  processedAt: string;
}

export interface EcommerceIntegrationAdapter {
  readonly provider: IntegrationProvider;

  validateCredentials(credentials: Record<string, unknown>): Promise<boolean>;

  verifyWebhookSignature(
    payload: string | Buffer,
    signature: string,
    secret: string,
    timestamp?: string
  ): WebhookVerificationResult;

  normalizeProduct(rawProduct: unknown): NormalizedExternalProduct;

  normalizeOrder(rawOrder: unknown): NormalizedExternalOrder;

  normalizeReturn(rawReturn: unknown): NormalizedExternalReturn;
}

