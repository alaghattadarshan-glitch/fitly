import { NextResponse } from "next/server";
import { isNeonConfigured, query } from "@/lib/db/client";
import { createClient } from "@/lib/supabase/server";
import { getEnvConfig } from "@/lib/env";

export async function GET() {
  const config = getEnvConfig();
  const uptimeSeconds = Math.floor(process.uptime ? process.uptime() : 0);
  const memoryUsage = process.memoryUsage ? process.memoryUsage() : null;

  let dbStatus = "unconfigured_fallback";
  const activeBackend = config.USE_SUPABASE_BACKEND ? "supabase" : "neon";

  if (config.USE_SUPABASE_BACKEND) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.from("brands").select("id").limit(1);
      dbStatus = error ? "degraded" : "connected";
    } catch {
      dbStatus = "fallback_mock";
    }
  } else {
    if (isNeonConfigured()) {
      try {
        await query("SELECT 1 as ping");
        dbStatus = "connected";
      } catch {
        dbStatus = "degraded";
      }
    } else {
      dbStatus = "unconfigured_fallback";
    }
  }

  const clerkConfigured = Boolean(
    config.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    config.CLERK_SECRET_KEY &&
    !config.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.includes("your-")
  );

  const redisConfigured = Boolean(
    config.UPSTASH_REDIS_REST_URL &&
    config.UPSTASH_REDIS_REST_TOKEN &&
    !config.UPSTASH_REDIS_REST_URL.includes("your-")
  );

  const payload = {
    status: dbStatus === "degraded" ? "degraded" : "healthy",
    timestamp: new Date().toISOString(),
    version: process.env.npm_package_version || "1.0.0",
    environment: config.NEXT_PUBLIC_ENVIRONMENT || config.NODE_ENV,
    activeBackend,
    uptimeSeconds,
    checks: {
      database: {
        provider: activeBackend,
        status: dbStatus,
      },
      auth: {
        provider: "clerk",
        configured: clerkConfigured,
      },
      rateLimiter: {
        provider: redisConfigured ? "upstash_redis" : "memory_fallback",
        configured: redisConfigured,
      },
      memory: memoryUsage
        ? {
            rssMb: Math.round(memoryUsage.rss / (1024 * 1024)),
            heapUsedMb: Math.round(memoryUsage.heapUsed / (1024 * 1024)),
          }
        : null,
    },
  };

  const httpStatus = payload.status === "healthy" || payload.status === "degraded" ? 200 : 503;
  return NextResponse.json(payload, { status: httpStatus });
}

