import { NextRequest, NextResponse } from "next/server";
import { shopifyOAuth } from "@/lib/integrations/shopify/shopifyOAuth";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const shop = searchParams.get("shop");
  const brandId = searchParams.get("brand_id");

  if (!shop) {
    return NextResponse.json(
      { error: "Missing required query parameter: 'shop' (e.g. your-brand.myshopify.com)" },
      { status: 400 }
    );
  }

  if (!shopifyOAuth.isValidShopDomain(shop)) {
    return NextResponse.json(
      { error: "Invalid shop domain. Expected format: store-name.myshopify.com" },
      { status: 400 }
    );
  }

  const stateNonce = shopifyOAuth.generateStateNonce();
  const authUrl = shopifyOAuth.buildAuthorizationUrl(shop, stateNonce);

  // Set HTTP-only cookie containing state and brandId for CSRF validation upon callback
  const response = NextResponse.redirect(authUrl);
  response.cookies.set("fitly_shopify_oauth_state", stateNonce, {
    httpOnly: true,
    secure: process.env.NODE_ENV === "production",
    sameSite: "lax",
    maxAge: 60 * 10, // 10 minutes
    path: "/",
  });

  if (brandId) {
    response.cookies.set("fitly_shopify_brand_id", brandId, {
      httpOnly: true,
      secure: process.env.NODE_ENV === "production",
      sameSite: "lax",
      maxAge: 60 * 10,
      path: "/",
    });
  }

  return response;
}

