"use client";

import React, { useState, useMemo } from "react";
import Link from "next/link";
import { Brand, ClothingCategory, Product, VerificationStatus } from "@/types";
import { updateProductVerificationAction } from "@/app/actions/brandActions";
import {
  Search,
  PlusCircle,
  Clock,
  AlertCircle,
  CheckCircle2,
  XCircle,
} from "lucide-react";

interface AdminProductsListViewProps {
  initialProducts: Product[];
  brands: Brand[];
  categories: ClothingCategory[];
}

export function AdminProductsListView({
  initialProducts,
  brands,
  categories,
}: AdminProductsListViewProps) {
  const [products, setProducts] = useState<Product[]>(initialProducts);
  const [searchQuery, setSearchQuery] = useState("");
  const [selectedBrandId, setSelectedBrandId] = useState<string>("All");
  const [selectedCategoryId, setSelectedCategoryId] = useState<string>("All");
  const [selectedStatus, setSelectedStatus] = useState<string>("All");
  const [updatingId, setUpdatingId] = useState<string | null>(null);

  const filteredProducts = useMemo(() => {
    return products.filter((p) => {
      const matchesSearch =
        p.productName.toLowerCase().includes(searchQuery.toLowerCase()) ||
        (p.productCode && p.productCode.toLowerCase().includes(searchQuery.toLowerCase())) ||
        (p.dataSource && p.dataSource.toLowerCase().includes(searchQuery.toLowerCase()));

      const matchesBrand = selectedBrandId === "All" || p.brandId === selectedBrandId;
      const matchesCategory = selectedCategoryId === "All" || p.categoryId === selectedCategoryId;
      const matchesStatus = selectedStatus === "All" || p.verificationStatus === selectedStatus;

      return matchesSearch && matchesBrand && matchesCategory && matchesStatus;
    });
  }, [products, searchQuery, selectedBrandId, selectedCategoryId, selectedStatus]);

  const handleQuickStatusChange = async (productId: string, nextStatus: VerificationStatus) => {
    setUpdatingId(productId);
    const res = await updateProductVerificationAction(productId, nextStatus);
    if (res.success) {
      setProducts((prev) =>
        prev.map((p) => (p.id === productId ? { ...p, verificationStatus: nextStatus } : p))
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
            Catalog &amp; Measurement Registry
          </span>
          <h1 className="text-2xl font-serif font-bold text-[#141413]">
            Products &amp; Sizing Matrix ({products.length})
          </h1>
        </div>

        <Link
          href="/admin/products/new"
          className="px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors flex items-center gap-1.5 shadow-xs w-fit cursor-pointer"
        >
          <PlusCircle className="w-4 h-4" />
          <span>New Product Entry</span>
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
              placeholder="Search by product name, code, or source..."
              className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] placeholder-[#8A857B] focus:outline-hidden focus:border-[#141413]"
            />
          </div>

          <select
            value={selectedBrandId}
            onChange={(e) => setSelectedBrandId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
          >
            <option value="All">All Brands</option>
            {brands.map((b) => (
              <option key={b.id} value={b.id}>
                {b.name}
              </option>
            ))}
          </select>

          <select
            value={selectedCategoryId}
            onChange={(e) => setSelectedCategoryId(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
          >
            <option value="All">All Categories</option>
            {categories.map((c) => (
              <option key={c.id} value={c.id}>
                {c.name}
              </option>
            ))}
          </select>

          <select
            value={selectedStatus}
            onChange={(e) => setSelectedStatus(e.target.value)}
            className="px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
          >
            <option value="All">All Statuses</option>
            <option value="verified">Verified Only</option>
            <option value="pending_review">Pending Review</option>
            <option value="unverified">Unverified</option>
            <option value="rejected">Rejected</option>
          </select>
        </div>
      </div>

      {/* Products Table */}
      <div className="bg-white border border-[#E8E4DC] rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8F5] border-b border-[#E8E4DC] text-[#78716C] text-[11px]">
                <th className="py-3 px-5 font-semibold">Product Name</th>
                <th className="py-3 px-5 font-semibold">Brand</th>
                <th className="py-3 px-5 font-semibold">Category</th>
                <th className="py-3 px-5 font-semibold">Fit &amp; Stretch</th>
                <th className="py-3 px-5 font-semibold">Sizes</th>
                <th className="py-3 px-5 font-semibold">Verification Status</th>
                <th className="py-3 px-5 font-semibold text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE1]">
              {filteredProducts.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-8 text-center text-[#78716C]">
                    No garments matching the specified filters.
                  </td>
                </tr>
              ) : (
                filteredProducts.map((prod) => {
                  const brandObj = brands.find((b) => b.id === prod.brandId);
                  const catObj = categories.find((c) => c.id === prod.categoryId);
                  const isVerified = prod.verificationStatus === "verified";
                  const isUpdating = updatingId === prod.id;

                  return (
                    <tr key={prod.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                      <td className="py-3.5 px-5">
                        <div className="space-y-0.5">
                          <Link
                            href={`/admin/products/${prod.id}`}
                            className="font-bold text-[#141413] hover:text-[#967046] transition-colors line-clamp-1"
                          >
                            {prod.productName}
                          </Link>
                          {prod.productCode && (
                            <span className="font-mono text-[10px] text-[#78716C] block">
                              Code: {prod.productCode}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-5 font-semibold text-[#5C574F]">
                        {brandObj?.name || prod.brand?.name || "—"}
                      </td>

                      <td className="py-3.5 px-5 text-[#5C574F]">
                        <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-[10px] font-medium">
                          {catObj?.name || prod.category?.name || "—"}
                        </span>
                      </td>

                      <td className="py-3.5 px-5 text-[#5C574F]">
                        <div className="text-[11px] space-y-0.5">
                          <span className="block font-medium">{prod.fitType || "Standard"}</span>
                          {prod.stretchLevel && (
                            <span className="text-[10px] text-[#8A857B] block">
                              Stretch: {prod.stretchLevel}
                            </span>
                          )}
                        </div>
                      </td>

                      <td className="py-3.5 px-5 font-mono">
                        <span className="font-bold text-[#141413]">
                          {prod.sizes?.length ?? 0}
                        </span>{" "}
                        <span className="text-[#8A857B] text-[11px]">sizes</span>
                      </td>

                      <td className="py-3.5 px-5">
                        <div className="flex items-center gap-1.5">
                          <span
                            className={`inline-flex items-center gap-1 text-[10px] font-mono font-bold uppercase px-2.5 py-0.5 rounded-full border ${
                              isVerified
                                ? "bg-[#E8F5E9] text-[#2E7D32] border-[#C8E6C9]"
                                : prod.verificationStatus === "pending_review"
                                ? "bg-[#FFF8E1] text-[#B78103] border-[#FFE082]"
                                : prod.verificationStatus === "rejected"
                                ? "bg-[#FAF0EE] text-[#A04030] border-[#F5D8D4]"
                                : "bg-[#FAF8F5] text-[#78716C] border-[#E8E4DC]"
                            }`}
                          >
                            {isVerified ? (
                              <CheckCircle2 className="w-3 h-3" />
                            ) : prod.verificationStatus === "pending_review" ? (
                              <Clock className="w-3 h-3" />
                            ) : prod.verificationStatus === "rejected" ? (
                              <XCircle className="w-3 h-3" />
                            ) : (
                              <AlertCircle className="w-3 h-3" />
                            )}
                            {prod.verificationStatus.replace(/_/g, " ")}
                          </span>
                        </div>
                      </td>

                      <td className="py-3.5 px-5 text-right">
                        <div className="flex items-center justify-end gap-2">
                          {prod.verificationStatus !== "verified" ? (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleQuickStatusChange(prod.id, "verified")}
                              className="px-2.5 py-1 rounded-lg bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9] text-[10px] font-semibold hover:bg-[#C8E6C9] transition-colors cursor-pointer"
                              title="Approve and mark as verified"
                            >
                              Verify
                            </button>
                          ) : (
                            <button
                              type="button"
                              disabled={isUpdating}
                              onClick={() => handleQuickStatusChange(prod.id, "pending_review")}
                              className="px-2.5 py-1 rounded-lg bg-[#FFF8E1] text-[#B78103] border border-[#FFE082] text-[10px] font-semibold hover:bg-[#FFE082] transition-colors cursor-pointer"
                              title="Mark as pending review"
                            >
                              Unverify
                            </button>
                          )}

                          <Link
                            href={`/admin/products/${prod.id}`}
                            className="px-2.5 py-1 rounded-lg border border-[#DDD6C8] text-[#5C574F] hover:bg-[#FAF8F5] transition-colors text-[10px] font-semibold"
                          >
                            Inspect
                          </Link>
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
