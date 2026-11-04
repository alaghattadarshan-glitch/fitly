"use client";

import React, { useState, useTransition } from "react";
import { IntegrationEventFailure } from "@/types";
import { retryFailedEventAction } from "@/app/actions/integrationActions";
import { AlertTriangle, RefreshCw, XCircle } from "lucide-react";

export function FailureQueueManager({
  initialFailures,
}: {
  initialFailures: IntegrationEventFailure[];
}) {
  const [failures, setFailures] = useState<IntegrationEventFailure[]>(initialFailures);
  const [isPending, startTransition] = useTransition();
  const [message, setMessage] = useState<string | null>(null);

  const handleRetry = (failureId: string) => {
    setMessage(null);
    startTransition(async () => {
      const res = await retryFailedEventAction(failureId);
      if (res.success) {
        setMessage(`Retry scheduled. Next attempt set for ${new Date(res.nextRetryAt!).toLocaleTimeString()}.`);
        setFailures((prev) =>
          prev.map((f) =>
            f.id === failureId
              ? {
                  ...f,
                  attemptNumber: f.attemptNumber + 1,
                  nextRetryAt: res.nextRetryAt || null,
                  deadLettered: res.deadLettered,
                }
              : f
          )
        );
      } else if (res.deadLettered) {
        setMessage("Maximum retries (5) exceeded. Event has been permanently dead-lettered.");
        setFailures((prev) =>
          prev.map((f) => (f.id === failureId ? { ...f, deadLettered: true } : f))
        );
      }
    });
  };

  return (
    <div className="space-y-4">
      {message && (
        <div className="p-3 bg-stone-100 border border-stone-300 rounded-lg text-xs text-[#141413]">
          {message}
        </div>
      )}

      <div className="bg-white border border-[#E8E4DC] rounded-2xl overflow-hidden shadow-xs">
        <div className="overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#FAF8F5] text-[#78716C] font-mono border-b border-[#E8E4DC]">
              <tr>
                <th className="py-3 px-4">Event ID</th>
                <th className="py-3 px-4">Error Code</th>
                <th className="py-3 px-4">Error Message</th>
                <th className="py-3 px-4">Attempts</th>
                <th className="py-3 px-4">Next Retry</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E8E4DC]">
              {failures.map((f) => (
                <tr key={f.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                  <td className="py-3 px-4 font-mono text-[#141413] font-medium">
                    {f.eventId}
                  </td>
                  <td className="py-3 px-4 font-mono text-rose-700">
                    {f.errorCode}
                  </td>
                  <td className="py-3 px-4 text-[#5C574F] max-w-xs truncate" title={f.errorMessage}>
                    {f.errorMessage}
                  </td>
                  <td className="py-3 px-4 font-mono text-[#78716C]">
                    {f.attemptNumber} / 5
                  </td>
                  <td className="py-3 px-4 font-mono text-[#78716C]">
                    {f.nextRetryAt ? new Date(f.nextRetryAt).toLocaleTimeString() : "None"}
                  </td>
                  <td className="py-3 px-4">
                    {f.deadLettered ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-rose-50 text-rose-700">
                        <XCircle className="w-2.5 h-2.5" /> Dead Lettered
                      </span>
                    ) : (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full text-[10px] font-semibold bg-amber-50 text-amber-800">
                        <AlertTriangle className="w-2.5 h-2.5" /> Retrying
                      </span>
                    )}
                  </td>
                  <td className="py-3 px-4 text-right">
                    <button
                      onClick={() => handleRetry(f.id)}
                      disabled={isPending || f.deadLettered}
                      className="inline-flex items-center gap-1 px-3 py-1 bg-[#141413] text-white text-[11px] font-semibold rounded-lg hover:bg-[#2C2B29] disabled:opacity-40 transition-colors"
                    >
                      <RefreshCw className={`w-3 h-3 ${isPending ? "animate-spin" : ""}`} />
                      <span>Retry</span>
                    </button>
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
