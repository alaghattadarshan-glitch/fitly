import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getBrandPortalAccessAction,
  getCategoryFitAnalyticsAction,
} from "@/app/actions/brandAnalyticsActions";
import { BrandCategoriesView } from "@/components/brand/BrandCategoriesView";
import { Layers } from "lucide-react";

export const metadata: Metadata = {
  title: "Category Sizing Intelligence — FITLY Enterprise",
  description: "Category-level sizing satisfaction, fit discrepancies, and returns analytics.",
};

export default async function BrandCategoriesPage() {
  const access = await getBrandPortalAccessAction();

  if (!access.authorized || access.brandAccounts.length === 0) {
    redirect("/login?redirect_to=/brand-portal/categories");
  }

  const activeBrand = access.brandAccounts[0];
  const { categories } = await getCategoryFitAnalyticsAction(activeBrand.account.brandId);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E8E3D9] pb-5">
        <h1 className="text-2xl font-bold font-serif text-[#141413] flex items-center gap-2">
          <Layers className="w-6 h-6 text-[#967046]" />
          Category Sizing Analytics
        </h1>
        <p className="text-xs text-[#66615A] mt-1">
          High-level performance comparison across apparel departments and silhouette families for {activeBrand.brandName}.
        </p>
      </div>

      <BrandCategoriesView
        categories={categories}
        brandName={activeBrand.brandName}
      />
    </div>
  );
}

