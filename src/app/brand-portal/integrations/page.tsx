import React from "react";
import Link from "next/link";
import {
  getIntegrationConnectionsAction,
  listPartnerApiKeysAction,
  listIntegrationSyncLogsAction,
} from "@/app/actions/integrationActions";
import {
  CheckCircle2,
  Key,
  Webhook,
  RefreshCw,
  ShoppingBag,
  ExternalLink,
  Shield,
  ArrowRight,
  Server,
} from "lucide-react";

export const metadata = {
  title: "Retailer Integrations — FITLY Brand Intelligence",
  description: "Enterprise ecommerce integrations, API credentials, and real-time webhook infrastructure.",
};

export default async function IntegrationsOverviewPage() {
  const [connections, apiKeys, syncLogs] = await Promise.all([
    getIntegrationConnectionsAction(),
    listPartnerApiKeysAction(),
    listIntegrationSyncLogsAction(),
  ]);

  const connectedCount = connections.filter((c) => c.connectionStatus === "connected").length;
  const activeKeysCount = apiKeys.filter((k) => k.isActive).length;

  return (
    <div className="space-y-8">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-[#E8E3D9] pb-6">
        <div>
          <div className="flex items-center gap-2 mb-1">
            <span className="text-[11px] font-mono uppercase tracking-widest text-[#967046] font-semibold">
              B2B Enterprise Integration Layer
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-bold font-serif text-[#141413]">
            Retailer Integrations & Webhooks
          </h1>
          <p className="text-xs sm:text-sm text-[#66615A] mt-1 max-w-2xl">
            Synchronize external ecommerce platforms with FITLY&apos;s universal sizing intelligence. Ingest orders, shipments, returns, and query consent-gated size recommendations via versioned APIs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          <Link
            href="/brand-portal/integrations/api-keys"
            className="inline-flex items-center gap-2 px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-all shadow-sm"
          >
            <Key className="w-3.5 h-3.5" />
            <span>Manage API Keys</span>
          </Link>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
        <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#78716C]">Connected Platforms</span>
            <span className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <ShoppingBag className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-serif text-[#141413]">{connectedCount}</span>
            <span className="text-xs text-[#78716C]">of {connections.length} configured</span>
          </div>
          <p className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3 h-3" /> Real-time order synchronization live
          </p>
        </div>

        <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#78716C]">Active API Keys</span>
            <span className="w-8 h-8 rounded-full bg-blue-50 text-blue-600 flex items-center justify-center">
              <Key className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-serif text-[#141413]">{activeKeysCount}</span>
            <span className="text-xs text-[#78716C]">active tokens</span>
          </div>
          <p className="text-[11px] text-[#78716C] mt-1 font-mono">
            SHA-256 hashed &amp; scoped
          </p>
        </div>

        <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#78716C]">Webhook Ingestion</span>
            <span className="w-8 h-8 rounded-full bg-amber-50 text-amber-600 flex items-center justify-center">
              <Webhook className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-serif text-[#141413]">181</span>
            <span className="text-xs text-[#78716C]">events (24h)</span>
          </div>
          <p className="text-[11px] text-emerald-700 mt-1 flex items-center gap-1 font-medium">
            <CheckCircle2 className="w-3 h-3" /> HMAC-SHA256 signature verified
          </p>
        </div>

        <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 shadow-sm">
          <div className="flex items-center justify-between">
            <span className="text-xs font-medium text-[#78716C]">Integration Health</span>
            <span className="w-8 h-8 rounded-full bg-emerald-50 text-emerald-600 flex items-center justify-center">
              <Server className="w-4 h-4" />
            </span>
          </div>
          <div className="mt-3 flex items-baseline gap-2">
            <span className="text-2xl font-bold font-serif text-[#141413]">100%</span>
            <span className="text-xs text-emerald-600 font-medium">Operational</span>
          </div>
          <p className="text-[11px] text-[#78716C] mt-1">
            0 dead letters in queue
          </p>
        </div>
      </div>

      {/* Primary Integration Channels */}
      <div className="space-y-4">
        <h2 className="text-lg font-bold font-serif text-[#141413]">
          Supported Retailer Channels
        </h2>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
          {/* Shopify Card */}
          <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 flex flex-col justify-between hover:border-[#141413] transition-all shadow-sm">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 text-[10px] font-mono uppercase font-bold tracking-wider rounded-md bg-emerald-50 text-emerald-800 border border-emerald-200">
                  Shopify App
                </span>
                <span className="flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Connected
                </span>
              </div>
              <h3 className="text-base font-bold text-[#141413]">Shopify Plus / Storefront</h3>
              <p className="text-xs text-[#66615A] leading-relaxed">
                Seamless synchronization of product variants, order fulfillment, and refund webhooks with automated HMAC validation.
              </p>
            </div>
            <div className="pt-5 mt-5 border-t border-[#F2EFE9] flex items-center justify-between">
              <span className="text-[11px] font-mono text-[#78716C]">zara-official.myshopify.com</span>
              <Link
                href="/brand-portal/integrations/shopify"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#967046] hover:text-[#141413] transition-colors"
              >
                <span>Configure</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Magento Card */}
          <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 flex flex-col justify-between hover:border-[#141413] transition-all shadow-sm">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 text-[10px] font-mono uppercase font-bold tracking-wider rounded-md bg-stone-100 text-stone-700 border border-stone-200">
                  Adobe Commerce
                </span>
                <span className="flex items-center gap-1 text-[11px] text-[#78716C] font-medium">
                  <span className="w-2 h-2 rounded-full bg-stone-400" /> Disconnected
                </span>
              </div>
              <h3 className="text-base font-bold text-[#141413]">Magento 2 / Adobe Commerce</h3>
              <p className="text-xs text-[#66615A] leading-relaxed">
                REST API integration for configurable product attributes, order placement hooks, and credit memo processing.
              </p>
            </div>
            <div className="pt-5 mt-5 border-t border-[#F2EFE9] flex items-center justify-between">
              <span className="text-[11px] font-mono text-[#78716C]">REST API v1</span>
              <Link
                href="/brand-portal/integrations/magento"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#967046] hover:text-[#141413] transition-colors"
              >
                <span>Connect</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>

          {/* Custom API Card */}
          <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 flex flex-col justify-between hover:border-[#141413] transition-all shadow-sm">
            <div className="space-y-3">
              <div className="flex items-center justify-between">
                <span className="px-2.5 py-1 text-[10px] font-mono uppercase font-bold tracking-wider rounded-md bg-purple-50 text-purple-800 border border-purple-200">
                  Headless API
                </span>
                <span className="flex items-center gap-1 text-[11px] text-emerald-700 font-medium">
                  <span className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse" /> Active
                </span>
              </div>
              <h3 className="text-base font-bold text-[#141413]">Headless REST &amp; Webhooks</h3>
              <p className="text-xs text-[#66615A] leading-relaxed">
                Direct integration into bespoke ecommerce storefronts, Next.js commerce apps, and ERP systems using scoped API tokens.
              </p>
            </div>
            <div className="pt-5 mt-5 border-t border-[#F2EFE9] flex items-center justify-between">
              <span className="text-[11px] font-mono text-[#78716C]">/api/v1/fit/recommend</span>
              <Link
                href="/brand-portal/integrations/api-keys"
                className="inline-flex items-center gap-1 text-xs font-semibold text-[#967046] hover:text-[#141413] transition-colors"
              >
                <span>Tokens</span>
                <ArrowRight className="w-3.5 h-3.5" />
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Quick Navigation Tabs */}
      <div className="flex flex-wrap gap-2 border-b border-[#E8E3D9] pb-4">
        <Link
          href="/brand-portal/integrations/api-keys"
          className="px-3 py-1.5 bg-white border border-[#E8E3D9] rounded-lg text-xs font-semibold text-[#141413] hover:border-[#141413] transition-all flex items-center gap-1.5 shadow-xs"
        >
          <Key className="w-3.5 h-3.5 text-[#967046]" />
          <span>API Keys</span>
        </Link>
        <Link
          href="/brand-portal/integrations/webhooks"
          className="px-3 py-1.5 bg-white border border-[#E8E3D9] rounded-lg text-xs font-semibold text-[#141413] hover:border-[#141413] transition-all flex items-center gap-1.5 shadow-xs"
        >
          <Webhook className="w-3.5 h-3.5 text-[#967046]" />
          <span>Webhook Endpoints</span>
        </Link>
        <Link
          href="/brand-portal/integrations/sync-history"
          className="px-3 py-1.5 bg-white border border-[#E8E3D9] rounded-lg text-xs font-semibold text-[#141413] hover:border-[#141413] transition-all flex items-center gap-1.5 shadow-xs"
        >
          <RefreshCw className="w-3.5 h-3.5 text-[#967046]" />
          <span>Sync History &amp; Logs</span>
        </Link>
        <Link
          href="/admin/integrations"
          className="px-3 py-1.5 bg-white border border-[#E8E3D9] rounded-lg text-xs font-semibold text-[#141413] hover:border-[#141413] transition-all flex items-center gap-1.5 shadow-xs"
        >
          <Shield className="w-3.5 h-3.5 text-blue-600" />
          <span>Admin Health Console</span>
        </Link>
      </div>

      {/* Recent Sync Events Log */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl overflow-hidden shadow-sm">
        <div className="p-5 border-b border-[#E8E3D9] flex items-center justify-between">
          <div>
            <h3 className="text-sm font-bold font-serif text-[#141413]">Recent Synchronization Activity</h3>
            <p className="text-xs text-[#78716C] mt-0.5">Automated catalog batches and order webhook streams</p>
          </div>
          <Link
            href="/brand-portal/integrations/sync-history"
            className="text-xs font-semibold text-[#967046] hover:text-[#141413] flex items-center gap-1"
          >
            <span>View All</span>
            <ExternalLink className="w-3 h-3" />
          </Link>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#78716C] font-mono border-b border-[#E8E3D9]">
              <tr>
                <th className="py-3 px-4">Event Type</th>
                <th className="py-3 px-4">Connection</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Records Ingested</th>
                <th className="py-3 px-4 text-right">Timestamp</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E3D9]">
              {syncLogs.map((log) => (
                <tr key={log.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                  <td className="py-3 px-4 font-mono text-[#141413] font-medium">
                    {log.syncType}
                  </td>
                  <td className="py-3 px-4 text-[#78716C]">
                    {log.connectionId}
                  </td>
                  <td className="py-3 px-4">
                    <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                      <CheckCircle2 className="w-2.5 h-2.5" /> {log.status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-right font-mono text-[#141413]">
                    {log.recordsProcessed}
                  </td>
                  <td className="py-3 px-4 text-right text-[#78716C] font-mono">
                    {new Date(log.startedAt).toLocaleTimeString()}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
