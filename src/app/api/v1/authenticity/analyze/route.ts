import { NextRequest, NextResponse } from "next/server";
import { analyzeProductAuthenticityAction } from "@/app/actions/authenticityActions";
import { rateLimiter } from "@/lib/security/rateLimiter";

export async function POST(req: NextRequest) {
  const ip = req.headers.get("x-forwarded-for") || "local";
  const rate = await rateLimiter.check(`authenticity:${ip}`);
  if (!rate.isAllowed) {
    return NextResponse.json({ error: "Rate limit exceeded" }, { status: 429 });
  }

  try {
    const body = (await req.json()) as {
      url?: string;
      manual?: Record<string, unknown>;
      skipNetworkFetch?: boolean;
    };
    if (!body?.url || typeof body.url !== "string") {
      return NextResponse.json({ error: "Product URL is required." }, { status: 400 });
    }

    const res = await analyzeProductAuthenticityAction({
      url: body.url,
      manual: body.manual as never,
      skipNetworkFetch: Boolean(body.skipNetworkFetch),
    });

    if (!res.success) {
      return NextResponse.json({ error: res.error }, { status: 400 });
    }

    return NextResponse.json({ report: res.report }, { status: 200 });
  } catch {
    return NextResponse.json({ error: "Invalid request payload." }, { status: 400 });
  }
}
