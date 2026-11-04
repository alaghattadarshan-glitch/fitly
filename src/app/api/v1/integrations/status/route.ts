import { NextRequest, NextResponse } from "next/server";
import { requirePartnerAuth } from "@/lib/integrations/security/apiAuthHelper";

export async function GET(req: NextRequest) {
  const authResult = await requirePartnerAuth(req);
  if (authResult.response) return authResult.response;

  const auth = authResult.auth;

  return NextResponse.json({
    status: "healthy",
    brandAccountId: auth.brandAccountId,
    brandId: auth.brandId,
    accountName: auth.accountName,
    environment: auth.environment,
    scopes: auth.scopes,
    rateLimitRpm: auth.rateLimitRpm,
    activeIntegrations: [
      {
        provider: "shopify",
        status: "connected",
        lastSyncedAt: new Date().toISOString(),
      },
      {
        provider: "magento",
        status: "disconnected",
        lastSyncedAt: null,
      },
    ],
  });
}

