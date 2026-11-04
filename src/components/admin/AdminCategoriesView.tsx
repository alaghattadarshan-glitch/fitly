"use client";

import React, { useState } from "react";
import { ClothingCategory } from "@/types";
import { CATEGORY_MEASUREMENT_RULES, MEASUREMENT_FIELD_LABELS } from "@/lib/sizing/constants";
import { createCategoryAction } from "@/app/actions/brandActions";
import {
  FolderTree,
  Plus,
  Search,
  AlertCircle,
  X,
} from "lucide-react";

interface AdminCategoriesViewProps {
  initialCategories: ClothingCategory[];
}

export function AdminCategoriesView({ initialCategories }: AdminCategoriesViewProps) {
  const [categories, setCategories] = useState<ClothingCategory[]>(initialCategories);
  const [searchQuery, setSearchQuery] = useState("");
  const [isModalOpen, setIsModalOpen] = useState(false);

  // Form state
  const [name, setName] = useState("");
  const [slug, setSlug] = useState("");
  const [description, setDescription] = useState("");
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);

  const handleNameChange = (val: string) => {
    setName(val);
    if (!slug || slug === name.toLowerCase().replace(/[^a-z0-9-]/g, "-")) {
      setSlug(val.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
    }
  };

  const handleCreateCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    setFormError(null);
    setIsSubmitting(true);

    const res = await createCategoryAction({
      name,
      slug,
      description,
    });

    if (res.success) {
      const newCat: ClothingCategory = {
        id: res.categoryId || "cat-" + Date.now(),
        name,
        slug,
        parentCategoryId: null,
        description: description || null,
        createdAt: new Date().toISOString(),
      };

      setCategories((prev) => [...prev, newCat]);
      setIsModalOpen(false);
      setName("");
      setSlug("");
      setDescription("");
    } else {
      setFormError(res.error || "Failed to create category.");
    }
    setIsSubmitting(false);
  };

  const filteredCategories = categories.filter(
    (c) =>
      c.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      c.slug.toLowerCase().includes(searchQuery.toLowerCase())
  );

  return (
    <div className="space-y-6">
      {/* Top Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <span className="text-[11px] font-mono uppercase tracking-wider text-[#967046]">
            Catalog Hierarchy
          </span>
          <h1 className="text-2xl font-serif font-bold text-[#141413]">
            Clothing Categories &amp; Measurement Rules ({categories.length})
          </h1>
        </div>

        <button
          type="button"
          onClick={() => setIsModalOpen(true)}
          className="px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors flex items-center gap-1.5 shadow-xs cursor-pointer"
        >
          <Plus className="w-4 h-4" />
          <span>Add Category</span>
        </button>
      </div>

      {/* Search Bar */}
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-4 shadow-xs">
        <div className="relative">
          <Search className="w-4 h-4 absolute left-3.5 top-1/2 -translate-y-1/2 text-[#8A857B]" />
          <input
            type="text"
            value={searchQuery}
            onChange={(e) => setSearchQuery(e.target.value)}
            placeholder="Search categories..."
            className="w-full pl-10 pr-4 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] placeholder-[#8A857B] focus:outline-hidden focus:border-[#141413]"
          />
        </div>
      </div>

      {/* Categories Grid with Rules */}
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {filteredCategories.map((cat) => {
          const rule = CATEGORY_MEASUREMENT_RULES[cat.slug];

          return (
            <div
              key={cat.id}
              className="bg-white border border-[#E8E4DC] rounded-2xl p-6 shadow-xs space-y-4"
            >
              <div className="flex items-start justify-between gap-3">
                <div className="space-y-1">
                  <div className="flex items-center gap-2">
                    <FolderTree className="w-4 h-4 text-[#967046]" />
                    <h2 className="text-base font-serif font-bold text-[#141413]">
                      {cat.name}
                    </h2>
                  </div>
                  <span className="font-mono text-[10px] text-[#78716C] block">
                    slug: {cat.slug}
                  </span>
                </div>

                <span className="px-2.5 py-0.5 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] text-[10px] font-mono text-[#967046]">
                  Active Schema
                </span>
              </div>

              {cat.description && (
                <p className="text-xs text-[#5C574F] leading-relaxed">
                  {cat.description}
                </p>
              )}

              {/* Measurement Rules Breakdown */}
              <div className="pt-3 border-t border-[#F0ECE1] space-y-2 text-xs">
                <span className="text-[10px] uppercase font-semibold text-[#8A857B] block">
                  Required Anatomical Dimensions
                </span>

                {rule ? (
                  <div className="space-y-2">
                    <div className="flex flex-wrap gap-1.5">
                      {rule.primaryFields.map((field) => (
                        <span
                          key={field}
                          className="px-2 py-0.5 rounded-md bg-[#E8F5E9] text-[#2E7D32] border border-[#C8E6C9] font-mono text-[10px] font-bold"
                        >
                          {MEASUREMENT_FIELD_LABELS[field] || field}
                        </span>
                      ))}
                    </div>

                    {rule.secondaryFields.length > 0 && (
                      <div className="flex flex-wrap gap-1.5 items-center pt-1">
                        <span className="text-[10px] text-[#8A857B]">Optional:</span>
                        {rule.secondaryFields.map((field) => (
                          <span
                            key={field}
                            className="px-2 py-0.5 rounded-md bg-[#FAF8F5] text-[#78716C] border border-[#E8E4DC] font-mono text-[10px]"
                          >
                            {MEASUREMENT_FIELD_LABELS[field] || field}
                          </span>
                        ))}
                      </div>
                    )}
                  </div>
                ) : (
                  <span className="text-xs text-[#78716C] italic">
                    Universal default spans (Chest, Waist, Hips, Length).
                  </span>
                )}
              </div>
            </div>
          );
        })}
      </div>

      {/* Modal */}
      {isModalOpen && (
        <div className="fixed inset-0 z-50 bg-[#141413]/50 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white border border-[#E8E4DC] rounded-3xl max-w-md w-full p-6 sm:p-8 space-y-5 shadow-2xl animate-in zoom-in-95">
            <div className="flex items-center justify-between pb-3 border-b border-[#F0ECE1]">
              <h2 className="text-lg font-serif font-bold text-[#141413]">
                Add Clothing Category
              </h2>
              <button
                type="button"
                onClick={() => setIsModalOpen(false)}
                className="text-[#78716C] hover:text-[#141413]"
              >
                <X className="w-5 h-5" />
              </button>
            </div>

            <form onSubmit={handleCreateCategory} className="space-y-4">
              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#141413]">
                  Category Name <span className="text-[#A04030]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={name}
                  onChange={(e) => handleNameChange(e.target.value)}
                  placeholder="e.g. Knitwear & Cardigans"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#141413]">
                  Slug <span className="text-[#A04030]">*</span>
                </label>
                <input
                  type="text"
                  required
                  value={slug}
                  onChange={(e) => setSlug(e.target.value)}
                  placeholder="e.g. knitwear-cardigans"
                  className="w-full px-3.5 py-2 rounded-xl border border-[#DDD6C8] bg-white font-mono text-xs text-[#141413] focus:outline-hidden focus:border-[#141413]"
                />
              </div>

              <div className="space-y-1">
                <label className="text-xs font-semibold text-[#141413]">
                  Description
                </label>
                <textarea
                  rows={3}
                  value={description}
                  onChange={(e) => setDescription(e.target.value)}
                  placeholder="Garment types encompassed by this classification..."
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
                  {isSubmitting ? "Creating..." : "Save Category"}
                </button>
              </div>
            </form>
          </div>
        </div>
      )}
    </div>
  );
}
