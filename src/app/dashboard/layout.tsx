import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/clerk";
import { signOutAction } from "@/app/actions/auth";
import { DashboardSidebar } from "@/components/dashboard/DashboardSidebar";
import { LogOut, AlertCircle } from "lucide-react";

export const metadata = {
  title: "Dashboard",
};

export default async function DashboardLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
      process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
      !supabaseUrl.includes("placeholder")
  );

  const authUser = await getCurrentUser();
  let user = null;
  let profile: { full_name?: string | null; username?: string | null; onboarding_completed?: boolean } | null =
    authUser?.profile ?? null;

  if (!authUser && isConfigured) {
    const supabase = await createClient();
    const {
      data: { user: supaUser },
    } = await supabase.auth.getUser();

    if (!supaUser) {
      redirect("/login?redirect_to=/dashboard");
    }

    user = supaUser;

    const { data: userProfile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", supaUser.id)
      .single();

    profile = userProfile;

    if (profile && !profile.onboarding_completed) {
      redirect("/onboarding");
    }
  }

  const displayName =
    authUser?.fullName ||
    profile?.full_name ||
    profile?.username ||
    user?.user_metadata?.full_name ||
    user?.email?.split("@")[0] ||
    "Shopper";
  const userInitial = displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      {/* Compact Top Workspace Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/95 backdrop-blur-sm border-b border-[#E8E3D9]">
        <div className="px-4 sm:px-6 lg:px-8 h-14 flex items-center justify-between">
          <Link href="/" className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-sm bg-[#141413] flex items-center justify-center text-[#FAF8F5] font-serif font-bold text-sm">
              F
            </div>
            <span className="font-serif text-base tracking-[0.22em] font-bold text-[#141413] uppercase">
              FITLY
            </span>
          </Link>

          <div className="flex items-center gap-3">
            <Link
              href="/dashboard/settings"
              className="flex items-center gap-2 bg-white px-3 py-1 rounded-md border border-[#E8E3D9] hover:border-[#141413] transition-colors"
            >
              <div className="w-5 h-5 rounded-sm bg-[#141413] text-white flex items-center justify-center text-[11px] font-bold font-serif">
                {userInitial}
              </div>
              <span className="text-xs font-medium text-[#141413] hidden sm:inline">
                {displayName}
              </span>
            </Link>

            <form action={signOutAction}>
              <button
                type="submit"
                className="px-2.5 py-1.5 text-xs font-medium text-[#78716C] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/60 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
                title="Sign out of your account"
              >
                <LogOut className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Sign Out</span>
              </button>
            </form>
          </div>
        </div>
      </header>

      {/* Preview Mode Notice */}
      {!isConfigured && (
        <div className="bg-[#FEF3C7] border-b border-[#FDE68A] py-2 px-4 text-xs text-[#92400E] text-center flex items-center justify-center gap-2">
          <AlertCircle className="w-3.5 h-3.5 shrink-0" />
          <span>
            <strong>Preview Mode:</strong> Database auth is not configured in <code>.env.local</code>. Running with demonstration profile data.
          </span>
        </div>
      )}

      {/* Workspace Body: Sidebar + Content */}
      <div className="flex-1 flex flex-col lg:flex-row">
        <DashboardSidebar />
        <main className="flex-1 min-w-0 px-4 sm:px-8 py-8 max-w-6xl">{children}</main>
      </div>
    </div>
  );
}
