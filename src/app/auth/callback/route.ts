import { createClient } from "@/lib/supabase/server";
import { isSafeRedirectPath } from "@/lib/utils";
import { NextResponse } from "next/server";

export async function GET(request: Request) {
  const { searchParams, origin } = new URL(request.url);
  const code = searchParams.get("code");
  const next = searchParams.get("next") || "/dashboard";

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);

    if (!error) {
      // Determine if onboarding is complete
      const {
        data: { user },
      } = await supabase.auth.getUser();

      if (user) {
        const { data: profile } = await supabase
          .from("profiles")
          .select("onboarding_completed")
          .eq("id", user.id)
          .single();

        if (profile && !profile.onboarding_completed && !next.startsWith("/reset-password")) {
          return NextResponse.redirect(`${origin}/onboarding`);
        }
      }

      const safeDestination = isSafeRedirectPath(next) ? next : "/dashboard";
      return NextResponse.redirect(`${origin}${safeDestination}`);
    }
  }

  // Return user to login with error
  return NextResponse.redirect(`${origin}/login?error=auth_callback_failed`);
}
