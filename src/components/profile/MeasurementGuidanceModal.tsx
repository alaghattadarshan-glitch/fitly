"use client";

import React, { useEffect } from "react";
import { MeasurementKey, MeasurementUnit } from "@/types";
import { MEASUREMENT_CATALOGUE } from "@/lib/measurements";

interface MeasurementGuidanceModalProps {
  measurementKey: MeasurementKey | null;
  unit: MeasurementUnit;
  isOpen: boolean;
  onClose: () => void;
}

export function MeasurementGuidanceModal({
  measurementKey,
  unit,
  isOpen,
  onClose,
}: MeasurementGuidanceModalProps) {
  // Close on Escape key press
  useEffect(() => {
    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === "Escape") onClose();
    }
    if (isOpen) {
      window.addEventListener("keydown", handleKeyDown);
    }
    return () => window.removeEventListener("keydown", handleKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen || !measurementKey) return null;

  const guidance = MEASUREMENT_CATALOGUE[measurementKey];
  if (!guidance) return null;

  const isWeight = measurementKey === "weight_kg";
  const validRangeText = isWeight
    ? unit === "in"
      ? "44 – 880 lbs"
      : "20 – 400 kg"
    : unit === "in"
    ? `${guidance.minIn} – ${guidance.maxIn} inches`
    : `${guidance.minCm} – ${guidance.maxCm} centimeters`;

  return (
    <div
      role="dialog"
      aria-modal="true"
      aria-labelledby="guidance-title"
      className="fixed inset-0 z-50 flex items-center justify-center p-4 sm:p-6 bg-[#141413]/60 backdrop-blur-xs animate-in fade-in duration-200"
      onClick={onClose}
    >
      <div
        className="bg-white rounded-2xl max-w-lg w-full border border-[#E8E4DC] shadow-2xl p-6 sm:p-8 overflow-hidden text-[#141413] relative animate-in zoom-in-95 duration-200 max-h-[90vh] overflow-y-auto"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Close Button */}
        <button
          type="button"
          onClick={onClose}
          aria-label="Close guidance dialog"
          className="absolute top-5 right-5 w-8 h-8 rounded-full bg-[#FAF8F5] border border-[#E8E4DC] flex items-center justify-center text-[#5C574F] hover:text-[#141413] hover:bg-[#F0ECE1] transition-colors"
        >
          <svg className="w-4 h-4" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
          </svg>
        </button>

        {/* Header */}
        <div className="pr-8">
          <span className="text-[11px] font-semibold uppercase tracking-wider text-[#967046] block mb-1">
            Fit Measurement Guidance
          </span>
          <h2 id="guidance-title" className="text-2xl font-serif font-medium text-[#141413]">
            {guidance.label}
          </h2>
          <p className="text-sm text-[#5C574F] mt-1.5 leading-relaxed">
            {guidance.shortDescription}
          </p>
        </div>

        {/* Expected Range Badge */}
        <div className="mt-4 inline-flex items-center gap-2 px-3 py-1 bg-[#FAF8F5] border border-[#E8E4DC] rounded-full text-xs font-mono text-[#5C574F]">
          <span className="w-2 h-2 rounded-full bg-[#967046]" />
          <span>Expected Valid Range ({unit}): <strong className="text-[#141413]">{validRangeText}</strong></span>
        </div>

        {/* Section 1: Tape Placement */}
        <div className="mt-6 pt-5 border-t border-[#F0ECE1]">
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#F5F2EB] flex items-center justify-center text-sm shrink-0 text-[#967046]">
              📐
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                Where to Position the Tape
              </h4>
              <p className="text-sm text-[#4A4740] mt-1 leading-relaxed">
                {guidance.tapePlacement}
              </p>
            </div>
          </div>
        </div>

        {/* Section 2: Stance & Posture */}
        <div className="mt-5">
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#F5F2EB] flex items-center justify-center text-sm shrink-0 text-[#967046]">
              🧘
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                Stance & Body Posture
              </h4>
              <p className="text-sm text-[#4A4740] mt-1 leading-relaxed">
                {guidance.bodyPosture}
              </p>
            </div>
          </div>
        </div>

        {/* Section 3: Step Instructions */}
        <div className="mt-5">
          <div className="flex items-start gap-3">
            <div className="w-7 h-7 rounded-lg bg-[#F5F2EB] flex items-center justify-center text-sm shrink-0 text-[#967046]">
              ℹ️
            </div>
            <div>
              <h4 className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                Detailed Instructions
              </h4>
              <p className="text-sm text-[#4A4740] mt-1 leading-relaxed">
                {guidance.instructions}
              </p>
            </div>
          </div>
        </div>

        {/* Section 4: Common Mistakes to Avoid */}
        {guidance.commonMistakes.length > 0 && (
          <div className="mt-5 bg-[#FAF8F5] border border-[#EFECE6] p-4 rounded-xl">
            <h4 className="text-xs font-semibold uppercase tracking-wider text-[#A04030] flex items-center gap-1.5 mb-2">
              <svg className="w-3.5 h-3.5 shrink-0" fill="currentColor" viewBox="0 0 20 20">
                <path fillRule="evenodd" d="M8.257 3.099c.765-1.36 2.722-1.36 3.486 0l5.58 9.92c.75 1.334-.213 2.98-1.742 2.98H4.42c-1.53 0-2.493-1.646-1.743-2.98l5.58-9.92zM11 13a1 1 0 11-2 0 1 1 0 012 0zm-1-8a1 1 0 00-1 1v3a1 1 0 002 0V6a1 1 0 00-1-1z" clipRule="evenodd" />
              </svg>
              Common Mistakes to Avoid
            </h4>
            <ul className="space-y-1.5 text-xs text-[#5C574F]">
              {guidance.commonMistakes.map((mistake, idx) => (
                <li key={idx} className="flex items-start gap-2">
                  <span className="text-[#A04030] font-bold">•</span>
                  <span>{mistake}</span>
                </li>
              ))}
            </ul>
          </div>
        )}

        {/* Action Button */}
        <div className="mt-6 pt-4 border-t border-[#F0ECE1] flex justify-end">
          <button
            type="button"
            onClick={onClose}
            className="px-5 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors"
          >
            Understood, Got It
          </button>
        </div>
      </div>
    </div>
  );
}
