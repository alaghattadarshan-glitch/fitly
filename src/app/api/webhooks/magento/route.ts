import { NextRequest, NextResponse } from "next/server";
import { verifyMagentoWebhook } from "@/lib/integrations/security/webhookVerifier";
import { processIntegrationEvent } from "@/lib/integrations/sync/eventProcessor";
import { IntegrationEventType } from "@/types";

export async function POST(req: NextRequest) {
  const rawBody = await req.text();
  const authHeader = req.headers.get("authorization");
  const signature = req.headers.get("x-magento-signature");
  const eventHeader = req.headers.get("x-magento-event") || "sales_order_place_after";
  const secret = process.env.MAGENTO_WEBHOOK_SECRET || "default_magento_secret_token";

  const verification = verifyMagentoWebhook(authHeader, secret, signature, rawBody);
  if (!verification.isValid) {
    return NextResponse.json(
      { error: verification.reason || "Unauthorized. Invalid Magento credentials or signature." },
      { status: 401 }
    );
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(rawBody);
  } catch {
    payload = { raw: rawBody };
  }

  let eventType: IntegrationEventType = "purchase";
  if (eventHeader.includes("creditmemo") || eventHeader.includes("refund")) {
    eventType = "return";
  } else if (eventHeader.includes("shipment")) {
    eventType = "fulfillment";
  } else if (eventHeader.includes("product")) {
    eventType = "product_updated";
  }

  const externalId = String(payload.entity_id || payload.id || `magento-${Date.now()}`);

  const result = await processIntegrationEvent({
    brandAccountId: "brand-account-magento",
    provider: "magento",
    eventType,
    externalEventId: externalId,
    payload,
  });

  return NextResponse.json({
    received: true,
    eventId: result.eventId,
    isDuplicate: result.isDuplicate,
  });
}

