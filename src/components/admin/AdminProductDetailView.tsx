"use client";

import React, { useState } from "react";
import Link from "next/link";
import { Product, VerificationStatus } from "@/types";
import { updateProductVerificationAction } from "@/app/actions/brandActions";
import { MEASUREMENT_TYPE_LABELS } from "@/lib/sizing/constants";
import {
  ArrowLeft,
  ShieldCheck,
  CheckCircle2,
  Clock,
  XCircle,
  AlertCircle,
  Layers,
  ExternalLink,
} from "lucide-react";

interface AdminProductDetailViewProps {
  product: Product;
}

export function AdminProductDetailView({ product: initialProduct }: AdminProductDetailViewProps) {
  const [product, setProduct] = useState<Product>(initialProduct);
  const [verificationStatus, setVerificationStatus] = useState<VerificationStatus>(
    initialProduct.verificationStatus
  );
  const [verificationNotes, setVerificationNotes] = useState("");
  const [isUpdating, setIsUpdating] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const handleUpdateStatus = async (e: React.FormEvent) => {
    e.preventDefault();
    setIsUpdating(true);
    setStatusMessage(null);

    const res = await updateProductVerificationAction(
      product.id,
      verificationStatus,
      verificationNotes
    );

    if (res.success) {
      setProduct((prev) => ({ ...prev, verificationStatus }));
      setStatusMessage("Verification status updated successfully.");
    } else {
      setStatusMessage(`Error: ${res.error}`);
    }
    setIsUpdating(false);
  };

  const isVerified = product.verificationStatus === "verified";

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-4 border-b border-[#E8E4DC]">
        <div>
          <Link
            href="/admin/products"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C574F] hover:text-[#141413] transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Products</span>
          </Link>
          <div className="flex items-center gap-2">
            <h1 className="text-2xl font-serif font-bold text-[#141413]">
              {product.productName}
            </h1>
            <span
              className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                isVerified
                  ? "bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]"
                  : product.verificationStatus === "pending_review"
                  ? "bg-[#FFF8E1] text-[#B78103] border-[#FFE082]"
                  : product.verificationStatus === "rejected"
                  ? "bg-[#FAF0EE] text-[#A04030] border-[#F5D8D4]"
                  : "bg-[#FAF8F5] text-[#78716C] border-[#E8E4DC]"
              }`}
            >
              {isVerified ? (
                <CheckCircle2 className="w-3 h-3" />
              ) : product.verificationStatus === "pending_review" ? (
                <Clock className="w-3 h-3" />
              ) : product.verificationStatus === "rejected" ? (
                <XCircle className="w-3 h-3" />
              ) : (
                <AlertCircle className="w-3 h-3" />
              )}
              {product.verificationStatus.replace(/_/g, " ")}
            </span>
          </div>
        </div>

        {product.productUrl && (
          <a
            href={product.productUrl}
            target="_blank"
            rel="noopener noreferrer"
            className="px-4 py-2 rounded-full border border-[#DDD6C8] bg-white text-xs font-semibold text-[#141413] hover:bg-[#FAF8F5] transition-colors flex items-center gap-1.5 w-fit"
          >
            <span>Product Page</span>
            <ExternalLink className="w-3.5 h-3.5 text-[#78716C]" />
          </a>
        )}
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
        {/* Left: Product Specs & Sizes Table */}
        <div className="lg:col-span-2 space-y-6">
          {/* Metadata Card */}
          <div className="bg-white border border-[#E8E4DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
            <h2 className="text-base font-serif font-bold text-[#141413]">
              Garment Specifications
            </h2>

            <div className="grid grid-cols-2 sm:grid-cols-3 gap-4 text-xs">
              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC]/80">
                <span className="text-[10px] text-[#8A857B] uppercase block">Brand</span>
                <span className="font-semibold text-[#141413]">
                  {product.brand?.name || "—"}
                </span>
              </div>
              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC]/80">
                <span className="text-[10px] text-[#8A857B] uppercase block">Category</span>
                <span className="font-semibold text-[#141413]">
                  {product.category?.name || "—"}
                </span>
              </div>
              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC]/80">
                <span className="text-[10px] text-[#8A857B] uppercase block">Fit Profile</span>
                <span className="font-semibold text-[#141413]">
                  {product.fitType || "Standard"}
                </span>
              </div>
              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC]/80">
                <span className="text-[10px] text-[#8A857B] uppercase block">Stretch Level</span>
                <span className="font-semibold text-[#141413]">
                  {product.stretchLevel || "None"}
                </span>
              </div>
              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC]/80">
                <span className="text-[10px] text-[#8A857B] uppercase block">Product Code</span>
                <span className="font-mono text-[#141413]">
                  {product.productCode || "—"}
                </span>
              </div>
              <div className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC]/80">
                <span className="text-[10px] text-[#8A857B] uppercase block">Gender</span>
                <span className="font-semibold capitalize text-[#141413]">
                  {product.genderCategory || "Unisex"}
                </span>
              </div>
            </div>

            {product.productDescription && (
              <p className="text-xs text-[#5C574F] leading-relaxed pt-2 border-t border-[#F0ECE1]">
                {product.productDescription}
              </p>
            )}
          </div>

          {/* Sizing Matrix Table */}
          <div className="bg-white border border-[#E8E4DC] rounded-3xl p-6 sm:p-8 shadow-xs space-y-4">
            <h2 className="text-base font-serif font-bold text-[#141413] flex items-center justify-between">
              <span>Recorded Garment Dimensions</span>
              <span className="text-[11px] font-mono text-[#78716C]">Metric Centimeters (cm)</span>
            </h2>

            <div className="overflow-x-auto border border-[#E8E4DC] rounded-xl">
              <table className="w-full text-left border-collapse text-xs">
                <thead>
                  <tr className="bg-[#FAF8F5] border-b border-[#E8E4DC] text-[#78716C] text-[11px]">
                    <th className="py-2.5 px-4 font-semibold">Size</th>
                    <th className="py-2.5 px-4 font-semibold">Type</th>
                    <th className="py-2.5 px-4 font-semibold">Chest</th>
                    <th className="py-2.5 px-4 font-semibold">Waist</th>
                    <th className="py-2.5 px-4 font-semibold">Hips</th>
                    <th className="py-2.5 px-4 font-semibold">Shoulder</th>
                    <th className="py-2.5 px-4 font-semibold">Length</th>
                    <th className="py-2.5 px-4 font-semibold">Sleeve</th>
                    <th className="py-2.5 px-4 font-semibold">Inseam</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#F0ECE1] bg-white font-mono">
                  {product.sizes && product.sizes.length > 0 ? (
                    product.sizes.map((sz) => {
                      const m = sz.measurements;
                      const mType = m?.measurementType || "garment_circumference";
                      const typeInfo = MEASUREMENT_TYPE_LABELS[mType];

                      return (
                        <tr key={sz.id} className="hover:bg-[#FAF8F5]/50">
                          <td className="py-3 px-4 font-bold text-[#141413]">{sz.sizeLabel}</td>
                          <td className="py-3 px-4 text-[10px] font-sans text-[#78716C]">
                            <span className="px-1.5 py-0.5 rounded bg-[#FAF8F5] border border-[#E8E4DC]">
                              {typeInfo?.title || mType}
                            </span>
                          </td>
                          <td className="py-3 px-4 text-[#141413]">{m?.chestCm ?? "—"}</td>
                          <td className="py-3 px-4 text-[#141413]">{m?.waistCm ?? "—"}</td>
                          <td className="py-3 px-4 text-[#141413]">{m?.hipCm ?? "—"}</td>
                          <td className="py-3 px-4 text-[#141413]">{m?.shoulderWidthCm ?? "—"}</td>
                          <td className="py-3 px-4 text-[#141413]">{m?.garmentLengthCm ?? "—"}</td>
                          <td className="py-3 px-4 text-[#141413]">{m?.sleeveLengthCm ?? "—"}</td>
                          <td className="py-3 px-4 text-[#141413]">{m?.inseamCm ?? "—"}</td>
                        </tr>
                      );
                    })
                  ) : (
                    <tr>
                      <td colSpan={9} className="py-4 px-4 text-center text-[#78716C] font-sans">
                        No sizes entered.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right: Verification Action Box & Data Source */}
        <div className="space-y-6">
          {/* Verification Control Form */}
          <div className="bg-white border border-[#E8E4DC] rounded-3xl p-6 shadow-xs space-y-4">
            <h3 className="text-base font-serif font-bold text-[#141413] flex items-center gap-2">
              <ShieldCheck className="w-4 h-4 text-[#967046]" />
              <span>Verification Governance</span>
            </h3>

            <form onSubmit={handleUpdateStatus} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#141413]">
                  Verification Decision
                </label>
                <select
                  value={verificationStatus}
                  onChange={(e) => setVerificationStatus(e.target.value as VerificationStatus)}
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                >
                  <option value="verified">Verified (Production Recommendation Ready)</option>
                  <option value="pending_review">Pending Review</option>
                  <option value="unverified">Unverified</option>
                  <option value="rejected">Rejected</option>
                </select>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#141413]">
                  Audit Notes / Rationalization
                </label>
                <textarea
                  rows={3}
                  value={verificationNotes}
                  onChange={(e) => setVerificationNotes(e.target.value)}
                  placeholder="Record source verification rationale or physical measurement inspector..."
                  className="w-full px-3 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413] resize-none"
                />
              </div>

              {statusMessage && (
                <div className="p-3 bg-[#FAF8F5] border border-[#E8E4DC] rounded-xl text-xs text-[#141413]">
                  {statusMessage}
                </div>
              )}

              <button
                type="submit"
                disabled={isUpdating}
                className="w-full py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] disabled:opacity-50 transition-colors cursor-pointer"
              >
                {isUpdating ? "Updating Status..." : "Apply Verification Update"}
              </button>
            </form>
          </div>

          {/* Attached Data Sources */}
          <div className="bg-white border border-[#E8E4DC] rounded-3xl p-6 shadow-xs space-y-3">
            <h3 className="text-sm font-serif font-bold text-[#141413] flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#967046]" />
              <span>Attached Provenance</span>
            </h3>

            {product.dataSources && product.dataSources.length > 0 ? (
              <div className="space-y-2">
                {product.dataSources.map((ds) => (
                  <div
                    key={ds.id}
                    className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E4DC] text-xs space-y-1"
                  >
                    <div className="flex items-center justify-between">
                      <span className="font-bold text-[#141413]">{ds.sourceName}</span>
                      <span className="text-[10px] font-mono text-[#967046]">{ds.sourceType}</span>
                    </div>
                    {ds.sourceUrl && (
                      <a
                        href={ds.sourceUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[11px] text-[#967046] hover:underline flex items-center gap-1"
                      >
                        <span>Document Link</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                    {ds.notes && <p className="text-[11px] text-[#78716C]">{ds.notes}</p>}
                  </div>
                ))}
              </div>
            ) : (
              <p className="text-xs text-[#78716C]">
                Source: {product.dataSource || "Manual Administrator Ingestion"}
              </p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
