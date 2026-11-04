import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { getBrandPortalAccessAction } from "@/app/actions/brandAnalyticsActions";
import { BrandSettingsView } from "@/components/brand/BrandSettingsView";
import { Settings } from "lucide-react";

export const metadata: Metadata = {
  title: "Brand Account & Team Settings — FITLY Enterprise",
  description: "Manage enterprise brand credentials, team roles, and data access policies.",
};

export default async function BrandSettingsPage() {
  const access = await getBrandPortalAccessAction();

  if (!access.authorized || access.brandAccounts.length === 0) {
    redirect("/login?redirect_to=/brand-portal/settings");
  }

  const activeAccount = access.brandAccounts[0];

  return (
    <div className="space-y-6">
      <div className="border-b border-[#E8E3D9] pb-5">
        <h1 className="text-2xl font-bold font-serif text-[#141413] flex items-center gap-2">
          <Settings className="w-6 h-6 text-[#967046]" />
          Account & Enterprise Team Governance
        </h1>
        <p className="text-xs text-[#66615A] mt-1">
          Role-based access control, security boundary configuration, and organization details for {activeAccount.brandName}.
        </p>
      </div>

      <BrandSettingsView
        account={activeAccount.account}
        brandName={activeAccount.brandName}
        userRole={activeAccount.role}
      />
    </div>
  );
}

