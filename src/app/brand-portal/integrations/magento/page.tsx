import React from "react";
import Link from "next/link";
import { ArrowLeft, Server, ShieldCheck } from "lucide-react";

export const metadata = {
  title: "Magento / Adobe Commerce Integration — FITLY Brand Intelligence",
  description: "Configure Magento 2 and Adobe Commerce REST integrations with FITLY.",
};

export default function MagentoIntegrationPage() {
  return (
    <div className="space-y-6 max-w-4xl">
      {/* Breadcrumb */}
      <div className="flex items-center gap-2 text-xs text-[#78716C]">
        <Link
          href="/brand-portal/integrations"
          className="hover:text-[#141413] flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Integrations</span>
        </Link>
        <span>/</span>
        <span className="text-[#141413] font-semibold">Adobe Commerce / Magento</span>
      </div>

      {/* Header */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-stone-100 border border-stone-200 flex items-center justify-center text-stone-700">
              <Server className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-serif text-[#141413]">
                Adobe Commerce / Magento 2 Integration
              </h1>
              <p className="text-xs text-[#66615A]">
                REST API integration for configurable products, size attribute trees, and sales events.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-stone-100 text-stone-700 border border-stone-200">
            <span>Ready to Configure</span>
          </span>
        </div>
      </div>

      {/* Configuration Form */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 shadow-sm space-y-6">
        <h2 className="text-sm font-bold font-serif text-[#141413] border-b border-[#E8E3D9] pb-3">
          Integration Credentials &amp; REST Endpoints
        </h2>

        <div className="space-y-4">
          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              Magento REST API Base URL
            </label>
            <input
              type="url"
              placeholder="https://shop.yourbrand.com/rest/V1"
              defaultValue="https://shop.zara.com/rest/V1"
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs font-mono text-[#141413] focus:outline-none focus:border-[#141413]"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1">
                Integration Access Token (Bearer)
              </label>
              <input
                type="password"
                placeholder="Bearer token from System &gt; Integrations"
                defaultValue="••••••••••••••••••••••••••••••••"
                className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs font-mono text-[#141413] focus:outline-none focus:border-[#141413]"
              />
            </div>

            <div>
              <label className="block text-xs font-semibold text-[#141413] mb-1">
                Webhook Signing Secret
              </label>
              <input
                type="password"
                placeholder="Shared secret for HMAC or bearer validation"
                defaultValue="••••••••••••••••"
                className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs font-mono text-[#141413] focus:outline-none focus:border-[#141413]"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              FITLY Ingestion Webhook Endpoint
            </label>
            <input
              type="text"
              readOnly
              value="https://fitly.app/api/webhooks/magento"
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs font-mono text-[#141413]"
            />
          </div>
        </div>

        <div className="p-4 bg-stone-50 border border-stone-200 rounded-lg flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs text-[#66615A] leading-relaxed">
            <strong className="text-[#141413]">Configurable Product Normalization:</strong> FITLY automatically parses Magento 2 configurable parent products and maps child size variation entities into canonical size labels without altering parent catalog structures.
          </div>
        </div>

        <div className="flex justify-end pt-2 border-t border-[#E8E3D9]">
          <button
            type="button"
            className="px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-all"
          >
            Save Magento Settings
          </button>
        </div>
      </div>
    </div>
  );
}
