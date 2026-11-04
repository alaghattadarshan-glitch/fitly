import { NextRequest, NextResponse } from "next/server";
import { verifyPartnerWebhookHmac } from "@/lib/integrations/security/webhookVerifier";
import { processIntegrationEvent } from "@/lib/integrations/sync/eventProcessor";
import { IntegrationEventType } from "@/types";

export async function POST(
  req: NextRequest,
  context: { params: Promise<{ provider: string }> }
) {
  const { provider } = await context.params;
  const rawBody = await req.text();
  const signature = req.headers.get("x-signature") || req.headers.get("x-partner-signature");
  const eventHeader = req.headers.get("x-event-type") || "purchase";
  const timestamp = req.headers.get("x-timestamp");
  const secret = process.env.PARTNER_WEBHOOK_SECRET || "default_partner_webhook_secret";

  if (signature) {
    const verification = verifyPartnerWebhookHmac(rawBody, signature, secret, "sha256", "hex", timestamp);
    if (!verification.isValid) {
      return NextResponse.json(
        { error: verification.reason || "Unauthorized. Invalid partner webhook signature." },
        { status: 401 }
      );
    }
  }

  let payload: Record<string, unknown> = {};
  try {
    payload = JSON.parse(rawBody);
  } catch {
    payload = { raw: rawBody };
  }

  const externalId = String(payload.id || payload.eventId || `partner-${Date.now()}`);

  const result = await processIntegrationEvent({
    brandAccountId: `brand-account-${provider}`,
    provider,
    eventType: (eventHeader as IntegrationEventType) || "purchase",
    externalEventId: externalId,
    payload,
  });

  return NextResponse.json({
    received: true,
    provider,
    eventId: result.eventId,
    isDuplicate: result.isDuplicate,
  });
}

