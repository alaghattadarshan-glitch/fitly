import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBrandPortalAccessAction } from "@/app/actions/brandAnalyticsActions";
import { BrandReportsView } from "@/components/brand/BrandReportsView";
import { FileSpreadsheet } from "lucide-react";

export const metadata: Metadata = {
  title: "Export Intelligence Reports — FITLY Enterprise",
  description: "Download aggregated, privacy-compliant CSV fit intelligence reports.",
};

export default async function BrandReportsPage() {
  const access = await getBrandPortalAccessAction();

  if (!access.authorized || access.brandAccounts.length === 0) {
    redirect("/login?redirect_to=/brand-portal/reports");
  }

  const activeBrand = access.brandAccounts[0];

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E8E3D9] pb-5">
        <h1 className="text-2xl font-bold font-serif text-[#141413] flex items-center gap-2">
          <FileSpreadsheet className="w-6 h-6 text-[#967046]" />
          Exportable Business Intelligence Reports
        </h1>
        <p className="text-xs text-[#66615A] mt-1">
          Generate structured CSV exports for integration with internal PLM, ERP, and merchandising analytics systems.
        </p>
      </div>

      <BrandReportsView
        brandId={activeBrand.account.brandId}
        brandName={activeBrand.brandName}
      />
    </div>
  );
}

