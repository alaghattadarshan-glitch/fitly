import { createBrowserClient } from "@supabase/ssr";
import { Database } from "./types";

export function isSupabaseConfigured(): boolean {
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const key = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  return Boolean(
    url &&
    key &&
    !url.includes("placeholder") &&
    !url.includes("your-project-id") &&
    !key.includes("your-anon-key")
  );
}

export function createClient() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (
    !supabaseUrl ||
    !supabaseAnonKey ||
    supabaseUrl.includes("placeholder") ||
    supabaseUrl.includes("your-project-id")
  ) {
    if (process.env.NODE_ENV !== "production") {
      // In development, log a clean diagnostic message once
      console.info(
        "[FITLY Supabase] Environment variables NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY are not configured yet. See .env.example."
      );
    }
    // Return a dummy/mock-safe client structure or initialize with fallbacks to avoid throwing during SSR build
    return createBrowserClient<Database>(
      "https://placeholder-fitly.supabase.co",
      "eyJhbGciOiJIUzI1NiIsInR5cCI6IkpXVCJ9.placeholder"
    );
  }

  return createBrowserClient<Database>(supabaseUrl, supabaseAnonKey);
}
