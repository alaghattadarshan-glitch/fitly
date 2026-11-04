"use client";

import React, { useState } from "react";
import Link from "next/link";
import {
  MeasurementKey,
  MeasurementUnit,
  BodyMeasurementHistoryRecord,
} from "@/types";
import {
  calculateMeasurementDeltas,
} from "@/lib/measurements";
import {
  Calendar,
  ArrowLeft,
  ChevronDown,
  ChevronUp,
  Clock,
  ArrowUpRight,
  ArrowDownRight,
  Minus,
} from "lucide-react";

interface MeasurementHistoryViewProps {
  currentMeasurements: Partial<Record<MeasurementKey, number | null>> | null;
  historyRecords: BodyMeasurementHistoryRecord[];
  initialUnit?: MeasurementUnit;
}

export function MeasurementHistoryView({
  currentMeasurements,
  historyRecords,
  initialUnit = "cm",
}: MeasurementHistoryViewProps) {
  const [unit, setUnit] = useState<MeasurementUnit>(initialUnit);
  const [expandedId, setExpandedId] = useState<string | null>(
    historyRecords[0]?.id || null
  );

  return (
    <div className="space-y-8 animate-in fade-in duration-300">
      {/* Top Header */}
      <div className="bg-white border border-[#E8E4DC] rounded-2xl p-6 sm:p-8 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-6">
        <div className="space-y-2">
          <Link
            href="/dashboard/body-profile"
            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#5C574F] hover:text-[#141413] transition-colors mb-1"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Body Profile</span>
          </Link>
          <div className="flex items-center gap-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#967046]">
              Immutable Audit Log
            </span>
          </div>
          <h1 className="text-3xl font-serif font-bold text-[#141413]">
            Measurement Version History
          </h1>
          <p className="text-sm text-[#5C574F] max-w-xl leading-relaxed">
            Every time you adjust your measurements, FITLY creates a snapshot so you can review changes across your tailoring journey.
          </p>
        </div>

        {/* Unit Toggle */}
        <div className="bg-[#FAF8F5] p-1 rounded-xl border border-[#E8E4DC] flex items-center self-start sm:self-auto">
          <button
            type="button"
            onClick={() => setUnit("cm")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              unit === "cm"
                ? "bg-[#141413] text-white shadow-xs"
                : "text-[#5C574F] hover:text-[#141413]"
            }`}
          >
            Metric (cm)
          </button>
          <button
            type="button"
            onClick={() => setUnit("in")}
            className={`px-3 py-1.5 text-xs font-semibold rounded-lg transition-all ${
              unit === "in"
                ? "bg-[#141413] text-white shadow-xs"
                : "text-[#5C574F] hover:text-[#141413]"
            }`}
          >
            Imperial (in)
          </button>
        </div>
      </div>

      {/* History Snapshots List */}
      {historyRecords.length === 0 ? (
        <div className="bg-white border border-[#E8E4DC] rounded-2xl p-12 text-center max-w-lg mx-auto shadow-xs space-y-4">
          <div className="w-12 h-12 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] mx-auto flex items-center justify-center text-[#967046]">
            <Clock className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-serif font-bold text-[#141413]">
            No Previous Versions Yet
          </h3>
          <p className="text-xs text-[#5C574F] leading-relaxed">
            Your current measurement profile is your initial version. When you update your measurements in the future, automatic snapshot cards will appear here with complete delta analysis.
          </p>
          <div className="pt-2">
            <Link
              href="/dashboard/body-profile/edit"
              className="inline-flex items-center gap-2 px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors"
            >
              <span>Edit Current Profile</span>
            </Link>
          </div>
        </div>
      ) : (
        <div className="space-y-4">
          {historyRecords.map((record, index) => {
            const isExpanded = expandedId === record.id;
            const deltas = currentMeasurements
              ? calculateMeasurementDeltas(
                  currentMeasurements,
                  record.snapshot,
                  unit
                )
              : [];

            const changedCount = deltas.filter((d) => d.hasChanged).length;
            const formattedDate = new Date(record.changedAt).toLocaleDateString(
              "en-US",
              {
                year: "numeric",
                month: "long",
                day: "numeric",
                hour: "2-digit",
                minute: "2-digit",
              }
            );

            return (
              <div
                key={record.id}
                className="bg-white border border-[#E8E4DC] rounded-2xl overflow-hidden shadow-xs transition-all"
              >
                {/* Snapshot Header Button */}
                <button
                  type="button"
                  onClick={() => setExpandedId(isExpanded ? null : record.id)}
                  className="w-full p-5 sm:p-6 text-left flex flex-col sm:flex-row sm:items-center justify-between gap-4 hover:bg-[#FAF8F5]/60 transition-colors cursor-pointer"
                >
                  <div className="flex items-center gap-4">
                    <div className="w-10 h-10 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] flex items-center justify-center text-[#141413] font-mono text-xs font-bold shrink-0">
                      v{historyRecords.length - index}
                    </div>
                    <div>
                      <div className="flex items-center gap-2">
                        <span className="text-xs font-semibold text-[#141413]">
                          Snapshot Captured
                        </span>
                        <span className="text-[11px] px-2 py-0.5 rounded-full bg-[#F0ECE1] text-[#5C574F] font-mono">
                          {changedCount} {changedCount === 1 ? "dimension changed" : "dimensions changed"}
                        </span>
                      </div>
                      <p className="text-xs text-[#78716C] mt-0.5 flex items-center gap-1.5">
                        <Calendar className="w-3.5 h-3.5" />
                        <span>{formattedDate}</span>
                      </p>
                    </div>
                  </div>

                  <div className="flex items-center gap-3 self-end sm:self-auto">
                    <span className="text-xs text-[#967046] font-semibold">
                      {isExpanded ? "Hide Snapshot" : "Inspect Snapshot"}
                    </span>
                    {isExpanded ? (
                      <ChevronUp className="w-4 h-4 text-[#967046]" />
                    ) : (
                      <ChevronDown className="w-4 h-4 text-[#967046]" />
                    )}
                  </div>
                </button>

                {/* Expanded Comparison Table */}
                {isExpanded && (
                  <div className="border-t border-[#F0ECE1] p-5 sm:p-6 bg-[#FAF8F5]/30 space-y-4 animate-in fade-in duration-200">
                    <div className="flex items-center justify-between text-xs text-[#5C574F]">
                      <span>Comparison vs. Active Current Measurements:</span>
                      <span className="font-mono text-[11px] text-[#78716C]">
                        Display: {unit === "cm" ? "Metric (cm / kg)" : "Imperial (in / lbs)"}
                      </span>
                    </div>

                    <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
                      {deltas.map((delta) => {
                        return (
                          <div
                            key={delta.key}
                            className="bg-white p-3.5 rounded-xl border border-[#E8E4DC] flex items-center justify-between shadow-2xs"
                          >
                            <div>
                              <span className="text-xs font-semibold text-[#141413] block">
                                {delta.label}
                              </span>
                              <div className="text-[11px] text-[#78716C] mt-0.5 font-mono">
                                Prev: {delta.previousDisplayValue !== null ? `${delta.previousDisplayValue} ${delta.unit}` : "—"} &rarr; Now: {delta.currentDisplayValue !== null ? `${delta.currentDisplayValue} ${delta.unit}` : "—"}
                              </div>
                            </div>

                            {/* Neutral Visual Delta Badge */}
                            <div>
                              {delta.direction === "increase" && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F5F2EB] border border-[#DDD6C8] text-xs font-mono font-medium text-[#141413]">
                                  <ArrowUpRight className="w-3 h-3 text-[#5C574F]" />
                                  <span>+{delta.deltaDisplay} {delta.unit}</span>
                                </span>
                              )}
                              {delta.direction === "decrease" && (
                                <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full bg-[#F5F2EB] border border-[#DDD6C8] text-xs font-mono font-medium text-[#141413]">
                                  <ArrowDownRight className="w-3 h-3 text-[#5C574F]" />
                                  <span>{delta.deltaDisplay} {delta.unit}</span>
                                </span>
                              )}
                              {delta.direction === "unchanged" && (
                                <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-white border border-[#E8E4DC] text-[11px] font-mono text-[#8A857B]">
                                  <Minus className="w-3 h-3 text-[#8A857B]" />
                                  <span>No change</span>
                                </span>
                              )}
                              {delta.direction === "added" && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F5F2EB] border border-[#DDD6C8] text-[10px] font-semibold text-[#141413] uppercase">
                                  + Newly added
                                </span>
                              )}
                              {delta.direction === "removed" && (
                                <span className="px-2 py-0.5 rounded-full bg-[#F5F2EB] border border-[#DDD6C8] text-[10px] font-semibold text-[#78716C] uppercase">
                                  Removed
                                </span>
                              )}
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
