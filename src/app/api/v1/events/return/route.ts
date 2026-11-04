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

  const returnId = String(body.returnId || body.id || "");
  if (!returnId) {
    return NextResponse.json(
      { error: "Missing required field 'returnId'.", code: "MISSING_RETURN_ID" },
      { status: 400 }
    );
  }

  const idempotencyKey = (req.headers.get("idempotency-key") || body.idempotencyKey || undefined) as string | undefined;

  const result = await processIntegrationEvent({
    brandAccountId: auth.brandAccountId,
    provider: (body.provider as string) || "custom_api",
    eventType: "return",
    externalEventId: returnId,
    idempotencyKey,
    payload: body,
  });

  return NextResponse.json(
    {
      success: result.success,
      eventId: result.eventId,
      isDuplicate: result.isDuplicate,
      status: result.status,
      message: result.message || "Return event recorded and queued for fit analytics updating.",
    },
    { status: result.isDuplicate ? 200 : 201 }
  );
}

