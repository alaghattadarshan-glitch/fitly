import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { signOutAction } from "@/app/actions/auth";
import {
  LayoutDashboard,
  Settings,
  LogOut,
  AlertCircle,
  Ruler,
  Link2,
  MessageSquareQuote,
  Sliders,
} from "lucide-react";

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

  let user = null;
  let profile = null;

  if (isConfigured) {
    const supabase = await createClient();
    const {
      data: { user: authUser },
    } = await supabase.auth.getUser();

    if (!authUser) {
      redirect("/login?redirect_to=/dashboard");
    }

    user = authUser;

    const { data: userProfile } = await supabase
      .from("profiles")
      .select("*")
      .eq("id", authUser.id)
      .single();

    profile = userProfile;

    // Check if onboarding is completed
    if (profile && !profile.onboarding_completed) {
      redirect("/onboarding");
    }
  }

  const displayName = profile?.full_name || user?.user_metadata?.full_name || user?.email?.split("@")[0] || "Shopper";
  const userInitial = displayName.charAt(0).toUpperCase();

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      {/* Top Authenticated Dashboard Bar */}
      <header className="sticky top-0 z-40 bg-[#FAF8F5]/90 backdrop-blur-md border-b border-[#E8E3D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Brand & Section */}
            <div className="flex items-center gap-6">
              <Link href="/dashboard" className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-sm bg-[#141413] flex items-center justify-center text-[#FAF8F5] font-serif font-bold text-sm">
                  F
                </div>
                <span className="font-serif text-lg tracking-[0.2em] font-bold text-[#141413] uppercase">
                  FITLY
                </span>
              </Link>

              {/* Navigation links */}
              <nav className="hidden sm:flex items-center gap-1 bg-[#EFECE5] p-1 rounded-lg border border-[#E2DDD1]">
                <Link
                  href="/dashboard"
                  className="px-3 py-1 text-xs font-semibold rounded-md text-[#66615A] hover:text-[#141413] hover:bg-white transition-all flex items-center gap-1.5"
                >
                  <LayoutDashboard className="w-3.5 h-3.5" />
                  <span>Overview</span>
                </Link>
                <Link
                  href="/dashboard/body-profile"
                  className="px-3 py-1 text-xs font-semibold rounded-md text-[#141413] hover:bg-white transition-all flex items-center gap-1.5"
                >
                  <span className="w-1.5 h-1.5 rounded-full bg-[#967046]" />
                  <span>Body Profile</span>
                </Link>
                <Link
                  href="/dashboard/recommendations"
                  className="px-3 py-1 text-xs font-semibold rounded-md text-[#66615A] hover:text-[#141413] hover:bg-white transition-all flex items-center gap-1.5"
                >
                  <Ruler className="w-3.5 h-3.5" />
                  <span>Recommendations</span>
                </Link>
                <Link
                  href="/dashboard/product-search-history"
                  className="px-3 py-1 text-xs font-semibold rounded-md text-[#66615A] hover:text-[#141413] hover:bg-white transition-all flex items-center gap-1.5"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>Link History</span>
                </Link>
                <Link
                  href="/dashboard/fit-feedback"
                  className="px-3 py-1 text-xs font-semibold rounded-md text-[#66615A] hover:text-[#141413] hover:bg-white transition-all flex items-center gap-1.5"
                >
                  <MessageSquareQuote className="w-3.5 h-3.5" />
                  <span>Fit Feedback</span>
                </Link>
                <Link
                  href="/dashboard/fit-insights"
                  className="px-3 py-1 text-xs font-semibold rounded-md text-[#66615A] hover:text-[#141413] hover:bg-white transition-all flex items-center gap-1.5"
                >
                  <Sliders className="w-3.5 h-3.5" />
                  <span>Fit Insights</span>
                </Link>
                <Link
                  href="/dashboard/settings"
                  className="px-3 py-1 text-xs font-semibold rounded-md text-[#66615A] hover:text-[#141413] hover:bg-white transition-all flex items-center gap-1.5"
                >
                  <Settings className="w-3.5 h-3.5" />
                  <span>Settings</span>
                </Link>
              </nav>
            </div>

            {/* Right: User Greeting & Sign Out */}
            <div className="flex items-center gap-3">
              <Link
                href="/dashboard/settings"
                className="flex items-center gap-2 bg-white px-3 py-1.5 rounded-full border border-[#E8E3D9] hover:border-[#141413] transition-colors"
              >
                <div className="w-6 h-6 rounded-full bg-[#141413] text-white flex items-center justify-center text-xs font-bold font-serif">
                  {userInitial}
                </div>
                <span className="text-xs font-medium text-[#141413] hidden sm:inline">
                  {displayName}
                </span>
              </Link>

              <form action={signOutAction}>
                <button
                  type="submit"
                  className="px-3 py-1.5 text-xs font-medium text-[#78716C] hover:text-[#B91C1C] hover:bg-[#FEE2E2]/60 rounded-md transition-colors flex items-center gap-1.5 cursor-pointer"
                  title="Sign out of your account"
                >
                  <LogOut className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Sign Out</span>
                </button>
              </form>
            </div>
          </div>
        </div>
      </header>

      {/* Supabase Unconfigured Banner */}
      {!isConfigured && (
        <div className="bg-[#FEF3C7] border-b border-[#FDE68A] py-2.5 px-4 text-xs text-[#92400E] text-center flex items-center justify-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>
            <strong>Stage 2 Preview Mode:</strong> Supabase credentials not found in `.env.local`. Running in architectural demonstration mode without live database persistence.
          </span>
        </div>
      )}

      {/* Main Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8 sm:py-12">
        {children}
      </main>
    </div>
  );
}
