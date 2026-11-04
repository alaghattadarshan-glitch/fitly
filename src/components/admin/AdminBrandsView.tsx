"use client";

import React, { useState } from "react";
import { Brand } from "@/types";
import { createBrandAction } from "@/app/actions/brandActions";
import {
  Tag,
  Plus,
  Globe,
  ExternalLink,
  Search,
  CheckCircle2,
  AlertCircle,
  X,
} from "lucide-react";

interface AdminBrandsViewProps {
  initialBrands: Brand[];
}

export function AdminBrandsView({ initialBrands }: AdminBrandsViewProps) {
  const [brands, setBrands] = useState<Brand[]>(initialBrands);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [country, setCountry] = useState("");
  const [websiteUrl, setWebsiteUrl] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slug || slug === name.toLowerCase().replace(/[^a-z0-9-]/g, "-")) {
      setSlug(val.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
    }
  };

  const handleCreateBrand = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    const res = await createBrandAction({
      name,
      slug,
      countryOfOrigin: country,
      websiteUrl,
      description,
      isActive: true,
    });

    if (res.success) {
      const newBrand: Brand = {
        id: res.brandId || "b-" + Date.now(),
        name,
        slug,
        websiteUrl: websiteUrl || null,
        logoUrl: null,
        countryOfOrigin: country || null,
        description: description || null,
        isActive: true,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
        productCount: 0,
        verifiedProductCount: 0,
      };

      setBrands((prev) => [newBrand, ...prev]);
      setIsModalOpen(false);
      setName("");
      setSlug("");
      setCountry("");
      setWebsiteUrl("");
      setDescription("");
    } else {
      setFormError(res.error || "Failed to create brand.");
    }
    setIsSubmitting(false);
  };

  const filteredBrands = brands.filter(
    (b) =>
      b.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      b.slug.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (b.countryOfOrigin && b.countryOfOrigin.toLowerCase().includes(searchQuery.toLowerCase()))
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#967046]">
            Catalog Management
          </span>
          <h1 className="text-2xl font-serif font-bold text-[#141413]">
            Brand Registry ({brands.length})
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add New Brand</span>
        </button>
      </div>

      {/* Filter / Search Bar */}
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-4 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A857B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search brands by name, slug, or country..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] placeholder-[#8A857B] focus:outline-hidden focus:border-[#141413]"
          />
        </div>
      </div>

      {/* Brands Table */}
      <div className="bg-white border border-[#E8E4DC] rounded-2xl shadow-xs overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse text-xs">
            <thead>
              <tr className="bg-[#FAF8F5] border-b border-[#E8E4DC] text-[#78716C] text-[11px]">
                <th className="py-3 px-5 font-semibold">Brand Name</th>
                <th className="py-3 px-5 font-semibold">Slug</th>
                <th className="py-3 px-5 font-semibold">Country</th>
                <th className="py-3 px-5 font-semibold">Coverage</th>
                <th className="py-3 px-5 font-semibold">Status</th>
                <th className="py-3 px-5 font-semibold">Website</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#F0ECE1]">
              {filteredBrands.map((brand) => (
                <tr key={brand.id} className="hover:bg-[#FAF8F5]/60 transition-colors">
                  <td className="py-3.5 px-5 font-bold text-[#141413]">
                    <div className="flex items-center gap-2">
                      <Tag className="w-3.5 h-3.5 text-[#967046]" />
                      <span>{brand.name}</span>
                    </div>
                  </td>
                  <td className="py-3.5 px-5 font-mono text-[#78716C]">{brand.slug}</td>
                  <td className="py-3.5 px-5 text-[#5C574F]">
                    {brand.countryOfOrigin ? (
                      <span className="flex items-center gap-1">
                        <Globe className="w-3 h-3 text-[#8A857B]" />
                        <span>{brand.countryOfOrigin}</span>
                      </span>
                    ) : (
                      "—"
                    )}
                  </td>
                  <td className="py-3.5 px-5 font-mono">
                    <span className="text-[#2E7D32] font-semibold">
                      {brand.verifiedProductCount ?? 0}
                    </span>{" "}
                    / {brand.productCount ?? 0}
                  </td>
                  <td className="py-3.5 px-5">
                    <span className="inline-flex items-center gap-1 text-[10px] font-mono font-bold text-[#2E7D32] px-2 py-0.5 rounded-full bg-[#E8F5E9] border border-[#C8E6C9]">
                      <CheckCircle2 className="w-3 h-3" />
                      Active
                    </span>
                  </td>
                  <td className="py-3.5 px-5">
                    {brand.websiteUrl ? (
                      <a
                        href={brand.websiteUrl}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[#967046] hover:underline flex items-center gap-1"
                      >
                        <span>Visit</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    ) : (
                      "—"
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {/* Create Brand Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#141413]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E8E4DC] rounded-3xl max-w-lg w-full p-6 sm:p-8 space-y-6 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0ECE1]">
              <h2 className="text-lg font-serif font-bold text-[#141413]">
                Register New Fashion Brand
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-[#78716C] hover:text-[#141413]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateBrand} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#141413]">
                  Brand Name <span className="text-[#A04030]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Massimo Dutti"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#141413]">
                    Slug <span className="text-[#A04030]">*</span>
                  </label>
                  <input
                    type="text"
                    required
                    value={slug}
                    onChange={(e) => setSlug(e.target.value)}
                    placeholder="e.g. massimo-dutti"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white font-mono text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                  />
                </div>

                <div className="space-y-1">
                  <label className="text-xs font-semibold text-[#141413]">
                    Country of Origin
                  </label>
                  <input
                    type="text"
                    value={country}
                    onChange={(e) => setCountry(e.target.value)}
                    placeholder="e.g. Spain"
                    className="w-full px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                  />
                </div>
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#141413]">
                  Official Website URL
                </label>
                <input
                  type="url"
                  value={websiteUrl}
                  onChange={(e) => setWebsiteUrl(e.target.value)}
                  placeholder="https://www.brand.com"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#141413]">
                  Description &amp; Sizing Tendencies
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Sizing tendencies, ease allowances, or tailoring silhouette notes..."
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413] resize-none"
                />
              </div>

              {formError && (
                <div className="p-3 bg-[#FAF0EE] border border-[#F5D8D4] rounded-xl text-xs text-[#A04030] flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{formError}</span>
                </div>
              )}

              <div className="pt-3 flex items-center justify-end gap-3 border-t border-[#F0ECE1]">
                <button
                  type="button"
                  onClick={() => setIsModalOpen(false)}
                  className="px-4 py-2 rounded-full border border-[#DDD6C8] text-xs font-semibold text-[#5C574F] hover:bg-[#FAF8F5]"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  disabled={isSubmitting}
                  className="px-6 py-2 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] disabled:opacity-50 cursor-pointer"
                >
                  {isSubmitting ? "Registering..." : "Register Brand"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
