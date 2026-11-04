"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowLeft, CheckCircle2, ShieldCheck, ShoppingBag, Check, Copy } from "lucide-react";

export default function ShopifyIntegrationPage() {
  const [copied, setCopied] = useState(false);

  const handleCopy = () => {
    navigator.clipboard.writeText("https://fitly.app/api/webhooks/shopify");
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };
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
        <span className="text-[#141413] font-semibold">Shopify Configuration</span>
      </div>

      {/* Header */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 shadow-sm space-y-4">
        <div className="flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="w-12 h-12 rounded-xl bg-emerald-50 border border-emerald-200 flex items-center justify-center text-emerald-600">
              <ShoppingBag className="w-6 h-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold font-serif text-[#141413]">
                Shopify Plus / Storefront Integration
              </h1>
              <p className="text-xs text-[#66615A]">
                Synchronize verified clothing items, line-item purchases, and customer return webhooks.
              </p>
            </div>
          </div>

          <span className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full text-xs font-semibold bg-emerald-50 text-emerald-800 border border-emerald-200">
            <CheckCircle2 className="w-3.5 h-3.5 text-emerald-600" />
            <span>Connected</span>
          </span>
        </div>
      </div>

      {/* Connection Parameters Form */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 shadow-sm space-y-6">
        <h2 className="text-sm font-bold font-serif text-[#141413] border-b border-[#E8E3D9] pb-3">
          Connected Store Settings
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              Shopify Shop Domain
            </label>
            <input
              type="text"
              readOnly
              value="zara-official.myshopify.com"
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs font-mono text-[#141413]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[#141413] mb-1">
              Admin API Version
            </label>
            <input
              type="text"
              readOnly
              value="2026-01 (Latest Stable)"
              className="w-full px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs font-mono text-[#141413]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[#141413] mb-1">
            FITLY Webhook Delivery Endpoint
          </label>
          <div className="flex items-center gap-2">
            <input
              type="text"
              readOnly
              value="https://fitly.app/api/webhooks/shopify"
              className="flex-1 px-3 py-2 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs font-mono text-[#141413]"
            />
            <button
              onClick={handleCopy}
              className="px-3 py-2 border border-[#E8E3D9] rounded-lg text-xs font-semibold hover:bg-[#FAF8F5] flex items-center gap-1.5"
            >
              {copied ? <Check className="w-3.5 h-3.5 text-emerald-600" /> : <Copy className="w-3.5 h-3.5" />}
              <span>{copied ? "Copied" : "Copy"}</span>
            </button>
          </div>
          <p className="text-[11px] text-[#78716C] mt-1">
            Configure this URL in your Shopify Notification Webhooks with Format: JSON.
          </p>
        </div>

        {/* Sync Settings */}
        <div className="space-y-3 pt-2">
          <label className="block text-xs font-semibold text-[#141413]">
            Automatic Synchronization Rules
          </label>
          <div className="space-y-2">
            <label className="flex items-center gap-3 p-3 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] cursor-pointer">
              <input type="checkbox" defaultChecked className="rounded text-[#141413]" />
              <div>
                <span className="block text-xs font-semibold text-[#141413]">
                  Ingest Order Placements (orders/create)
                </span>
                <span className="block text-[11px] text-[#66615A]">
                  Records confirmed purchases for return-rate denominator calculation without PII.
                </span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] cursor-pointer">
              <input type="checkbox" defaultChecked className="rounded text-[#141413]" />
              <div>
                <span className="block text-xs font-semibold text-[#141413]">
                  Ingest Refunds &amp; Returns (refunds/create)
                </span>
                <span className="block text-[11px] text-[#66615A]">
                  Parses return notes and maps return reasons to the FITLY fit discrepancies taxonomy.
                </span>
              </div>
            </label>

            <label className="flex items-center gap-3 p-3 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] cursor-pointer">
              <input type="checkbox" defaultChecked className="rounded text-[#141413]" />
              <div>
                <span className="block text-xs font-semibold text-[#141413]">
                  Catalog Sync (products/create, products/update)
                </span>
                <span className="block text-[11px] text-[#66615A]">
                  Syncs incoming products as unverified catalog items awaiting physical measurement verification.
                </span>
              </div>
            </label>
          </div>
        </div>

        {/* Security Alert */}
        <div className="p-4 bg-stone-50 border border-stone-200 rounded-lg flex items-start gap-3">
          <ShieldCheck className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
          <div className="text-xs text-[#66615A] leading-relaxed">
            <strong className="text-[#141413]">Cryptographic HMAC Verification Active:</strong> Every incoming webhook is cryptographically checked against header <code className="font-mono text-[#141413]">X-Shopify-Hmac-Sha256</code> using timing-safe comparisons. Replays older than 5 minutes are rejected.
          </div>
        </div>
      </div>
    </div>
  );
}
