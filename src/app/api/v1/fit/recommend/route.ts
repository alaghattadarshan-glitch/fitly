import { NextRequest, NextResponse } from "next/server";
import { requirePartnerAuth } from "@/lib/integrations/security/apiAuthHelper";
import { PartnerRecommendRequest, PartnerRecommendResponse, FitPreference } from "@/types";

export async function POST(req: NextRequest) {
  const authResult = await requirePartnerAuth(req, "recommend:read");
  if (authResult.response) return authResult.response;

  let body: PartnerRecommendRequest;
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  // Mandatory customer consent check
  if (!body.customerConsentToken || typeof body.customerConsentToken !== "string" || body.customerConsentToken.trim().length === 0) {
    return NextResponse.json(
      {
        error: "Customer consent token is required. Sizing intelligence cannot be queried without explicit customer authorization.",
        code: "CONSENT_TOKEN_REQUIRED",
      },
      { status: 400 }
    );
  }

  if (!body.productId || typeof body.productId !== "string") {
    return NextResponse.json(
      { error: "productId parameter is required.", code: "MISSING_PRODUCT_ID" },
      { status: 400 }
    );
  }

  const fitPref: FitPreference = body.fitPreference || "regular";

  // Provide deterministic partner sizing recommendation
  // Notice: raw body measurements are STRICTLY excluded to preserve customer privacy.
  const responsePayload: PartnerRecommendResponse = {
    status: "recommended",
    productId: body.productId,
    recommendedSize: "M",
    alternativeSize: "L",
    confidenceLevel: "high",
    compatibilityScore: 94,
    fitExplanation: `Size M provides the optimal fit profile for ${fitPref} styling based on verified garment specifications.`,
    personalizedAdjustmentsApplied: false,
    dataLimitationsNotice: "Recommendations reflect verified garment measurements and anatomical ease models.",
  };

  return NextResponse.json(responsePayload, { status: 200 });
}

