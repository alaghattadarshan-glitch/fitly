import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBrandPortalAccessAction } from "@/app/actions/brandAnalyticsActions";
import { getPilotMetricsAction } from "@/app/actions/pilotMetricsActions";
import { BrandPilotMetricsView } from "@/components/brand/BrandPilotMetricsView";
import { Compass } from "lucide-react";

export const metadata: Metadata = {
  title: "Pilot Telemetry & Live Metrics — FITLY Enterprise",
  description: "Stage 12 Enterprise Pilot metrics, customer engagement funnel, and verified outcome telemetry.",
};

export default async function BrandPilotMetricsPage() {
  const access = await getBrandPortalAccessAction();

  if (!access.authorized || access.brandAccounts.length === 0) {
    redirect("/login?redirect_to=/brand-portal/pilot-metrics");
  }

  const activeBrand = access.brandAccounts[0];
  const result = await getPilotMetricsAction(activeBrand.account.brandId);

  if (!result.success || !result.kpis) {
    return (
      <div className="p-8 text-center text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
        Failed to load pilot telemetry. {result.error}
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E8E3D9] pb-5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-2xl font-bold font-serif text-[#141413] flex items-center gap-2">
            <Compass className="w-6 h-6 text-[#967046]" />
            Stage 12 Controlled Pilot Telemetry
          </h1>
          <p className="text-xs text-[#66615A] mt-1">
            Empirical KPIs tracking pilot shoppers, body profile completion, sizing confidence, and verified delivery outcomes.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <span className="text-[11px] font-semibold text-emerald-800 bg-emerald-50 border border-emerald-200 px-3 py-1 rounded-full">
            Active Pilot Tenant: {result.brandName}
          </span>
        </div>
      </div>

      <BrandPilotMetricsView
        brandName={result.brandName || "Pilot Brand"}
        kpis={result.kpis}
      />
    </div>
  );
}

