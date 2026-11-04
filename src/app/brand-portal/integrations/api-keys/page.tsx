import React from "react";
import Link from "next/link";
import { listPartnerApiKeysAction } from "@/app/actions/integrationActions";
import { ApiKeyManager } from "./ApiKeyManager";
import { ArrowLeft, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Partner API Keys — FITLY Brand Intelligence",
  description: "Generate and manage cryptographically secured partner API keys.",
};

export default async function PartnerApiKeysPage() {
  const keys = await listPartnerApiKeysAction();

  return (
    <div className="space-y-6">
      {/* Breadcrumb Navigation */}
      <div className="flex items-center gap-2 text-xs text-[#78716C]">
        <Link
          href="/brand-portal/integrations"
          className="hover:text-[#141413] flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Integrations</span>
        </Link>
        <span>/</span>
        <span className="text-[#141413] font-semibold">Partner API Keys</span>
      </div>

      <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 shadow-sm flex items-start gap-4">
        <div className="w-10 h-10 rounded-full bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-700 shrink-0">
          <ShieldCheck className="w-5 h-5" />
        </div>
        <div>
          <h3 className="text-sm font-bold font-serif text-[#141413]">
            Zero-Knowledge Cryptographic Key Storage
          </h3>
          <p className="text-xs text-[#66615A] mt-1 leading-relaxed">
            FITLY never stores raw API key secrets. Keys are hashed with SHA-256 upon creation. Only the 16-character prefix is indexed for lookup and audit logs. Revocations take effect immediately across all edge routing nodes.
          </p>
        </div>
      </div>

      <ApiKeyManager initialKeys={keys} brandAccountId="brand-account-zara-01" />
    </div>
  );
}
