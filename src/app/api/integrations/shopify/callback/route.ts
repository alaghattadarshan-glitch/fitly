import { NextRequest, NextResponse } from "next/server";
import { shopifyOAuth } from "@/lib/integrations/shopify/shopifyOAuth";
import { logger } from "@/lib/observability/logger";

export async function GET(req: NextRequest) {
  const { searchParams } = new URL(req.url);
  const shop = searchParams.get("shop");
  const code = searchParams.get("code");
  const state = searchParams.get("state");
  const hmac = searchParams.get("hmac");

  const savedState = req.cookies.get("fitly_shopify_oauth_state")?.value;
  const brandId = req.cookies.get("fitly_shopify_brand_id")?.value;

  if (!shop || !code || !state) {
    logger.error("Shopify OAuth callback missing required query params", { shop, hasCode: !!code, hasState: !!state });
    return NextResponse.redirect(
      new URL("/brand-portal/integrations/shopify?error=missing_parameters", req.url)
    );
  }

  // 1. Verify CSRF State
  if (!savedState || savedState !== state) {
    logger.error("Shopify OAuth state mismatch (potential CSRF)", { shop });
    return NextResponse.redirect(
      new URL("/brand-portal/integrations/shopify?error=invalid_state", req.url)
    );
  }

  // 2. Verify Query HMAC if present
  if (hmac) {
    const queryObj: Record<string, string> = {};
    searchParams.forEach((val, key) => {
      queryObj[key] = val;
    });

    const isAuthentic = shopifyOAuth.verifyCallbackHmac(queryObj);
    if (!isAuthentic) {
      logger.error("Shopify OAuth callback HMAC verification failed", { shop });
      return NextResponse.redirect(
        new URL("/brand-portal/integrations/shopify?error=invalid_hmac", req.url)
      );
    }
  }

  // 3. Exchange Code for Access Token
  try {
    const tokenResponse = await shopifyOAuth.exchangeCodeForToken(shop, code);
    logger.info("Shopify store successfully connected for pilot merchant", {
      shop,
      brandId: brandId || "unassigned",
      scope: tokenResponse.scope,
    });

    const redirectUrl = new URL("/brand-portal/integrations/shopify", req.url);
    redirectUrl.searchParams.set("connected", "true");
    redirectUrl.searchParams.set("shop", shop);

    const response = NextResponse.redirect(redirectUrl);
    response.cookies.delete("fitly_shopify_oauth_state");
    response.cookies.delete("fitly_shopify_brand_id");
    return response;
  } catch (err) {
    logger.error("Failed to complete Shopify OAuth handshake", err);
    return NextResponse.redirect(
      new URL("/brand-portal/integrations/shopify?error=token_exchange_failed", req.url)
    );
  }
}

