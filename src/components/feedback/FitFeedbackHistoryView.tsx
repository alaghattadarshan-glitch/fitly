"use client";

import React, { useState, useTransition } from "react";
import Link from "next/link";
import {
  Sparkles,
  RotateCcw,
  RefreshCw,
  Trash2,
  AlertCircle,
  ShieldCheck,
} from "lucide-react";
import { FitFeedback, FitFeedbackRating, DimensionalFitRating } from "@/types";
import { deleteFitFeedbackAction } from "@/app/actions/fitFeedbackActions";

interface FitFeedbackHistoryViewProps {
  initialFeedback: FitFeedback[];
}

export function FitFeedbackHistoryView({ initialFeedback }: FitFeedbackHistoryViewProps) {
  const [feedbackList, setFeedbackList] = useState<FitFeedback[]>(initialFeedback);
  const [deletingId, setDeletingId] = useState<string | null>(null);
  const [errorMsg, setErrorMsg] = useState<string | null>(null);
  const [isPending, startTransition] = useTransition();

  const handleDelete = (id: string) => {
    if (!confirm("Are you sure you want to remove this fit feedback? Your calibrated sizing preferences will be updated.")) {
      return;
    }

    setDeletingId(id);
    setErrorMsg(null);

    startTransition(async () => {
      const res = await deleteFitFeedbackAction(id);
      if (res.success) {
        setFeedbackList((prev) => prev.filter((item) => item.id !== id));
      } else {
        setErrorMsg(res.error ?? "Failed to delete feedback record.");
      }
      setDeletingId(null);
    });
  };

  const totalFeedback = feedbackList.length;
  const verifiedCount = feedbackList.filter((f) => f.purchaseConfirmed).length;
  const returnedCount = feedbackList.filter((f) => f.returned).length;
  const perfectCount = feedbackList.filter((f) => f.overallFit === "Perfect").length;

  return (
    <div className="space-y-6">
      {/* Header Stat Strip */}
      <div className="grid grid-cols-2 md:grid-cols-4 gap-3">
        <div className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-4">
          <p className="text-[11px] font-medium text-[#66615A] uppercase tracking-wider">Submissions</p>
          <p className="text-2xl font-bold font-serif text-[#141413] mt-1">{totalFeedback}</p>
        </div>
        <div className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-4">
          <p className="text-[11px] font-medium text-[#66615A] uppercase tracking-wider">Perfect Fits</p>
          <p className="text-2xl font-bold font-serif text-emerald-800 mt-1">{perfectCount}</p>
        </div>
        <div className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-4">
          <p className="text-[11px] font-medium text-[#66615A] uppercase tracking-wider">Verified Orders</p>
          <p className="text-2xl font-bold font-serif text-[#141413] mt-1">{verifiedCount}</p>
        </div>
        <div className="bg-[#FAF8F5] border border-[#E8E3D9] rounded-xl p-4">
          <p className="text-[11px] font-medium text-[#66615A] uppercase tracking-wider">Returns / Exchanges</p>
          <p className="text-2xl font-bold font-serif text-amber-800 mt-1">{returnedCount}</p>
        </div>
      </div>

      {errorMsg && (
        <div className="p-3 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700 flex items-center gap-2">
          <AlertCircle className="w-4 h-4 shrink-0" />
          {errorMsg}
        </div>
      )}

      {/* Main List */}
      {feedbackList.length === 0 ? (
        <div className="text-center py-16 bg-white border border-[#E8E3D9] rounded-2xl p-8 space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center mx-auto">
            <Sparkles className="w-6 h-6 text-[#967046]" />
          </div>
          <div className="space-y-1">
            <h3 className="text-base font-bold font-serif text-[#141413]">No Fit Feedback Yet</h3>
            <p className="text-xs text-[#66615A] max-w-md mx-auto">
              Whenever you receive or try on clothing recommended by FITLY, report how it fit.
              Your submissions help tailor your future recommendations without altering your true body measurements.
            </p>
          </div>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Link
              href="/dashboard/recommendations"
              className="px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-colors"
            >
              Review Recommendations
            </Link>
            <Link
              href="/find-my-size"
              className="px-4 py-2 bg-[#FAF8F5] border border-[#E8E3D9] text-[#141413] text-xs font-semibold rounded-lg hover:border-[#141413] transition-colors"
            >
              Find My Size from Link
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {feedbackList.map((item) => (
            <FeedbackCard
              key={item.id}
              item={item}
              onDelete={handleDelete}
              isDeleting={deletingId === item.id && isPending}
            />
          ))}
        </div>
      )}
    </div>
  );
}

function FeedbackCard({
  item,
  onDelete,
  isDeleting,
}: {
  item: FitFeedback;
  onDelete: (id: string) => void;
  isDeleting: boolean;
}) {
  const overallBadge = getOverallFitBadge(item.overallFit);

  return (
    <div className="bg-white border border-[#E8E3D9] rounded-xl p-5 space-y-4 hover:border-[#D1C9BE] transition-colors">
      <div className="flex items-start justify-between gap-3">
        <div className="space-y-1">
          <div className="flex items-center gap-2 flex-wrap">
            <span className={`px-2.5 py-0.5 rounded-full text-xs font-semibold ${overallBadge.className}`}>
              {item.overallFit}
            </span>
            <span className="text-xs font-semibold text-[#141413] bg-[#FAF8F5] border border-[#E8E3D9] px-2 py-0.5 rounded-md">
              Purchased Size: {item.purchasedSize}
            </span>
            {item.purchaseConfirmed && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-emerald-800 bg-emerald-50 border border-emerald-200 px-2 py-0.5 rounded-full">
                <ShieldCheck className="w-3 h-3" />
                Verified Purchase
              </span>
            )}
            {item.returned && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-rose-800 bg-rose-50 border border-rose-200 px-2 py-0.5 rounded-full">
                <RotateCcw className="w-3 h-3" />
                Returned
              </span>
            )}
            {item.exchanged && (
              <span className="inline-flex items-center gap-1 text-[11px] font-medium text-amber-800 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-full">
                <RefreshCw className="w-3 h-3" />
                Exchanged
              </span>
            )}
          </div>
          <p className="text-[11px] text-[#66615A] pt-1">
            Submitted {formatDate(item.createdAt)} · Source: {item.feedbackSource.replace("_", " ")}
          </p>
        </div>

        <button
          type="button"
          onClick={() => onDelete(item.id)}
          disabled={isDeleting}
          className="text-[#66615A] hover:text-rose-600 p-1.5 rounded-md hover:bg-rose-50 transition-colors disabled:opacity-50"
          title="Delete feedback"
        >
          <Trash2 className="w-4 h-4" />
        </button>
      </div>

      {/* Dimensional Breakdown Grid */}
      <div className="pt-2 border-t border-[#F0EDE7]">
        <p className="text-[10px] font-semibold text-[#66615A] uppercase tracking-wider mb-2">
          Anatomical Dimensions
        </p>
        <div className="flex flex-wrap gap-2">
          {item.chestFit && <DimensionPill label="Chest" value={item.chestFit} />}
          {item.waistFit && <DimensionPill label="Waist" value={item.waistFit} />}
          {item.hipFit && <DimensionPill label="Hips" value={item.hipFit} />}
          {item.shoulderFit && <DimensionPill label="Shoulders" value={item.shoulderFit} />}
          {item.sleeveFit && <DimensionPill label="Sleeves" value={item.sleeveFit} />}
          {item.lengthFit && <DimensionPill label="Length" value={item.lengthFit} />}
          {item.inseamFit && <DimensionPill label="Inseam" value={item.inseamFit} />}
        </div>
      </div>

      {/* Customer Comments or Fabric Comfort */}
      {(item.fabricComfort || item.feedbackNotes) && (
        <div className="pt-2 border-t border-[#F0EDE7] space-y-1">
          {item.fabricComfort && (
            <p className="text-xs text-[#66615A]">
              <span className="font-semibold text-[#141413]">Fabric Feel:</span> {item.fabricComfort}
            </p>
          )}
          {item.feedbackNotes && (
            <p className="text-xs italic text-[#141413] bg-[#FAF8F5] p-2.5 rounded-lg border border-[#E8E3D9]">
              &ldquo;{item.feedbackNotes}&rdquo;
            </p>
          )}
        </div>
      )}
    </div>
  );
}

function DimensionPill({ label, value }: { label: string; value: DimensionalFitRating }) {
  if (value === "Not applicable") return null;

  let colorClasses = "bg-[#FAF8F5] text-[#66615A] border-[#E8E3D9]";
  if (value === "Perfect") {
    colorClasses = "bg-emerald-50 text-emerald-800 border-emerald-200";
  } else if (value.includes("tight")) {
    colorClasses = "bg-amber-50 text-amber-800 border-amber-200";
  } else if (value.includes("loose")) {
    colorClasses = "bg-sky-50 text-sky-800 border-sky-200";
  }

  return (
    <span className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md text-[11px] font-medium border ${colorClasses}`}>
      <span>{label}:</span>
      <span className="font-semibold">{value}</span>
    </span>
  );
}

function getOverallFitBadge(fit: FitFeedbackRating): { className: string } {
  switch (fit) {
    case "Perfect":
      return { className: "bg-emerald-100 text-emerald-900 border border-emerald-300" };
    case "Slightly tight":
      return { className: "bg-amber-100 text-amber-900 border border-amber-300" };
    case "Too tight":
      return { className: "bg-rose-100 text-rose-900 border border-rose-300" };
    case "Slightly loose":
      return { className: "bg-sky-100 text-sky-900 border border-sky-300" };
    case "Too loose":
      return { className: "bg-indigo-100 text-indigo-900 border border-indigo-300" };
    case "Unsure":
    default:
      return { className: "bg-gray-100 text-gray-800 border border-gray-300" };
  }
}

function formatDate(iso: string): string {
  try {
    return new Intl.DateTimeFormat("en-US", { dateStyle: "medium" }).format(new Date(iso));
  } catch {
    return iso;
  }
}
