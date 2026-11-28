"use client";

import React, { useState, useTransition } from "react";
import { ShieldCheck, Ruler, ShieldAlert, Search, AlertTriangle } from "lucide-react";
import { AuthenticityHubView } from "@/components/authenticity/AuthenticityHubView";
import { AdminAuthenticityReviewView } from "@/components/admin/AdminAuthenticityReviewView";
import { ProductResultsView } from "@/components/find-my-size/ProductResultsView";
import { analyzeProductUrlAction, AnalyzeUrlResponse } from "@/app/actions/productLinkActions";
import { listAdminAuthenticityQueueAction } from "@/app/actions/authenticityActions";
import { StoredInvestigation } from "@/lib/db/repositories/authenticityRepository";

type HubTab = "before_you_buy" | "find_my_size" | "admin_review";

export function UnifiedFitlyHub({
  initialHistory = [],
  initialAdminQueue = [],
}: {
  initialHistory?: StoredInvestigation[];
  initialAdminQueue?: StoredInvestigation[];
}) {
  const [activeTab, setActiveTab] = useState<HubTab>("before_you_buy");
  const [sizeUrl, setSizeUrl] = useState("");
  const [sizeResult, setSizeResult] = useState<AnalyzeUrlResponse | null>(null);
  const [sizeError, setSizeError] = useState<string | null>(null);
  const [adminQueue, setAdminQueue] = useState<StoredInvestigation[]>(initialAdminQueue);
  const [adminLoaded, setAdminLoaded] = useState(initialAdminQueue.length > 0);
  const [isPending, startTransition] = useTransition();

  function handleSizeAnalyze(e: React.FormEvent) {
    e.preventDefault();
    setSizeError(null);
    startTransition(async () => {
      const res = await analyzeProductUrlAction({ url: sizeUrl });
      if (!res.success || !res.resolution) {
        setSizeError(res.error || "Unable to analyze product URL.");
        return;
      }
      setSizeResult(res);
    });
  }

  function handleSwitchToAdmin() {
    setActiveTab("admin_review");
    if (!adminLoaded) {
      startTransition(async () => {
        const queue = await listAdminAuthenticityQueueAction();
        setAdminQueue(queue);
        setAdminLoaded(true);
      });
    }
  }

  return (
    <section id="fitly-hub" className="py-14 sm:py-20 bg-[#FAF8F5] border-b border-[#E8E3D9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4">
          <div className="space-y-1.5">
            <span className="text-[11px] font-mono uppercase tracking-[0.2em] text-[#967046] font-semibold block">
              FITLY Unified Workspace
            </span>
            <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
              Everything in One Place
            </h2>
          </div>

          <div className="inline-flex flex-wrap gap-2 bg-white p-1.5 rounded-xl border border-[#E8E3D9]">
            <button
              type="button"
              onClick={() => setActiveTab("before_you_buy")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "before_you_buy"
                  ? "bg-[#141413] text-white"
                  : "text-[#5C574F] hover:text-[#141413]"
              }`}
            >
              <ShieldCheck className="w-3.5 h-3.5" />
              <span>Before You Buy</span>
            </button>
            <button
              type="button"
              onClick={() => setActiveTab("find_my_size")}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "find_my_size"
                  ? "bg-[#141413] text-white"
                  : "text-[#5C574F] hover:text-[#141413]"
              }`}
            >
              <Ruler className="w-3.5 h-3.5" />
              <span>Find My Size</span>
            </button>
            <button
              type="button"
              onClick={handleSwitchToAdmin}
              className={`inline-flex items-center gap-1.5 px-3.5 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                activeTab === "admin_review"
                  ? "bg-[#141413] text-white"
                  : "text-[#5C574F] hover:text-[#141413]"
              }`}
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Admin Review</span>
            </button>
          </div>
        </div>

        {activeTab === "before_you_buy" && (
          <AuthenticityHubView initialHistory={initialHistory} isAuthenticated={true} />
        )}

        {activeTab === "find_my_size" && (
          <div className="space-y-6">
            <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 sm:p-8 shadow-xs space-y-4">
              <div className="space-y-1">
                <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#141413]">
                  Find My Size From Any Brand Link
                </h3>
                <p className="text-sm text-[#5C574F]">
                  Paste a Zara, H&amp;M, Uniqlo, Adidas, Nike, or Levi&apos;s URL to inspect product specifications and garment fit.
                </p>
              </div>

              <form onSubmit={handleSizeAnalyze} className="flex flex-col sm:flex-row gap-3">
                <div className="relative flex-1">
                  <Search className="w-4 h-4 text-[#888279] absolute left-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
                  <input
                    type="url"
                    required
                    value={sizeUrl}
                    onChange={(e) => setSizeUrl(e.target.value)}
                    placeholder="https://www.zara.com/in/en/... or https://www.adidas.co.in/..."
                    className="w-full min-h-[46px] pl-10 pr-4 py-2.5 rounded-lg border border-[#E8E3D9] bg-[#FAF8F5] text-sm text-[#141413] placeholder-[#A8A29A] focus:outline-none focus:border-[#141413]"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isPending}
                  className="min-h-[46px] px-6 py-2.5 rounded-lg bg-[#141413] text-white text-xs font-semibold hover:bg-[#292623] transition-colors cursor-pointer disabled:opacity-50 shrink-0"
                >
                  {isPending ? "Analyzing..." : "Check Size"}
                </button>
              </form>

              {sizeError && (
                <div className="p-3 rounded-lg bg-[#FAF0EE] border border-[#F5D8D4] text-[#A04030] text-xs flex items-center gap-2">
                  <AlertTriangle className="w-4 h-4 shrink-0" />
                  <span>{sizeError}</span>
                </div>
              )}
            </div>

            {sizeResult?.resolution && (
              <ProductResultsView
                key={sizeResult.analysisId || "unified-analysis"}
                analysisId={sizeResult.analysisId || "unified-analysis"}
                initialResolution={sizeResult.resolution}
                initialRecommendation={sizeResult.recommendation ?? null}
              />
            )}
          </div>
        )}

        {activeTab === "admin_review" && (
          <AdminAuthenticityReviewView initialInvestigations={adminQueue} />
        )}
      </div>
    </section>
  );
}
