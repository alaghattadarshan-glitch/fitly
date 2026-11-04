import { NextRequest, NextResponse } from "next/server";
import { verifyShopifyWebhook } from "@/lib/integrations/security/webhookVerifier";
import { processIntegrationEvent } from "@/lib/integrations/sync/eventProcessor";
import { IntegrationEventType } from "@/types";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const signature = req.headers.get("x-shopify-hmac-sha256");
  const topic = req.headers.get("x-shopify-topic") || "orders/create";
  const shopDomain = req.headers.get("x-shopify-shop-domain") || "unknown.myshopify.com";
  const webhookId = req.headers.get("x-shopify-webhook-id") || `shopify-wh-${Date.now()}`;
  const timestamp = req.headers.get("x-shopify-triggered-at");

  const secret = process.env.SHOPIFY_WEBHOOK_SECRET || "default_shopify_webhook_secret_key";

  // Validate HMAC
  const verification = verifyShopifyWebhook(rawBody, signature, secret, timestamp);
  if (!verification.isValid) {
    return NextResponse.json(
      { error: verification.reason || "Unauthorized. Invalid Shopify HMAC signature." },
      { status: 401 }
    );
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(rawBody);
  } catch {
    payload = { raw: rawBody };
  }

  // Map Shopify topic to FITLY event type
  let eventType: IntegrationEventType = "purchase";
  if (topic.includes("refund")) {
    eventType = "return";
  } else if (topic.includes("fulfillment")) {
    eventType = "fulfillment";
  } else if (topic.includes("product")) {
    eventType = "product_updated";
  } else if (topic.includes("app/uninstalled")) {
    eventType = "app_uninstalled";
  }

  const externalId = String(payload.id || webhookId);

  const result = await processIntegrationEvent({
    brandAccountId: "brand-account-shopify",
    provider: "shopify",
    eventType,
    externalEventId: externalId,
    idempotencyKey: `shopify:${shopDomain}:${topic}:${externalId}`,
    payload: {
      shopDomain,
      topic,
      data: payload,
    },
  });

  return NextResponse.json({
    received: true,
    eventId: result.eventId,
    isDuplicate: result.isDuplicate,
  });
}

