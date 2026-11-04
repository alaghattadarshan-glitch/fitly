import React from "react";
import Link from "next/link";
import { listIntegrationSyncLogsAction } from "@/app/actions/integrationActions";
import { ArrowLeft, CheckCircle2 } from "lucide-react";

export const metadata = {
  title: "Sync History & Event Logs — FITLY Brand Intelligence",
  description: "Chronological event logs and catalog sync records.",
};

export default async function SyncHistoryPage() {
  const syncLogs = await listIntegrationSyncLogsAction();

  return (
    <div className="space-y-6">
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
        <span className="text-[#141413] font-semibold">Sync History &amp; Logs</span>
      </div>

      {/* Header */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 shadow-sm space-y-2">
        <h1 className="text-xl font-bold font-serif text-[#141413]">
          Synchronization Event History
        </h1>
        <p className="text-xs text-[#66615A]">
          Audit log of catalog ingestion jobs, batch orders, webhook streams, and scheduled health checks.
        </p>
      </div>

      {/* Logs Table */}
      <div className="bg-white border border-[#E8E3D9] rounded-xl overflow-hidden shadow-sm">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#78716C] font-mono border-b border-[#E8E3D9]">
              <tr>
                <th className="py-3 px-4">Log ID</th>
                <th className="py-3 px-4">Connection Target</th>
                <th className="py-3 px-4">Sync Type</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Processed</th>
                <th className="py-3 px-4 text-right">Failed</th>
                <th className="py-3 px-4">Started At</th>
                <th className="py-3 px-4">Duration</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E3D9]">
              {syncLogs.map((log) => {
                const start = new Date(log.startedAt).getTime();
                const end = log.completedAt ? new Date(log.completedAt).getTime() : start;
                const durationMs = end - start;

                return (
                  <tr key={log.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                    <td className="py-3 px-4 font-mono text-[#141413] font-medium">
                      {log.id}
                    </td>
                    <td className="py-3 px-4 text-[#78716C]">
                      {log.connectionId}
                    </td>
                    <td className="py-3 px-4 font-mono text-[#141413]">
                      {log.syncType}
                    </td>
                    <td className="py-3 px-4">
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-emerald-50 text-emerald-700">
                        <CheckCircle2 className="w-2.5 h-2.5" /> {log.status}
                      </span>
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#141413]">
                      {log.recordsProcessed}
                    </td>
                    <td className="py-3 px-4 text-right font-mono text-[#78716C]">
                      {log.recordsFailed}
                    </td>
                    <td className="py-3 px-4 text-[#78716C] font-mono">
                      {new Date(log.startedAt).toLocaleTimeString()}
                    </td>
                    <td className="py-3 px-4 text-[#78716C] font-mono">
                      {durationMs}ms
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
