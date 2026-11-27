"use client";

import React, { useState, useTransition } from "react";
import { SizeChartSubmissionRow } from "@/lib/db/repositories/aiRepository";
import { reviewSizeChartSubmissionAction } from "@/app/actions/aiBrandActions";
import { CheckCircle2, XCircle, AlertTriangle, FileCheck } from "lucide-react";

interface AdminSizeChartReviewViewProps {
  initialSubmissions: SizeChartSubmissionRow[];
}

export function AdminSizeChartReviewView({ initialSubmissions }: AdminSizeChartReviewViewProps) {
  const [submissions, setSubmissions] = useState<SizeChartSubmissionRow[]>(initialSubmissions);
  const [isPending, startTransition] = useTransition();

  function handleDecision(id: string, status: "admin_approved" | "rejected") {
    startTransition(async () => {
      const updated = await reviewSizeChartSubmissionAction({ id, status });
      if (updated) {
        setSubmissions((prev) => prev.map((s) => (s.id === id ? updated : s)));
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-8 shadow-xs space-y-2">
        <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FAF8F5] border border-[#E8E4DC] rounded-full text-xs font-mono text-[#967046]">
          <FileCheck className="w-3.5 h-3.5" />
          <span>AI Size Chart Verification Queue</span>
        </div>
        <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
          Review AI-Extracted Size Charts
        </h1>
        <p className="text-sm text-[#5C574F]">
          AI-extracted size charts never publish automatically. Inspect extracted dimensions and data-quality warnings before approving.
        </p>
      </div>

      {submissions.length === 0 ? (
        <div className="bg-white border border-dashed border-[#E8E4DC] rounded-2xl p-10 text-center text-sm text-[#78716C]">
          No AI-extracted size chart submissions awaiting review.
        </div>
      ) : (
        <div className="space-y-4">
          {submissions.map((sub) => (
            <div
              key={sub.id}
              className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-4 shadow-xs"
            >
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div>
                  <h2 className="text-lg font-serif font-bold text-[#141413]">
                    {sub.brand_name} — {sub.product_name}
                  </h2>
                  <p className="text-xs text-[#5C574F]">
                    Category: {sub.category} • Type: {sub.measurement_type.replace(/_/g, " ")} • Source Unit: {sub.source_unit}
                  </p>
                </div>
                <span
                  className={`px-3 py-1 rounded-full text-xs font-semibold ${
                    sub.status === "admin_approved"
                      ? "bg-emerald-100 text-emerald-900"
                      : sub.status === "rejected"
                        ? "bg-rose-100 text-rose-900"
                        : "bg-amber-100 text-amber-900"
                  }`}
                >
                  {sub.status.replace(/_/g, " ")}
                </span>
              </div>

              {sub.quality_warnings.length > 0 && (
                <div className="p-3 rounded-xl bg-amber-50 border border-amber-200 text-xs text-amber-900 space-y-1">
                  {sub.quality_warnings.map((w, i) => (
                    <p key={i} className="flex items-center gap-1.5">
                      <AlertTriangle className="w-3.5 h-3.5 shrink-0" />
                      <span>{w}</span>
                    </p>
                  ))}
                </div>
              )}

              <div className="flex flex-wrap gap-2">
                {sub.status === "ai_extracted_pending_review" && (
                  <>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDecision(sub.id, "admin_approved")}
                      className="px-4 py-2 rounded-full bg-[#141413] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-[#2A2926]"
                    >
                      <CheckCircle2 className="w-3.5 h-3.5" />
                      <span>Approve &amp; Verify</span>
                    </button>
                    <button
                      type="button"
                      disabled={isPending}
                      onClick={() => handleDecision(sub.id, "rejected")}
                      className="px-4 py-2 rounded-full border border-rose-300 text-rose-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer hover:bg-rose-50"
                    >
                      <XCircle className="w-3.5 h-3.5" />
                      <span>Reject</span>
                    </button>
                  </>
                )}
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
