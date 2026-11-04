import { NextResponse } from "next/server";
import { isNeonConfigured, query } from "@/lib/db/client";
import { createClient } from "@/lib/supabase/server";
import { getEnvConfig } from "@/lib/env";

export async function GET() {
  const config = getEnvConfig();
  const activeBackend = config.USE_SUPABASE_BACKEND ? "supabase" : "neon";

  let dbReady = true;
  if (config.USE_SUPABASE_BACKEND) {
    try {
      const supabase = await createClient();
      const { error } = await supabase.from("brands").select("id").limit(1);
      dbReady = !error;
    } catch {
      dbReady = false;
    }
  } else {
    if (isNeonConfigured()) {
      try {
        await query("SELECT 1 as ping");
        dbReady = true;
      } catch {
        dbReady = false;
      }
    } else {
      // In development or unit testing, unconfigured Neon allows fallback
      dbReady = config.NODE_ENV !== "production";
    }
  }

  const payload = {
    ready: dbReady,
    timestamp: new Date().toISOString(),
    backend: activeBackend,
    databaseStatus: dbReady ? "ready" : "not_ready",
  };

  return NextResponse.json(payload, { status: dbReady ? 200 : 503 });
}

