import { createClient } from "@/lib/supabase/server";

export interface AdminAuthResult {
  isAdmin: boolean;
  userId: string | null;
  error?: string;
  isDemo?: boolean;
}

/**
 * Server-side verification of administrator credentials.
 * Queries public.user_roles for explicit 'admin' role.
 * Never trusts client-side flags or cookies.
 */
export async function verifyAdminAccess(): Promise<AdminAuthResult> {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  if (!isConfigured) {
    // Demonstration fallback for local review without Supabase credentials
    return {
      isAdmin: true,
      userId: "demo-admin-uuid",
      isDemo: true,
    };
  }

  try {
    const supabase = await createClient();
    const {
      data: { user },
      error: userError,
    } = await supabase.auth.getUser();

    if (userError || !user) {
      return {
        isAdmin: false,
        userId: null,
        error: "Unauthenticated: Please log in with administrator credentials.",
      };
    }

    // Secure database role check
    const { data: roleRow, error: roleError } = await supabase
      .from("user_roles")
      .select("role")
      .eq("user_id", user.id)
      .eq("role", "admin")
      .maybeSingle();

    if (roleError || !roleRow) {
      return {
        isAdmin: false,
        userId: user.id,
        error: "Forbidden: You do not possess administrator rights to access this resource.",
      };
    }

    return {
      isAdmin: true,
      userId: user.id,
    };
  } catch (err: unknown) {
    const message = err instanceof Error ? err.message : "Internal authentication error";
    return {
      isAdmin: false,
      userId: null,
      error: message,
    };
  }
}
