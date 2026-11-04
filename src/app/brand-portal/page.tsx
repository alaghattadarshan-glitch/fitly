import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getBrandPortalAccessAction,
  getBrandAnalyticsSummaryAction,
} from "@/app/actions/brandAnalyticsActions";
import { BrandOverviewView } from "@/components/brand/BrandOverviewView";
import { Building2 } from "lucide-react";

export const metadata: Metadata = {
  title: "Brand Intelligence Overview — FITLY",
  description: "Enterprise clothing fit performance and returns reduction intelligence.",
};

export default async function BrandPortalOverviewPage() {
  const access = await getBrandPortalAccessAction();

  if (!access.authorized || access.brandAccounts.length === 0) {
    redirect("/login?redirect_to=/brand-portal");
  }

  const activeBrand = access.brandAccounts[0];
  const { kpis, returnsData, insights, brandName } =
    await getBrandAnalyticsSummaryAction(activeBrand.account.brandId);

  if (!kpis || !returnsData) {
    return (
      <div className="p-8 text-center text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
        Failed to load enterprise brand analytics.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-b border-[#E8E3D9] pb-5">
        <div>
          <h1 className="text-2xl font-bold font-serif text-[#141413]">
            {brandName} Fit Intelligence
          </h1>
          <p className="text-xs text-[#66615A] mt-0.5">
            Aggregated sizing telemetry, customer feedback trends, and return risk signals.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-[#66615A] bg-white border border-[#E8E3D9] px-3 py-1.5 rounded-lg flex items-center gap-1.5 shadow-xs">
            <Building2 className="w-3.5 h-3.5 text-[#967046]" />
            Tenant: {brandName}
          </span>
        </div>
      </div>

      <BrandOverviewView
        brandName={brandName ?? "Brand Partner"}
        kpis={kpis}
        returnsData={returnsData}
        insights={insights ?? []}
      />
    </div>
  );
}

