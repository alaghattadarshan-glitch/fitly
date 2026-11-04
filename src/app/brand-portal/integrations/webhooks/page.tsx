import React from "react";
import Link from "next/link";
import { ArrowLeft, Webhook, ShieldCheck, Lock, Clock, Code2 } from "lucide-react";

export const metadata = {
  title: "Webhook Endpoints — FITLY Brand Intelligence",
  description: "Enterprise webhook endpoints, HMAC signatures, and event specifications.",
};

export default function WebhooksPage() {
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
        <span className="text-[#141413] font-semibold">Webhook Endpoints</span>
      </div>

      {/* Header */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center gap-3">
          <div className="w-12 h-12 rounded-xl bg-amber-50 border border-amber-200 flex items-center justify-center text-amber-700">
            <Webhook className="w-6 h-6" />
          </div>
          <div>
            <h1 className="text-xl font-bold font-serif text-[#141413]">
              Webhook Ingestion &amp; Signature Verification
            </h1>
            <p className="text-xs text-[#66615A]">
              Secure event streaming from your ecommerce platforms directly into FITLY&apos;s returns reduction engine.
            </p>
          </div>
        </div>
      </div>

      {/* Webhook Endpoints Directory */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 shadow-sm space-y-5">
        <h2 className="text-sm font-bold font-serif text-[#141413] border-b border-[#E8E3D9] pb-3">
          Production Ingestion Endpoints
        </h2>

        <div className="space-y-4">
          <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#141413]">Shopify Webhooks</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-100 text-emerald-800 font-semibold">
                POST
              </span>
            </div>
            <div className="flex items-center gap-2">
              <code className="text-xs font-mono text-[#141413] bg-white px-2.5 py-1.5 rounded border border-[#E8E3D9] flex-1">
                https://fitly.app/api/webhooks/shopify
              </code>
            </div>
            <p className="text-[11px] text-[#66615A]">
              Header: <code className="font-mono text-[#141413]">X-Shopify-Hmac-Sha256</code> (Base64 encoded SHA-256 HMAC).
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#141413]">Adobe Commerce / Magento Webhooks</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-100 text-emerald-800 font-semibold">
                POST
              </span>
            </div>
            <div className="flex items-center gap-2">
              <code className="text-xs font-mono text-[#141413] bg-white px-2.5 py-1.5 rounded border border-[#E8E3D9] flex-1">
                https://fitly.app/api/webhooks/magento
              </code>
            </div>
            <p className="text-[11px] text-[#66615A]">
              Header: <code className="font-mono text-[#141413]">Authorization: Bearer &lt;token&gt;</code> or <code className="font-mono text-[#141413]">X-Magento-Signature</code>.
            </p>
          </div>

          <div className="p-4 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] space-y-2">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#141413]">Generic Partner Webhooks</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-100 text-emerald-800 font-semibold">
                POST
              </span>
            </div>
            <div className="flex items-center gap-2">
              <code className="text-xs font-mono text-[#141413] bg-white px-2.5 py-1.5 rounded border border-[#E8E3D9] flex-1">
                https://fitly.app/api/webhooks/partner/:provider
              </code>
            </div>
            <p className="text-[11px] text-[#66615A]">
              Header: <code className="font-mono text-[#141413]">X-Signature</code> (Hex SHA-256 HMAC) &amp; <code className="font-mono text-[#141413]">X-Timestamp</code>.
            </p>
          </div>
        </div>
      </div>

      {/* Security Architecture & Anti-Replay */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 shadow-sm space-y-4">
        <h2 className="text-sm font-bold font-serif text-[#141413] flex items-center gap-2">
          <ShieldCheck className="w-4 h-4 text-emerald-600" />
          <span>Security Invariants &amp; Replay Protection</span>
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
          <div className="p-3 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-[#141413]">
              <Lock className="w-3.5 h-3.5 text-[#967046]" />
              <span>Timing-Safe Compare</span>
            </div>
            <p className="text-[11px] text-[#66615A] leading-relaxed">
              All signature verification routines use <code className="font-mono">crypto.timingSafeEqual</code> to prevent side-channel timing attacks.
            </p>
          </div>

          <div className="p-3 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-[#141413]">
              <Clock className="w-3.5 h-3.5 text-[#967046]" />
              <span>5-Minute Replay Window</span>
            </div>
            <p className="text-[11px] text-[#66615A] leading-relaxed">
              Webhooks containing timestamp headers outside &plusmn;300 seconds are rejected immediately to thwart replay exploits.
            </p>
          </div>

          <div className="p-3 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] space-y-1">
            <div className="flex items-center gap-1.5 font-bold text-[#141413]">
              <Code2 className="w-3.5 h-3.5 text-[#967046]" />
              <span>Strict Idempotency</span>
            </div>
            <p className="text-[11px] text-[#66615A] leading-relaxed">
              Events are deduplicated by <code className="font-mono">(provider, external_id)</code> to ensure purchases and returns are never double-counted.
            </p>
          </div>
        </div>
      </div>
    </div>
  );
}
