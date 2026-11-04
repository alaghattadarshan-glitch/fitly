import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getBrandPortalAccessAction,
  getReturnsAnalyticsAction,
} from "@/app/actions/brandAnalyticsActions";
import { BrandReturnsView } from "@/components/brand/BrandReturnsView";
import { RotateCcw } from "lucide-react";

export const metadata: Metadata = {
  title: "Returns Reduction Intelligence — FITLY Enterprise",
  description: "Root cause returns taxonomy, size grading anomalies, and customer return rates.",
};

export default async function BrandReturnsPage() {
  const access = await getBrandPortalAccessAction();

  if (!access.authorized || access.brandAccounts.length === 0) {
    redirect("/login?redirect_to=/brand-portal/returns");
  }

  const activeBrand = access.brandAccounts[0];
  const { returnsData, sizeData } = await getReturnsAnalyticsAction(activeBrand.account.brandId);

  if (!returnsData) {
    return (
      <div className="p-8 text-center text-xs text-rose-700 bg-rose-50 border border-rose-200 rounded-xl">
        Failed to load returns intelligence data.
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E8E3D9] pb-5">
        <h1 className="text-2xl font-bold font-serif text-[#141413] flex items-center gap-2">
          <RotateCcw className="w-6 h-6 text-[#967046]" />
          Returns Reduction Intelligence
        </h1>
        <p className="text-xs text-[#66615A] mt-1">
          Root cause taxonomy analysis separating anatomical fit failures from non-sizing returns for {activeBrand.brandName}.
        </p>
      </div>

      <BrandReturnsView
        returnsData={returnsData}
        sizeData={sizeData ?? []}
        brandName={activeBrand.brandName}
      />
    </div>
  );
}

