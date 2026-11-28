"use client";

import React, { useState, useTransition } from "react";
import { StoredInvestigation } from "@/lib/db/repositories/authenticityRepository";
import { adminReviewAuthenticityAction, adminAddOfficialProductAction } from "@/app/actions/authenticityActions";
import { ShieldAlert, CheckCircle2, XCircle, Plus } from "lucide-react";

export function AdminAuthenticityReviewView({
  initialInvestigations,
}: {
  initialInvestigations: StoredInvestigation[];
}) {
  const [items, setItems] = useState<StoredInvestigation[]>(initialInvestigations);
  const [filter, setFilter] = useState<"all" | "conflicts" | "unmatched" | "failed_retrieval" | "price_anomaly">("all");
  const [brandName, setBrandName] = useState("");
  const [productName, setProductName] = useState("");
  const [articleNumber, setArticleNumber] = useState("");
  const [officialUrl, setOfficialUrl] = useState("");
  const [addedMsg, setAddedMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAddOfficial(e: React.FormEvent) {
    e.preventDefault();
    if (!brandName.trim() || !productName.trim()) return;
    startTransition(async () => {
      const created = await adminAddOfficialProductAction({
        brandName: brandName.trim(),
        productName: productName.trim(),
        category: "Apparel / Footwear",
        productDomain: "clothing",
        modelNumber: articleNumber.trim() || null,
        articleNumber: articleNumber.trim() || null,
        manufacturerSku: null,
        colourway: null,
        specifications: {},
        officialUrl: officialUrl.trim(),
        officialImageUrl: null,
        sourceName: "Admin Verified Official Record",
        verificationStatus: "verified",
      });
      setAddedMsg(`Added verified official record: ${created.brandName} ${created.productName}`);
      setBrandName("");
      setProductName("");
      setArticleNumber("");
      setOfficialUrl("");
    });
  }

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
          Review investigations with conflicting identifiers, unmatched products, failed retrievals, price anomalies, or strong counterfeit indicators.
        </p>
        <div className="flex flex-wrap gap-2 pt-2">
          {(
            [
              ["all", "All"],
              ["conflicts", "Conflicting Identifiers"],
              ["unmatched", "Unmatched Products"],
              ["failed_retrieval", "Failed Retrieval"],
              ["price_anomaly", "Price Anomalies"],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setFilter(key)}
              className={`px-3 py-1 rounded-md text-xs font-medium border cursor-pointer ${
                filter === key
                  ? "bg-[#141413] text-white border-[#141413]"
                  : "bg-[#FAF8F5] text-[#5C574F] border-[#E8E4DC]"
              }`}
            >
              {label}
            </button>
          ))}
        </div>
      </div>

      {/* Add Official Brand Product Record */}
      <form onSubmit={handleAddOfficial} className="bg-white border border-[#E8E4DC] rounded-xl p-6 space-y-4">
        <h2 className="text-sm font-bold text-[#141413] flex items-center gap-1.5">
          <Plus className="w-4 h-4 text-[#967046]" />
          <span>Add Verified Official Brand Product</span>
        </h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3">
          <input
            type="text"
            required
            value={brandName}
            onChange={(e) => setBrandName(e.target.value)}
            placeholder="Brand (e.g. Adidas)"
            className="px-3 py-2 rounded-md border border-[#E8E4DC] text-xs"
          />
          <input
            type="text"
            required
            value={productName}
            onChange={(e) => setProductName(e.target.value)}
            placeholder="Official Product Name"
            className="px-3 py-2 rounded-md border border-[#E8E4DC] text-xs"
          />
          <input
            type="text"
            value={articleNumber}
            onChange={(e) => setArticleNumber(e.target.value)}
            placeholder="Article / Model Number"
            className="px-3 py-2 rounded-md border border-[#E8E4DC] text-xs font-mono"
          />
          <input
            type="url"
            value={officialUrl}
            onChange={(e) => setOfficialUrl(e.target.value)}
            placeholder="Official Brand URL"
            className="px-3 py-2 rounded-md border border-[#E8E4DC] text-xs"
          />
        </div>
        <button
          type="submit"
          disabled={isPending}
          className="px-4 py-2 rounded-md bg-[#141413] text-white text-xs font-semibold cursor-pointer"
        >
          Save Verified Official Record
        </button>
        {addedMsg && <p className="text-xs text-emerald-700">{addedMsg}</p>}
      </form>

      {(() => {
        const filteredItems = items.filter((item) => {
          if (filter === "conflicts") return item.report.officialComparison.conflictingFields.length > 0 || item.report.outcome === "POTENTIAL_RISK_INDICATORS" || item.report.outcome === "STRONG_COUNTERFEIT_INDICATORS";
          if (filter === "unmatched") return item.report.officialComparison.classification === "NO_OFFICIAL_MATCH_FOUND";
          if (filter === "failed_retrieval") return item.report.listing.retrievalStatus === "blocked_or_unavailable";
          if (filter === "price_anomaly") return item.report.priceIntelligence.priceAnomalyIndicators.length > 0;
          return true;
        });
        return filteredItems.length === 0 ? (
        <div className="bg-white border border-dashed border-[#E8E4DC] rounded-xl p-10 text-center text-xs text-[#78716C]">
          No authenticity investigations match this filter.
        </div>
      ) : (
        <div className="space-y-4">
          {filteredItems.map((item) => (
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
      );
      })()}
    </div>
  );
}
