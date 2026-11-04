import crypto from "crypto";
import {
  EcommerceIntegrationAdapter,
  NormalizedExternalOrder,
  NormalizedExternalOrderItem,
  NormalizedExternalProduct,
  NormalizedExternalProductVariant,
  NormalizedExternalReturn,
  NormalizedExternalReturnItem,
} from "@/lib/integrations/core/types";
import { verifyShopifyWebhook } from "@/lib/integrations/security/webhookVerifier";
import { WebhookVerificationResult } from "@/types";

export class ShopifyAdapter implements EcommerceIntegrationAdapter {
  readonly provider = "shopify" as const;

  /**
   * Validates retailer shop domain and access credentials.
   */
  async validateCredentials(credentials: Record<string, unknown>): Promise<boolean> {
    const domain = credentials.shopDomain as string | undefined;
    const accessToken = credentials.accessToken as string | undefined;

    if (!domain || !accessToken) return false;
    // Domain should be standard *.myshopify.com or custom domain
    const isValidDomain =
      /^[a-zA-Z0-9][a-zA-Z0-9\-_]*\.myshopify\.com$/.test(domain) ||
      /^[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}$/.test(domain);

    const hasValidToken = typeof accessToken === "string" && accessToken.trim().length >= 10;
    return isValidDomain && hasValidToken;
  }

  /**
   * Verifies Shopify HMAC-SHA256 signature using the configured webhook secret.
   */
  verifyWebhookSignature(
    payload: string | Buffer,
    signature: string,
    secret: string,
    timestamp?: string
  ): WebhookVerificationResult {
    return verifyShopifyWebhook(payload, signature, secret, timestamp);
  }

  /**
   * Normalizes a raw Shopify Product JSON payload into FITLY's standard catalog model.
   */
  normalizeProduct(raw: unknown): NormalizedExternalProduct {
    const p = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

    const externalProductId = String(p.id || "");
    const title = String(p.title || "Untitled Product");
    const description = typeof p.body_html === "string" ? p.body_html.replace(/<[^>]*>/g, "").trim() : null;
    const vendor = p.vendor ? String(p.vendor) : null;
    const productType = p.product_type ? String(p.product_type) : null;
    const handle = p.handle ? String(p.handle) : null;

    // Images
    const rawImages = Array.isArray(p.images) ? p.images : [];
    const images: string[] = rawImages
      .map((img: unknown) => {
        if (typeof img === "string") return img;
        if (img && typeof img === "object" && "src" in img) {
          return String((img as { src: unknown }).src);
        }
        return "";
      })
      .filter(Boolean);

    // Variants
    const rawVariants = Array.isArray(p.variants) ? p.variants : [];
    const variants: NormalizedExternalProductVariant[] = rawVariants.map((v: Record<string, unknown>) => {
      const variantTitle = String(v.title || "Default");
      // Derive size label from variant title or option values
      const sizeLabel = String(v.option1 || v.option2 || variantTitle).trim();
      const price = v.price != null ? Number(v.price) : null;

      return {
        externalVariantId: String(v.id || ""),
        sku: v.sku ? String(v.sku) : null,
        title: variantTitle,
        sizeLabel,
        color: v.option2 ? String(v.option2) : null,
        price: isNaN(Number(price)) ? null : Number(price),
        barcode: v.barcode ? String(v.barcode) : null,
        inventoryQuantity: v.inventory_quantity != null ? Number(v.inventory_quantity) : null,
      };
    });

    return {
      externalProductId,
      title,
      description,
      brandName: vendor,
      productType,
      categoryHint: productType,
      vendor,
      productUrl: handle ? `https://${vendor || "store"}.myshopify.com/products/${handle}` : null,
      images,
      variants,
      rawPayload: raw,
    };
  }

  /**
   * Normalizes a Shopify Order payload (e.g. orders/create or orders/fulfilled).
   */
  normalizeOrder(raw: unknown): NormalizedExternalOrder {
    const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

    const externalOrderId = String(o.id || "");
    const orderNumber = String(o.name || o.order_number || externalOrderId);
    const currency = String(o.currency || "USD");
    const totalPrice = Number(o.total_price || 0);
    const placedAt = String(o.created_at || new Date().toISOString());

    const customer = o.customer && typeof o.customer === "object" ? (o.customer as Record<string, unknown>) : null;
    const externalCustomerId = customer ? String(customer.id || "") : null;

    const rawItems = Array.isArray(o.line_items) ? o.line_items : [];
    const items: NormalizedExternalOrderItem[] = rawItems.map((item: Record<string, unknown>) => {
      return {
        externalLineItemId: String(item.id || ""),
        externalProductId: String(item.product_id || ""),
        externalVariantId: item.variant_id ? String(item.variant_id) : null,
        sku: item.sku ? String(item.sku) : null,
        productTitle: String(item.title || "Item"),
        sizeLabel: String(item.variant_title || "Standard").trim(),
        quantity: Number(item.quantity || 1),
        unitPrice: Number(item.price || 0),
      };
    });

    return {
      externalOrderId,
      orderNumber,
      externalCustomerId,
      currency,
      totalPrice,
      items,
      placedAt,
      fulfillmentStatus: o.fulfillment_status ? String(o.fulfillment_status) : null,
    };
  }

  /**
   * Normalizes a Shopify Refund/Return payload (e.g. refunds/create).
   */
  normalizeReturn(raw: unknown): NormalizedExternalReturn {
    const r = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

    const externalReturnId = String(r.id || "");
    const externalOrderId = String(r.order_id || "");
    const processedAt = String(r.created_at || new Date().toISOString());
    const note = r.note ? String(r.note) : "";

    const rawRefundItems = Array.isArray(r.refund_line_items) ? r.refund_line_items : [];
    const items: NormalizedExternalReturnItem[] = rawRefundItems.map((ri: Record<string, unknown>) => {
      const lineItem = (ri.line_item && typeof ri.line_item === "object" ? ri.line_item : {}) as Record<string, unknown>;
      return {
        externalLineItemId: String(ri.line_item_id || lineItem.id || ""),
        externalProductId: String(lineItem.product_id || ""),
        sizeLabel: String(lineItem.variant_title || "Standard").trim(),
        quantity: Number(ri.quantity || 1),
        note,
      };
    });

    // Determine return reason and exchange flag from note or line items
    const lowerNote = note.toLowerCase();
    const isExchange = lowerNote.includes("exchange") || lowerNote.includes("swap");
    let reason = "Fit Issue";
    if (lowerNote.includes("small") || lowerNote.includes("tight")) {
      reason = "Item Too Small / Tight";
    } else if (lowerNote.includes("large") || lowerNote.includes("loose") || lowerNote.includes("big")) {
      reason = "Item Too Large / Loose";
    } else if (lowerNote.includes("quality") || lowerNote.includes("damaged")) {
      reason = "Quality / Damaged";
    }

    return {
      externalReturnId,
      externalOrderId,
      externalCustomerId: null,
      items,
      reason,
      isExchange,
      processedAt,
    };
  }

  /**
   * Generates a Shopify OAuth authorization URL.
   */
  generateOAuthUrl(params: {
    shopDomain: string;
    clientId: string;
    redirectUri: string;
    state: string;
    scopes?: string[];
  }): string {
    const scopes = params.scopes || ["read_products", "read_orders", "read_fulfillments"];
    const domain = params.shopDomain.replace(/^https?:\/\//, "").replace(/\/.*$/, "");
    const url = new URL(`https://${domain}/admin/oauth/authorize`);
    url.searchParams.set("client_id", params.clientId);
    url.searchParams.set("scope", scopes.join(","));
    url.searchParams.set("redirect_uri", params.redirectUri);
    url.searchParams.set("state", params.state);
    return url.toString();
  }

  /**
   * Verifies an OAuth state parameter using a timing-safe comparison.
   */
  verifyOAuthState(returnedState: string, expectedState: string): boolean {
    if (!returnedState || !expectedState) return false;
    try {
      const bufA = Buffer.from(returnedState, "utf-8");
      const bufB = Buffer.from(expectedState, "utf-8");
      if (bufA.length !== bufB.length) return false;
      return crypto.timingSafeEqual(bufA, bufB);
    } catch {
      return false;
    }
  }
}

export const shopifyAdapter = new ShopifyAdapter();

