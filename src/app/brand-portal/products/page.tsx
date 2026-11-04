import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import {
  getBrandPortalAccessAction,
  getProductFitAnalyticsAction,
} from "@/app/actions/brandAnalyticsActions";
import { BrandProductsView } from "@/components/brand/BrandProductsView";
import { Shirt } from "lucide-react";

export const metadata: Metadata = {
  title: "Product Fit Intelligence — FITLY Enterprise",
  description: "Product-level fit performance, complaint signals, and sizing statistics.",
};

export default async function BrandProductsPage() {
  const access = await getBrandPortalAccessAction();

  if (!access.authorized || access.brandAccounts.length === 0) {
    redirect("/login?redirect_to=/brand-portal/products");
  }

  const activeBrand = access.brandAccounts[0];
  const { products } = await getProductFitAnalyticsAction(activeBrand.account.brandId);

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E8E3D9] pb-5">
        <h1 className="text-2xl font-bold font-serif text-[#141413] flex items-center gap-2">
          <Shirt className="w-6 h-6 text-[#967046]" />
          Product-Level Fit Intelligence
        </h1>
        <p className="text-xs text-[#66615A] mt-1">
          Detailed dimensional performance, satisfaction indicators, and customer return rates for {activeBrand.brandName} styles.
        </p>
      </div>

      <BrandProductsView
        initialProducts={products}
        brandName={activeBrand.brandName}
      />
    </div>
  );
}

