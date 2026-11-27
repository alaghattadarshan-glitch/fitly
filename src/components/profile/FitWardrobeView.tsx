"use client";

import React, { useState, useTransition } from "react";
import { WardrobeItemRow } from "@/lib/db/repositories/wardrobeRepository";
import { addWardrobeItemAction, deleteWardrobeItemAction } from "@/app/actions/wardrobeActions";
import { Shirt, Plus, Trash2, Calendar, Tag, AlertCircle } from "lucide-react";

interface FitWardrobeViewProps {
  initialItems: WardrobeItemRow[];
  isAuthenticated: boolean;
}

const CATEGORIES = ["t-shirts", "shirts", "hoodies", "jackets", "jeans", "trousers", "shorts", "dresses", "other"];
const FIT_PREFS = ["Slim", "Regular", "Relaxed", "Oversized"] as const;
const FEEDBACK_OPTIONS = [
  { value: "perfect", label: "Perfect Fit" },
  { value: "slightly_tight", label: "Slightly Tight" },
  { value: "slightly_loose", label: "Slightly Loose" },
  { value: "too_tight", label: "Too Tight" },
  { value: "too_loose", label: "Too Loose" },
] as const;

export function FitWardrobeView({ initialItems, isAuthenticated }: FitWardrobeViewProps) {
  const [items, setItems] = useState<WardrobeItemRow[]>(initialItems);
  const [brandName, setBrandName] = useState("");
  const [productName, setProductName] = useState("");
  const [category, setCategory] = useState("t-shirts");
  const [sizePurchased, setSizePurchased] = useState("");
  const [fitPreference, setFitPreference] = useState<(typeof FIT_PREFS)[number]>("Regular");
  const [fitFeedback, setFitFeedback] = useState<WardrobeItemRow["fit_feedback"]>("perfect");
  const [purchaseDate, setPurchaseDate] = useState("");
  const [notes, setNotes] = useState("");
  const [error, setError] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  function handleAdd(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startTransition(async () => {
      const res = await addWardrobeItemAction({
        brandName,
        productName,
        category,
        sizePurchased,
        fitPreference,
        fitFeedback,
        purchaseDate: purchaseDate || null,
        notes: notes || null,
      });
      if (!res.success || !res.item) {
        setError(res.error || "Failed to add garment.");
        return;
      }
      setItems((prev) => [res.item!, ...prev]);
      setBrandName("");
      setProductName("");
      setSizePurchased("");
      setPurchaseDate("");
      setNotes("");
    });
  }

  function handleDelete(id: string) {
    startTransition(async () => {
      const res = await deleteWardrobeItemAction(id);
      if (res.success) {
        setItems((prev) => prev.filter((i) => i.id !== id));
      }
    });
  }

  return (
    <div className="space-y-8">
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="space-y-1.5">
          <div className="inline-flex items-center gap-2 px-3 py-1 bg-[#FAF8F5] border border-[#E8E4DC] rounded-full text-xs font-mono text-[#967046]">
            <Shirt className="w-3.5 h-3.5" />
            <span>My Fit Wardrobe</span>
          </div>
          <h1 className="text-3xl font-serif font-bold text-[#141413]">
            Owned Garments &amp; Fit History
          </h1>
          <p className="text-sm text-[#5C574F] max-w-2xl">
            Record garments you already own or have purchased across brands to track what sizes fit best and refine future recommendations.
          </p>
        </div>
        <div className="text-right">
          <span className="text-2xl font-mono font-bold text-[#141413]">{items.length}</span>
          <span className="block text-xs text-[#78716C]">Saved Garments</span>
        </div>
      </div>

      {!isAuthenticated && (
        <div className="p-4 rounded-xl bg-amber-50 border border-amber-200 text-amber-900 text-xs flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>Sign in to persist garments to your personal FITLY wardrobe.</span>
        </div>
      )}

      {/* Add Garment Form */}
      <form
        onSubmit={handleAdd}
        className="bg-white border border-[#E8E4DC] rounded-2xl p-6 space-y-5 shadow-xs"
      >
        <h2 className="text-lg font-serif font-bold text-[#141413] flex items-center gap-2">
          <Plus className="w-4 h-4 text-[#967046]" />
          <span>Add Garment to Wardrobe</span>
        </h2>

        {error && (
          <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-800 text-xs flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#141413]">Brand *</label>
            <input
              type="text"
              required
              value={brandName}
              onChange={(e) => setBrandName(e.target.value)}
              placeholder="e.g. Zara, Uniqlo, Levi's"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4DC] text-sm focus:outline-hidden focus:border-[#141413]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#141413]">Product Name *</label>
            <input
              type="text"
              required
              value={productName}
              onChange={(e) => setProductName(e.target.value)}
              placeholder="e.g. Heavyweight Crew T-Shirt"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4DC] text-sm focus:outline-hidden focus:border-[#141413]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#141413]">Category</label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4DC] text-sm bg-white focus:outline-hidden focus:border-[#141413]"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {c}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#141413]">Size Purchased *</label>
            <input
              type="text"
              required
              value={sizePurchased}
              onChange={(e) => setSizePurchased(e.target.value)}
              placeholder="e.g. M, L, 32"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4DC] text-sm font-mono focus:outline-hidden focus:border-[#141413]"
            />
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#141413]">Fit Preference</label>
            <select
              value={fitPreference}
              onChange={(e) => setFitPreference(e.target.value as (typeof FIT_PREFS)[number])}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4DC] text-sm bg-white focus:outline-hidden focus:border-[#141413]"
            >
              {FIT_PREFS.map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#141413]">Actual Fit Feedback</label>
            <select
              value={fitFeedback || "perfect"}
              onChange={(e) => setFitFeedback(e.target.value as WardrobeItemRow["fit_feedback"])}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4DC] text-sm bg-white focus:outline-hidden focus:border-[#141413]"
            >
              {FEEDBACK_OPTIONS.map((f) => (
                <option key={f.value} value={f.value}>
                  {f.label}
                </option>
              ))}
            </select>
          </div>
          <div className="space-y-1">
            <label className="text-xs font-semibold text-[#141413]">Purchase Date (Optional)</label>
            <input
              type="date"
              value={purchaseDate}
              onChange={(e) => setPurchaseDate(e.target.value)}
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4DC] text-sm focus:outline-hidden focus:border-[#141413]"
            />
          </div>
          <div className="sm:col-span-2 space-y-1">
            <label className="text-xs font-semibold text-[#141413]">Notes (Optional)</label>
            <input
              type="text"
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              placeholder="e.g. Sleeves slightly long, chest feels ideal after wash"
              className="w-full px-3.5 py-2 rounded-xl border border-[#E8E4DC] text-sm focus:outline-hidden focus:border-[#141413]"
            />
          </div>
        </div>

        <div className="flex justify-end">
          <button
            type="submit"
            disabled={isPending}
            className="w-full sm:w-auto min-h-[44px] px-6 py-2.5 rounded-md bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors disabled:opacity-50 cursor-pointer"
          >
            {isPending ? "Saving..." : "Save to Fit Wardrobe"}
          </button>
        </div>
      </form>

      {/* Saved Items List */}
      {items.length === 0 ? (
        <div className="bg-white border border-dashed border-[#E8E4DC] rounded-2xl p-10 text-center space-y-2">
          <p className="text-sm font-semibold text-[#141413]">Your Fit Wardrobe is empty</p>
          <p className="text-xs text-[#78716C]">
            Add garments you own above to build a cross-brand reference library.
          </p>
        </div>
      ) : (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {items.map((item) => (
            <div
              key={item.id}
              className="bg-white border border-[#E8E4DC] rounded-2xl p-5 flex flex-col justify-between gap-4 shadow-xs"
            >
              <div className="flex items-start justify-between gap-3">
                <div>
                  <div className="flex items-center gap-2 text-xs text-[#967046] font-semibold uppercase tracking-wider">
                    <Tag className="w-3 h-3" />
                    <span>{item.brand_name}</span>
                    <span>•</span>
                    <span>{item.category}</span>
                  </div>
                  <h3 className="text-base font-serif font-bold text-[#141413] mt-1">
                    {item.product_name}
                  </h3>
                </div>
                <span className="px-3 py-1 rounded-full bg-[#141413] text-white font-mono text-xs font-bold">
                  Size {item.size_purchased}
                </span>
              </div>

              <div className="flex flex-wrap items-center gap-2 text-xs">
                <span className="px-2.5 py-1 rounded-md bg-[#FAF8F5] border border-[#E8E4DC] text-[#5C574F]">
                  Preference: <strong>{item.fit_preference}</strong>
                </span>
                {item.fit_feedback && (
                  <span className="px-2.5 py-1 rounded-md bg-emerald-50 border border-emerald-200 text-emerald-800 capitalize">
                    {item.fit_feedback.replace(/_/g, " ")}
                  </span>
                )}
                {item.purchase_date && (
                  <span className="inline-flex items-center gap-1 text-[#78716C]">
                    <Calendar className="w-3 h-3" />
                    {item.purchase_date}
                  </span>
                )}
              </div>

              {item.notes && <p className="text-xs text-[#5C574F] italic">&ldquo;{item.notes}&rdquo;</p>}

              <div className="flex justify-end pt-2 border-t border-[#F0ECE1]">
                <button
                  type="button"
                  onClick={() => handleDelete(item.id)}
                  className="text-xs text-rose-700 hover:text-rose-900 inline-flex items-center gap-1 cursor-pointer"
                >
                  <Trash2 className="w-3.5 h-3.5" />
                  <span>Remove</span>
                </button>
              </div>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
