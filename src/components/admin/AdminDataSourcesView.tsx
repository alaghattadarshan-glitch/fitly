"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { SizingDataSource, VerificationStatus } from "@/types";
import { updateProductVerificationAction } from "@/app/actions/brandActions";
import {
  Search,
  ExternalLink,
  Clock,
  CheckCircle2,
  XCircle,
  AlertCircle,
  ArrowRight,
} from "lucide-react";

export interface ExtendedDataSource extends SizingDataSource {
  productName?: string;
  brandName?: string;
}

interface AdminDataSourcesViewProps {
  initialSources: ExtendedDataSource[];
}

export function AdminDataSourcesView({ initialSources }: AdminDataSourcesViewProps) {
  const [sources, setSources] = useState<ExtendedDataSource[]>(initialSources);
  const [searchQuery, setSearchQuery] = useState("");
  const [statusFilter, setStatusFilter] = useState<string>("All");
  const [typeFilter, setTypeFilter] = useState<string>("All");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filteredSources = useMemo(() => {
    return sources.filter((s) => {
      const matchesSearch =
        s.sourceName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (s.productName && s.productName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.brandName && s.brandName.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (s.notes && s.notes.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesStatus = statusFilter === "All" || s.verificationStatus === statusFilter;
      const matchesType = typeFilter === "All" || s.sourceType === typeFilter;

      return matchesSearch && matchesStatus && matchesType;
    });
  }, [sources, searchQuery, statusFilter, typeFilter]);

  const handleUpdateStatus = async (
    sourceId: string,
    productId: string | null,
    nextStatus: VerificationStatus
  ) => {
    if (!productId) return;
    setUpdatingId(sourceId);

    const res = await updateProductVerificationAction(productId, nextStatus);
    if (res.success) {
      setSources((prev) =>
        prev.map((s) =>
          s.id === sourceId
            ? {
                ...s,
                verificationStatus: nextStatus,
                lastVerifiedAt: nextStatus === "verified" ? new Date().toISOString() : s.lastVerifiedAt,
              }
            : s
        )
      );
    }
    setUpdatingId(null);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#967046]">
            Integrity &amp; Provenance Logs
          </span>
          <h1 className="text-2xl font-serif font-bold text-[#141413]">
            Sizing Data Sources &amp; Audit ({sources.length})
          </h1>
        </div>

        <Link
          href="/admin/products/new"
          className="px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors flex items-center gap-1.5 shadow-xs w-fit"
        >
          <span>Ingest New Source</span>
        </Link>
      </div>

      {/* Filter Bar */}
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-4 shadow-xs space-y-3">
        <div className="flex flex-col sm:flex-row gap-3">
          <div className="relative flex-1">
            <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A857B]" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search data sources by document name, product, or brand..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] placeholder-[#8A857B] focus:outline-hidden focus:border-[#141413]"
            />
          </div>

          <select
            value={statusFilter}
            onChange={(e) => setStatusFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
          >
            <option value="All">All Verification Statuses</option>
            <option value="verified">Verified</option>
            <option value="pending_review">Pending Review</option>
            <option value="unverified">Unverified</option>
            <option value="rejected">Rejected</option>
          </select>

          <select
            value={typeFilter}
            onChange={(e) => setTypeFilter(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
          >
            <option value="All">All Source Types</option>
            <option value="Official brand size chart">Official brand size chart</option>
            <option value="Official product specification">Official product specification</option>
            <option value="Manufacturer data">Manufacturer data</option>
            <option value="Manually measured garment">Manually measured garment</option>
            <option value="User submitted">User submitted</option>
            <option value="Imported catalog">Imported catalog</option>
          </select>
        </div>
      </div>

      {/* Data Sources Table */}
      <div className="bg-white border border-[#E8E4DC] rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8F5] border-b border-[#E8E4DC] text-[#78716C] text-[11px]">
                <th className="py-3 px-5 font-semibold">Source Document</th>
                <th className="py-3 px-5 font-semibold">Source Type</th>
                <th className="py-3 px-5 font-semibold">Associated Product</th>
                <th className="py-3 px-5 font-semibold">Collected / Verified</th>
                <th className="py-3 px-5 font-semibold">Status</th>
                <th className="py-3 px-5 font-semibold text-right">Audit Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE1]">
              {filteredSources.length === 0 ? (
                <tr>
                  <td colSpan={6} className="py-8 text-center text-[#78716C]">
                    No data source records found matching the specified filters.
                  </td>
                </tr>
              ) : (
                filteredSources.map((ds) => {
                  const isVerified = ds.verificationStatus === "verified";
                  const isUpdating = updatingId === ds.id;

                  return (
                    <tr key={ds.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="space-y-0.5 max-w-xs">
                          <span className="font-bold text-[#141413] block">
                            {ds.sourceName}
                          </span>
                          {ds.sourceUrl && (
                            <a
                              href={ds.sourceUrl}
                              target="_blank"
                              rel="noopener noreferrer"
                              className="text-[11px] text-[#967046] hover:underline flex items-center gap-1 font-mono"
                            >
                              <span>Doc URL</span>
                              <ExternalLink className="w-3 h-3" />
                            </a>
                          )}
                          {ds.notes && (
                            <p className="text-[10px] text-[#78716C] italic line-clamp-1">
                              {ds.notes}
                            </p>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-5 font-medium text-[#5C574F]">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-[10px] whitespace-nowrap">
                          {ds.sourceType}
                        </span>
                      </td>

                      <td className="py-3.5 px-5">
                        {ds.productId ? (
                          <Link
                            href={`/admin/products/${ds.productId}`}
                            className="font-semibold text-[#141413] hover:text-[#967046] transition-colors flex items-center gap-1"
                          >
                            <span>{ds.productName || "Inspect Garment"}</span>
                            <ArrowRight className="w-3 h-3 text-[#78716C]" />
                          </Link>
                        ) : (
                          <span className="text-[#78716C]">—</span>
                        )}
                        {ds.brandName && (
                          <span className="text-[10px] text-[#8A857B] block">
                            {ds.brandName}
                          </span>
                        )}
                      </td>

                      <td className="py-3.5 px-5 font-mono text-[11px] text-[#78716C]">
                        <div>Collected: {new Date(ds.collectedAt).toLocaleDateString()}</div>
                        {ds.lastVerifiedAt && (
                          <div className="text-[#2E7D32]">
                            Verified: {new Date(ds.lastVerifiedAt).toLocaleDateString()}
                          </div>
                        )}
                      </td>

                      <td className="py-3.5 px-5">
                        <span
                          className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                            isVerified
                              ? "bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]"
                              : ds.verificationStatus === "pending_review"
                              ? "bg-[#FFF8E1] text-[#B78103] border-[#FFE082]"
                              : ds.verificationStatus === "rejected"
                              ? "bg-[#FAF0EE] text-[#A04030] border-[#F5D8D4]"
                              : "bg-[#FAF8F5] text-[#78716C] border-[#E8E4DC]"
                          }`}
                        >
                          {isVerified ? (
                            <CheckCircle2 className="w-3 h-3" />
                          ) : ds.verificationStatus === "pending_review" ? (
                            <Clock className="w-3 h-3" />
                          ) : ds.verificationStatus === "rejected" ? (
                            <XCircle className="w-3 h-3" />
                          ) : (
                            <AlertCircle className="w-3 h-3" />
                          )}
                          {ds.verificationStatus.replace(/_/g, " ")}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="flex items-center justify-end gap-1.5">
                          {ds.verificationStatus !== "verified" && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleUpdateStatus(ds.id, ds.productId, "verified")}
                              className="px-2.5 py-1 rounded-lg bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9] text-[10px] font-semibold hover:bg-[#C8E6C9] cursor-pointer"
                            >
                              Approve
                            </button>
                          )}

                          {ds.verificationStatus !== "rejected" && (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleUpdateStatus(ds.id, ds.productId, "rejected")}
                              className="px-2.5 py-1 rounded-lg bg-[#FAF0EE] text-[#A04030] border border-[#F5D8D4] text-[10px] font-semibold hover:bg-[#F5D8D4] cursor-pointer"
                            >
                              Reject
                            </button>
                          )}
                        </div>
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
