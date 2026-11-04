import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBrandPortalAccessAction } from "@/app/actions/brandAnalyticsActions";
import { BrandPilotOnboardingView } from "@/components/brand/BrandPilotOnboardingView";
import { Sparkles } from "lucide-react";

export const metadata: Metadata = {
  title: "Merchant Pilot Onboarding — FITLY Enterprise",
  description: "Step-by-step onboarding wizard for Stage 12 Enterprise Pilot fashion merchants.",
};

export default async function BrandPilotOnboardingPage() {
  const access = await getBrandPortalAccessAction();

  if (!access.authorized || access.brandAccounts.length === 0) {
    redirect("/login?redirect_to=/brand-portal/onboarding");
  }

  const activeBrand = access.brandAccounts[0];

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E8E3D9] pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-[#141413] flex items-center gap-2">
            <Sparkles className="w-6 h-6 text-[#967046]" />
            Enterprise Merchant Pilot Onboarding
          </h1>
          <p className="text-xs text-[#66615A] mt-1">
            Configure your brand identity, link your ecommerce storefront, review sizing data hygiene, and test recommendation intelligence.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-[#141413] bg-white border border-[#E8E3D9] px-3 py-1.5 rounded-lg shadow-xs">
            Onboarding Tenant: {activeBrand.brandName}
          </span>
        </div>
      </div>

      <BrandPilotOnboardingView
        brandId={activeBrand.account.brandId}
        brandName={activeBrand.brandName}
      />
    </div>
  );
}

