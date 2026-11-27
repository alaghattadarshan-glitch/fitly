import React from "react";
import Link from "next/link";
import { getBrandPortalAccessAction } from "@/app/actions/brandAnalyticsActions";
import {
  LayoutDashboard,
  Shirt,
  Layers,
  RotateCcw,
  FileSpreadsheet,
  Settings,
  ShieldCheck,
  Building2,
  ArrowLeft,
  Lock,
  Network,
  Compass,
  Sparkles,
} from "lucide-react";

export const metadata = {
  title: "Brand Intelligence Portal — FITLY Enterprise",
  description: "Enterprise clothing fit performance, returns reduction intelligence, and sizing analytics for fashion brands.",
};

export default async function BrandPortalLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const access = await getBrandPortalAccessAction();

  if (!access.authorized || access.brandAccounts.length === 0) {
    return (
      <div className="min-h-screen bg-[#FAF8F5] flex items-center justify-center p-6">
        <div className="max-w-md w-full bg-white border border-[#E8E3D9] rounded-2xl p-8 space-y-5 text-center shadow-sm">
          <div className="w-12 h-12 rounded-full bg-rose-50 border border-rose-200 flex items-center justify-center mx-auto text-rose-700">
            <Lock className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-bold font-serif text-[#141413]">
              Enterprise Access Required
            </h1>
            <p className="text-xs text-[#66615A] leading-relaxed">
              The Brand Intelligence Portal is restricted to verified fashion retail partners and technical apparel directors.
            </p>
          </div>
          <div className="pt-2 flex flex-col gap-2">
            <Link
              href="/login?redirect_to=/brand-portal"
              className="px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-colors"
            >
              Sign In to Enterprise Account
            </Link>
            <Link
              href="/for-brands"
              className="px-4 py-2 bg-[#FAF8F5] border border-[#E8E3D9] text-[#141413] text-xs font-semibold rounded-lg hover:border-[#141413] transition-colors"
            >
              Learn About Brand Partnerships
            </Link>
          </div>
        </div>
      </div>
    );
  }

  const activeAccount = access.brandAccounts[0];

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      {/* Enterprise Top Navigation Bar */}
      <header className="sticky top-0 z-40 bg-[#141413] text-white border-b border-[#2C2B29]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="flex items-center justify-between h-16">
            {/* Left: Brand Identity & Tenant */}
            <div className="flex items-center gap-6">
              <Link href="/brand-portal" className="flex items-center gap-2.5">
                <div className="w-7 h-7 rounded-sm bg-[#967046] flex items-center justify-center text-white font-serif font-bold text-sm">
                  F
                </div>
                <div className="flex flex-col">
                  <span className="font-serif text-sm tracking-[0.2em] font-bold uppercase text-white">
                    FITLY
                  </span>
                  <span className="text-[9px] tracking-wider uppercase text-[#B3ACA1]">
                    Brand Intelligence
                  </span>
                </div>
              </Link>

              {/* Active Brand Tenant Badge */}
              <div className="hidden md:flex items-center gap-2 bg-[#262524] px-3 py-1 rounded-full border border-[#3E3C39]">
                <Building2 className="w-3.5 h-3.5 text-[#967046]" />
                <span className="text-xs font-semibold text-white">{activeAccount.brandName}</span>
                <span className="text-[10px] bg-[#967046]/20 text-[#E0CDB9] px-2 py-0.5 rounded-full font-mono uppercase">
                  {activeAccount.account.subscriptionTier}
                </span>
              </div>
            </div>

            {/* Right: Privacy Badge & Link to Consumer View */}
            <div className="flex items-center gap-4">
              <div className="hidden lg:flex items-center gap-1.5 text-[11px] text-[#A8A29E] bg-[#262524] px-3 py-1 rounded-md border border-[#3E3C39]">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-400" />
                <span>Zero-PII Enterprise Architecture (N≥20 Anonymity)</span>
              </div>

              <Link
                href="/dashboard"
                className="text-xs font-medium text-[#B3ACA1] hover:text-white flex items-center gap-1 transition-colors"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span className="hidden sm:inline">Shopper View</span>
              </Link>
            </div>
          </div>
        </div>

        {/* Secondary Sub-navigation Bar */}
        <div className="bg-[#1C1B1A] border-t border-[#2C2B29]">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
            <nav className="flex items-center gap-1 overflow-x-auto py-2 scrollbar-none">
              <Link
                href="/brand-portal"
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-[#B3ACA1] hover:text-white hover:bg-[#2C2B29] transition-all flex items-center gap-1.5 shrink-0"
              >
                <LayoutDashboard className="w-3.5 h-3.5" />
                <span>Overview</span>
              </Link>
              <Link
                href="/brand-portal/products"
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-[#B3ACA1] hover:text-white hover:bg-[#2C2B29] transition-all flex items-center gap-1.5 shrink-0"
              >
                <Shirt className="w-3.5 h-3.5" />
                <span>Products</span>
              </Link>
              <Link
                href="/brand-portal/size-charts"
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-[#B3ACA1] hover:text-white hover:bg-[#2C2B29] transition-all flex items-center gap-1.5 shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Size Charts (AI)</span>
              </Link>
              <Link
                href="/brand-portal/categories"
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-[#B3ACA1] hover:text-white hover:bg-[#2C2B29] transition-all flex items-center gap-1.5 shrink-0"
              >
                <Layers className="w-3.5 h-3.5" />
                <span>Categories</span>
              </Link>
              <Link
                href="/brand-portal/returns"
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-[#B3ACA1] hover:text-white hover:bg-[#2C2B29] transition-all flex items-center gap-1.5 shrink-0"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>Returns Intelligence</span>
              </Link>
              <Link
                href="/brand-portal/reports"
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-[#B3ACA1] hover:text-white hover:bg-[#2C2B29] transition-all flex items-center gap-1.5 shrink-0"
              >
                <FileSpreadsheet className="w-3.5 h-3.5" />
                <span>Export Reports</span>
              </Link>
              <Link
                href="/brand-portal/integrations"
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-[#B3ACA1] hover:text-white hover:bg-[#2C2B29] transition-all flex items-center gap-1.5 shrink-0"
              >
                <Network className="w-3.5 h-3.5" />
                <span>Integrations</span>
              </Link>
              <Link
                href="/brand-portal/pilot-metrics"
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-[#B3ACA1] hover:text-white hover:bg-[#2C2B29] transition-all flex items-center gap-1.5 shrink-0"
              >
                <Compass className="w-3.5 h-3.5 text-[#967046]" />
                <span>Pilot Metrics</span>
              </Link>
              <Link
                href="/brand-portal/onboarding"
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-[#B3ACA1] hover:text-white hover:bg-[#2C2B29] transition-all flex items-center gap-1.5 shrink-0"
              >
                <Sparkles className="w-3.5 h-3.5 text-[#967046]" />
                <span>Pilot Onboarding</span>
              </Link>
              <Link
                href="/brand-portal/settings"
                className="px-3 py-1.5 text-xs font-semibold rounded-md text-[#B3ACA1] hover:text-white hover:bg-[#2C2B29] transition-all flex items-center gap-1.5 shrink-0"
              >
                <Settings className="w-3.5 h-3.5" />
                <span>Account & Team</span>
              </Link>
            </nav>
          </div>
        </div>
      </header>

      {/* Main Content Area */}
      <main className="flex-1 max-w-7xl w-full mx-auto px-4 sm:px-6 lg:px-8 py-8">
        {children}
      </main>

      {/* Enterprise Footer */}
      <footer className="bg-white border-t border-[#E8E3D9] py-6 text-center text-xs text-[#78716C]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex flex-col sm:flex-row items-center justify-between gap-3">
          <p>© 2026 FITLY Intelligence Systems Inc. Enterprise B2B Analytics.</p>
          <p className="flex items-center gap-1.5">
            <ShieldCheck className="w-4 h-4 text-emerald-600" />
            <span>Differential Privacy Enforced · No raw biometric telemetry shared</span>
          </p>
        </div>
      </footer>
    </div>
  );
}
