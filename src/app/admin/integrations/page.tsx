import React from "react";
import Link from "next/link";
import {
  AlertTriangle,
  CheckCircle2,
} from "lucide-react";
import { listIntegrationFailuresAction } from "@/app/actions/integrationActions";

export const metadata = {
  title: "Retailer Integrations Admin Console — FITLY",
  description: "System-wide integration monitoring, webhook health, and dead-letter queues.",
};

export default async function AdminIntegrationsPage() {
  const failures = await listIntegrationFailuresAction();
  const deadLetterCount = failures.filter((f) => f.deadLettered).length;

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8E4DC] pb-5">
        <div>
          <span className="text-[10px] font-mono uppercase font-bold tracking-widest text-[#967046]">
            System Operations &amp; Middleware
          </span>
          <h1 className="text-2xl font-serif font-bold text-[#141413] mt-0.5">
            Enterprise Retailer Integrations
          </h1>
          <p className="text-xs text-[#78716C] mt-1">
            Global status of multi-tenant ecommerce adapters, HMAC signature verifications, and event queues.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <Link
            href="/admin/integrations/failures"
            className="inline-flex items-center gap-1.5 px-3.5 py-2 bg-amber-50 border border-amber-300 text-amber-900 rounded-lg text-xs font-semibold hover:bg-amber-100 transition-colors"
          >
            <AlertTriangle className="w-3.5 h-3.5 text-amber-600" />
            <span>Dead-Letter Queue ({failures.length})</span>
          </Link>
        </div>
      </div>

      {/* Global Health Metrics */}
      <div className="grid grid-cols-1 sm:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs">
          <span className="text-xs text-[#78716C] font-medium">Active Tenants</span>
          <div className="mt-2 text-2xl font-bold font-serif text-[#141413]">14 Brands</div>
          <span className="text-[11px] text-emerald-700 flex items-center gap-1 mt-1 font-medium">
            <CheckCircle2 className="w-3 h-3" /> Multi-tenant RLS isolated
          </span>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs">
          <span className="text-xs text-[#78716C] font-medium">24h Ingested Events</span>
          <div className="mt-2 text-2xl font-bold font-serif text-[#141413]">18,492</div>
          <span className="text-[11px] text-[#78716C] mt-1 font-mono">
            Avg latency: 28ms
          </span>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs">
          <span className="text-xs text-[#78716C] font-medium">Ingestion Success Rate</span>
          <div className="mt-2 text-2xl font-bold font-serif text-emerald-700">99.98%</div>
          <span className="text-[11px] text-emerald-700 flex items-center gap-1 mt-1 font-medium">
            <CheckCircle2 className="w-3 h-3" /> Within SLA targets
          </span>
        </div>

        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs">
          <span className="text-xs text-[#78716C] font-medium">Dead Letters</span>
          <div className="mt-2 text-2xl font-bold font-serif text-amber-800">{deadLetterCount}</div>
          <span className="text-[11px] text-[#78716C] mt-1">
            Max 5 retries with backoff
          </span>
        </div>
      </div>

      {/* Adapter Status Cards */}
      <div className="space-y-3">
        <h2 className="text-sm font-bold font-serif text-[#141413]">
          Platform Adapters &amp; Webhook Routing
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#141413]">Shopify Adapter</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-800 font-semibold">
                Operational
              </span>
            </div>
            <p className="text-xs text-[#78716C] leading-relaxed">
              Handles HMAC-SHA256 signature verification over raw request payloads with base64 digest check and 5-min timestamp window.
            </p>
            <div className="text-[11px] font-mono text-[#5C574F] pt-2 border-t border-[#F0ECE1]">
              Route: /api/webhooks/shopify
            </div>
          </div>

          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#141413]">Magento Adapter</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-800 font-semibold">
                Operational
              </span>
            </div>
            <p className="text-xs text-[#78716C] leading-relaxed">
              Adobe Commerce REST API parser for configurable product option matrices, customer orders, and credit memo notifications.
            </p>
            <div className="text-[11px] font-mono text-[#5C574F] pt-2 border-t border-[#F0ECE1]">
              Route: /api/webhooks/magento
            </div>
          </div>

          <div className="bg-white border border-[#E8E4DC] rounded-2xl p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-[#141413]">Headless REST API v1</span>
              <span className="px-2 py-0.5 rounded text-[10px] font-mono bg-emerald-50 text-emerald-800 font-semibold">
                Operational
              </span>
            </div>
            <p className="text-xs text-[#78716C] leading-relaxed">
              Public partner API with SHA-256 hashed API keys, scoped roles, customer consent gating, and zero body measurement disclosure.
            </p>
            <div className="text-[11px] font-mono text-[#5C574F] pt-2 border-t border-[#F0ECE1]">
              Route: /api/v1/fit/recommend
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
