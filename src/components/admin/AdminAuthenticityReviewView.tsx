"use client";

import React, { useState, useTransition } from "react";
import { StoredInvestigation } from "@/lib/db/repositories/authenticityRepository";
import { adminReviewAuthenticityAction } from "@/app/actions/authenticityActions";
import { ShieldAlert, CheckCircle2, XCircle } from "lucide-react";

export function AdminAuthenticityReviewView({
  initialInvestigations,
}: {
  initialInvestigations: StoredInvestigation[];
}) {
  const [items, setItems] = useState<StoredInvestigation[]>(initialInvestigations);
  const [isPending, startTransition] = useTransition();

  function handleReview(investigationId: string, status: "verified" | "disputed") {
    startTransition(async () => {
      const updated = await adminReviewAuthenticityAction({ investigationId, status });
      if (updated) {
        setItems((prev) => prev.map((i) => (i.id === investigationId ? updated : i)));
      }
    });
  }

  return (
    <div className="space-y-6">
      <div className="bg-white border border-[#E8E4DC] rounded-xl p-6 space-y-2">
        <div className="inline-flex items-center gap-2 text-xs font-mono text-[#967046]">
          <ShieldAlert className="w-4 h-4" />
          <span>Authenticity Intelligence Review Queue</span>
        </div>
        <h1 className="text-2xl font-serif font-bold text-[#141413]">
          Suspicious Listings &amp; Evidence Audit
        </h1>
        <p className="text-xs text-[#5C574F]">
          Review investigations with conflicting identifiers, mismatched article numbers, or strong counterfeit indicators.
        </p>
      </div>

      {items.length === 0 ? (
        <div className="bg-white border border-dashed border-[#E8E4DC] rounded-xl p-10 text-center text-xs text-[#78716C]">
          No authenticity investigations queued for review.
        </div>
      ) : (
        <div className="space-y-4">
          {items.map((item) => (
            <div key={item.id} className="bg-white border border-[#E8E4DC] rounded-xl p-5 space-y-3">
              <div className="flex flex-wrap items-start justify-between gap-2">
                <div>
                  <h2 className="text-sm font-bold text-[#141413]">
                    {item.report.listing.productTitle || item.report.listing.listingUrl}
                  </h2>
                  <p className="text-xs text-[#66615A]">
                    {item.report.listing.marketplaceLabel} &middot; Brand: {item.report.listing.brandName || "Unknown"} &middot; Outcome: {item.report.outcome}
                  </p>
                </div>
                <span className="px-2.5 py-1 rounded-sm bg-[#FAF8F5] border border-[#E8E4DC] font-mono text-[11px] uppercase">
                  Review: {item.report.adminReviewStatus}
                </span>
              </div>

              <div className="flex gap-2">
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleReview(item.id, "verified")}
                  className="px-3.5 py-1.5 rounded-md bg-[#141413] text-white text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <CheckCircle2 className="w-3.5 h-3.5" />
                  <span>Mark Verified</span>
                </button>
                <button
                  type="button"
                  disabled={isPending}
                  onClick={() => handleReview(item.id, "disputed")}
                  className="px-3.5 py-1.5 rounded-md border border-rose-300 text-rose-800 text-xs font-semibold inline-flex items-center gap-1.5 cursor-pointer"
                >
                  <XCircle className="w-3.5 h-3.5" />
                  <span>Mark Disputed</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
