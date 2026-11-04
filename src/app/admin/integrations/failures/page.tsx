import React from "react";
import Link from "next/link";
import { ArrowLeft, AlertTriangle } from "lucide-react";
import { listIntegrationFailuresAction } from "@/app/actions/integrationActions";
import { FailureQueueManager } from "./FailureQueueManager";

export const metadata = {
  title: "Dead-Letter Queue & Failures — FITLY Admin",
  description: "Monitor and retry failed integration events and dead-letter queue records.",
};

export default async function FailuresAdminPage() {
  const failures = await listIntegrationFailuresAction();

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 text-xs text-[#78716C]">
        <Link
          href="/admin/integrations"
          className="hover:text-[#141413] flex items-center gap-1 transition-colors"
        >
          <ArrowLeft className="w-3.5 h-3.5" />
          <span>Back to Integrations Admin</span>
        </Link>
        <span>/</span>
        <span className="text-[#141413] font-semibold">Dead-Letter Queue</span>
      </div>

      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 shadow-xs space-y-2">
        <div className="flex items-center gap-2 text-amber-800 font-serif font-bold text-lg">
          <AlertTriangle className="w-5 h-5 text-amber-600" />
          <span>Dead-Letter Queue &amp; Retry Manager</span>
        </div>
        <p className="text-xs text-[#78716C] leading-relaxed max-w-2xl">
          Events that fail downstream processing are queued here. Retries employ exponential backoff up to 5 attempts before becoming permanently dead-lettered to protect system stability.
        </p>
      </div>

      <FailureQueueManager initialFailures={failures} />
    </div>
  );
}
