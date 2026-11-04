import {
  EcommerceIntegrationAdapter,
  NormalizedExternalOrder,
  NormalizedExternalOrderItem,
  NormalizedExternalProduct,
  NormalizedExternalProductVariant,
  NormalizedExternalReturn,
  NormalizedExternalReturnItem,
} from "@/lib/integrations/core/types";
import { verifyMagentoWebhook } from "@/lib/integrations/security/webhookVerifier";
import { WebhookVerificationResult } from "@/types";

export class MagentoAdapter implements EcommerceIntegrationAdapter {
  readonly provider = "magento" as const;

  /**
   * Validates Magento REST API endpoint URL and integration access token.
   */
  async validateCredentials(credentials: Record<string, unknown>): Promise<boolean> {
    const apiEndpoint = credentials.apiEndpoint as string | undefined;
    const accessToken = credentials.accessToken as string | undefined;

    if (!apiEndpoint || !accessToken) return false;

    // Validate endpoint format (must be valid HTTP/HTTPS URL)
    try {
      const url = new URL(apiEndpoint);
      if (url.protocol !== "https:" && url.protocol !== "http:") return false;
    } catch {
      return false;
    }

    return typeof accessToken === "string" && accessToken.trim().length >= 16;
  }

  /**
   * Verifies Magento webhook payload using Bearer token or HMAC signature.
   */
  verifyWebhookSignature(
    payload: string | Buffer,
    signature: string,
    secret: string
  ): WebhookVerificationResult {
    return verifyMagentoWebhook(null, secret, signature, payload);
  }

  /**
   * Normalizes a raw Magento 2 / Adobe Commerce Product record into FITLY catalog format.
   * Handles both simple and configurable products, pulling attributes from custom_attributes.
   */
  normalizeProduct(raw: unknown): NormalizedExternalProduct {
    const p = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

    const externalProductId = String(p.id || p.entity_id || "");
    const title = String(p.name || "Untitled Product");
    const sku = String(p.sku || "");

    // Extract attributes from custom_attributes array
    const customAttributes = Array.isArray(p.custom_attributes)
      ? (p.custom_attributes as Array<{ attribute_code: string; value: unknown }>)
      : [];

    const getAttr = (code: string): string | null => {
      const found = customAttributes.find((a) => a.attribute_code === code);
      return found ? String(found.value) : null;
    };

    const description = getAttr("description") || getAttr("short_description");
    const urlKey = getAttr("url_key");
    const brandName = getAttr("manufacturer") || getAttr("brand");

    // Media gallery images
    const media = Array.isArray(p.media_gallery_entries) ? p.media_gallery_entries : [];
    const images: string[] = media
      .map((m: unknown) => {
        if (m && typeof m === "object" && "file" in m) {
          const file = String((m as { file: unknown }).file);
          return file.startsWith("http") ? file : `/pub/media/catalog/product${file}`;
        }
        return "";
      })
      .filter(Boolean);

    // Variants: if configurable product with child items or options
    const variants: NormalizedExternalProductVariant[] = [];
    const extAttrs = (p.extension_attributes && typeof p.extension_attributes === "object"
      ? p.extension_attributes
      : {}) as Record<string, unknown>;

    if (Array.isArray(extAttrs.configurable_product_links)) {
      // Configurable product with children IDs
      for (const childId of extAttrs.configurable_product_links) {
        variants.push({
          externalVariantId: String(childId),
          sku: `${sku}-${childId}`,
          title: `Option ${childId}`,
          sizeLabel: String(childId),
        });
      }
    } else if (Array.isArray(extAttrs.configurable_product_options)) {
      for (const opt of extAttrs.configurable_product_options as Array<Record<string, unknown>>) {
        const values = Array.isArray(opt.values) ? opt.values : [];
        for (const v of values as Array<{ value_index: number }>) {
          variants.push({
            externalVariantId: String(v.value_index),
            sku: `${sku}-${v.value_index}`,
            title: `Size ${v.value_index}`,
            sizeLabel: String(v.value_index),
          });
        }
      }
    } else {
      // Simple product single variant
      variants.push({
        externalVariantId: externalProductId,
        sku,
        title: title,
        sizeLabel: getAttr("size") || "Standard",
        price: p.price != null ? Number(p.price) : null,
      });
    }

    return {
      externalProductId,
      title,
      description: description ? description.replace(/<[^>]*>/g, "").trim() : null,
      brandName,
      productType: String(p.type_id || "simple"),
      categoryHint: getAttr("clothing_category") || null,
      vendor: brandName,
      productUrl: urlKey ? `/products/${urlKey}.html` : null,
      images,
      variants,
      rawPayload: raw,
    };
  }

  /**
   * Normalizes a Magento Sales Order record.
   */
  normalizeOrder(raw: unknown): NormalizedExternalOrder {
    const o = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

    const externalOrderId = String(o.entity_id || o.id || "");
    const orderNumber = String(o.increment_id || externalOrderId);
    const currency = String(o.order_currency_code || "USD");
    const totalPrice = Number(o.grand_total || 0);
    const placedAt = String(o.created_at || new Date().toISOString());
    const externalCustomerId = o.customer_id ? String(o.customer_id) : null;

    const rawItems = Array.isArray(o.items) ? o.items : [];
    const items: NormalizedExternalOrderItem[] = rawItems
      .filter((item: Record<string, unknown>) => item.product_type !== "configurable") // only physical items
      .map((item: Record<string, unknown>) => {
        // Parse size option from item product_options if available
        let sizeLabel = "Standard";
        if (typeof item.product_options === "string") {
          try {
            const opts = JSON.parse(item.product_options);
            if (opts.attributes_info && Array.isArray(opts.attributes_info)) {
              const sizeAttr = opts.attributes_info.find(
                (a: { label: string; value: string }) =>
                  a.label && a.label.toLowerCase().includes("size")
              );
              if (sizeAttr) sizeLabel = sizeAttr.value;
            }
          } catch {
            // Ignore parse errors
          }
        }

        return {
          externalLineItemId: String(item.item_id || ""),
          externalProductId: String(item.product_id || ""),
          externalVariantId: null,
          sku: item.sku ? String(item.sku) : null,
          productTitle: String(item.name || "Product"),
          sizeLabel: sizeLabel.trim(),
          quantity: Number(item.qty_ordered || 1),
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
      fulfillmentStatus: o.status ? String(o.status) : null,
    };
  }

  /**
   * Normalizes a Magento Credit Memo / Refund record.
   */
  normalizeReturn(raw: unknown): NormalizedExternalReturn {
    const c = (raw && typeof raw === "object" ? raw : {}) as Record<string, unknown>;

    const externalReturnId = String(c.entity_id || c.id || "");
    const externalOrderId = String(c.order_id || "");
    const processedAt = String(c.created_at || new Date().toISOString());

    const comments = Array.isArray(c.comments)
      ? c.comments.map((cm: Record<string, unknown>) => String(cm.comment || "")).join(" ")
      : "";

    const rawItems = Array.isArray(c.items) ? c.items : [];
    const items: NormalizedExternalReturnItem[] = rawItems.map((item: Record<string, unknown>) => {
      return {
        externalLineItemId: String(item.entity_id || item.order_item_id || ""),
        externalProductId: String(item.product_id || ""),
        sizeLabel: "Standard",
        quantity: Number(item.qty || 1),
        note: comments,
      };
    });

    const isExchange = comments.toLowerCase().includes("exchange");
    let reason = "Customer Return";
    if (comments.toLowerCase().includes("small") || comments.toLowerCase().includes("tight")) {
      reason = "Item Too Small / Tight";
    } else if (comments.toLowerCase().includes("large") || comments.toLowerCase().includes("loose")) {
      reason = "Item Too Large / Loose";
    }

    return {
      externalReturnId,
      externalOrderId,
      externalCustomerId: c.customer_id ? String(c.customer_id) : null,
      items,
      reason,
      isExchange,
      processedAt,
    };
  }
}

export const magentoAdapter = new MagentoAdapter();
