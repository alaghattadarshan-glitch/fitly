import { NextRequest, NextResponse } from "next/server";
import { requirePartnerAuth } from "@/lib/integrations/security/apiAuthHelper";
import { processIntegrationEvent } from "@/lib/integrations/sync/eventProcessor";

export async function POST(req: NextRequest) {
  const authResult = await requirePartnerAuth(req, "events:write");
  if (authResult.response) return authResult.response;

  const auth = authResult.auth;

  let body: Record<string, unknown>;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  const fulfillmentId = String(body.fulfillmentId || body.id || body.orderId || "");
  if (!fulfillmentId) {
    return NextResponse.json(
      { error: "Missing required field 'fulfillmentId' or 'orderId'.", code: "MISSING_ID" },
      { status: 400 }
    );
  }

  const idempotencyKey = (req.headers.get("idempotency-key") || body.idempotencyKey || undefined) as string | undefined;

  const result = await processIntegrationEvent({
    brandAccountId: auth.brandAccountId,
    provider: (body.provider as string) || "custom_api",
    eventType: "fulfillment",
    externalEventId: fulfillmentId,
    idempotencyKey,
    payload: body,
  });

  return NextResponse.json(
    {
      success: result.success,
      eventId: result.eventId,
      isDuplicate: result.isDuplicate,
      status: result.status,
      message: result.message || "Fulfillment event processed successfully.",
    },
    { status: result.isDuplicate ? 200 : 201 }
  );
}

