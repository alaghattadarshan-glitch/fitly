import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { Database } from "./types";
import { isSafeRedirectPath } from "../utils";
import { authRateLimiter } from "../security/rateLimiter";

export async function updateSession(request: NextRequest) {
  let supabaseResponse = NextResponse.next({
    request,
  });

  // Apply baseline security headers
  supabaseResponse.headers.set("X-Content-Type-Options", "nosniff");
  supabaseResponse.headers.set("X-Frame-Options", "DENY");
  supabaseResponse.headers.set("Referrer-Policy", "strict-origin-when-cross-origin");

  const pathname = request.nextUrl.pathname;

  // Rate limiting for auth routes to prevent brute-force credential stuffing
  if (pathname === "/login" || pathname === "/signup") {
    const ip = request.headers.get("x-forwarded-for") || request.headers.get("x-real-ip") || "anonymous_ip";
    const rl = authRateLimiter.check(`auth:${ip}`, 60);
    if (!rl.isAllowed) {
      return new NextResponse(
        JSON.stringify({
          error: "Too many authentication attempts. Please try again later.",
          retryAfter: rl.retryAfterSeconds,
        }),
        {
          status: 429,
          headers: {
            "Content-Type": "application/json",
            "Retry-After": String(rl.retryAfterSeconds),
            "X-RateLimit-Limit": String(rl.limit),
            "X-RateLimit-Remaining": "0",
            "X-RateLimit-Reset": String(rl.resetAt),
          },
        }
      );
    }
  }

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const supabaseAnonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  const isConfigured = Boolean(
    supabaseUrl &&
    supabaseAnonKey &&
    !supabaseUrl.includes("placeholder")
  );

  const isProtectedPath =
    pathname.startsWith("/dashboard") ||
    pathname.startsWith("/onboarding") ||
    pathname.startsWith("/admin");
  const isAuthPath = pathname === "/login" || pathname === "/signup";

  const isClerk = Boolean(
    process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY &&
    process.env.CLERK_SECRET_KEY &&
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.includes("placeholder") &&
    !process.env.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY.includes("your-")
  );

  if (isClerk) {
    const hasClerkSession = Boolean(
      request.cookies.get("__session")?.value ||
      request.cookies.get("__clerk_db_jwt")?.value
    );

    if (!hasClerkSession && isProtectedPath) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/login";
      const fullOriginal = request.nextUrl.pathname + request.nextUrl.search;
      if (isSafeRedirectPath(fullOriginal)) {
        redirectUrl.searchParams.set("redirect_to", fullOriginal);
      }
      return NextResponse.redirect(redirectUrl);
    }

    if (hasClerkSession && isAuthPath) {
      const redirectUrl = request.nextUrl.clone();
      redirectUrl.pathname = "/dashboard";
      return NextResponse.redirect(redirectUrl);
    }

    supabaseResponse.headers.set("x-auth-provider", "clerk");
    return supabaseResponse;
  }

  if (!isConfigured) {
    // If neither Clerk nor Supabase is configured, do not throw or enter a redirect loop.
    // Allow navigation but pass an advisory header.
    supabaseResponse.headers.set("x-supabase-configured", "false");
    return supabaseResponse;
  }

  const supabase = createServerClient<Database>(
    supabaseUrl!,
    supabaseAnonKey!,
    {
      cookies: {
        getAll() {
          return request.cookies.getAll();
        },
        setAll(cookiesToSet) {
          cookiesToSet.forEach(({ name, value }) =>
            request.cookies.set(name, value)
          );
          supabaseResponse = NextResponse.next({
            request,
          });
          cookiesToSet.forEach(({ name, value, options }) =>
            supabaseResponse.cookies.set(name, value, options)
          );
        },
      },
    }
  );

  // Authenticate user with Supabase server
  const {
    data: { user },
  } = await supabase.auth.getUser();

  // 1. Unauthenticated user trying to access protected routes
  if (!user && isProtectedPath) {
    const redirectUrl = request.nextUrl.clone();
    redirectUrl.pathname = "/login";
    const fullOriginal = request.nextUrl.pathname + request.nextUrl.search;
    if (isSafeRedirectPath(fullOriginal)) {
      redirectUrl.searchParams.set("redirect_to", fullOriginal);
    }
    return NextResponse.redirect(redirectUrl);
  }

  // 2. Authenticated user trying to access login/signup
  if (user && isAuthPath) {
    const redirectUrl = request.nextUrl.clone();
    const queryRedirect = request.nextUrl.searchParams.get("redirect_to");
    if (queryRedirect && isSafeRedirectPath(queryRedirect)) {
      redirectUrl.pathname = queryRedirect;
      redirectUrl.search = "";
    } else {
      redirectUrl.pathname = "/dashboard";
      redirectUrl.search = "";
    }
    return NextResponse.redirect(redirectUrl);
  }

  return supabaseResponse;
}
