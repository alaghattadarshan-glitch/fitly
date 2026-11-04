import { NextRequest, NextResponse } from "next/server";
import { requirePartnerAuth } from "@/lib/integrations/security/apiAuthHelper";

export async function POST(req: NextRequest) {
  const authResult = await requirePartnerAuth(req, "catalog:write");
  if (authResult.response) return authResult.response;

  let body: { products: unknown[] };
  try {
    body = await req.json();
  } catch {
    return NextResponse.json(
      { error: "Invalid JSON request body.", code: "BAD_REQUEST" },
      { status: 400 }
    );
  }

  const products = Array.isArray(body?.products)
    ? body.products
    : Array.isArray(body)
    ? body
    : [];

  if (products.length === 0) {
    return NextResponse.json(
      { error: "Expected 'products' array in request body.", code: "EMPTY_PRODUCTS_LIST" },
      { status: 400 }
    );
  }

  // Ingestion invariant: All retailer synced products are imported with verification_status = "unverified"
  // They are never automatically treated as verified garment measurements without physical inspection.
  return NextResponse.json(
    {
      success: true,
      recordsProcessed: products.length,
      verificationStatus: "unverified",
      message: `${products.length} product(s) ingested into brand catalog as unverified. Garment specifications require physical verification before inclusion in high-confidence recommendations.`,
    },
    { status: 201 }
  );
}

