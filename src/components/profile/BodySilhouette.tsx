"use client";

import React, { useState } from "react";
import { MeasurementKey, MeasurementUnit } from "@/types";
import {
  MEASUREMENT_CATALOGUE,
  formatMeasurementValue,
} from "@/lib/measurements";

interface BodySilhouetteProps {
  measurements: Partial<Record<MeasurementKey, number | null>>;
  unit: MeasurementUnit;
  onSelectPoint?: (key: MeasurementKey) => void;
}

interface HotspotPoint {
  key: MeasurementKey;
  label: string;
  x: number; // percentage in SVG coordinate space (0 - 400)
  y: number; // percentage in SVG coordinate space (0 - 800)
  labelSide: "left" | "right";
}

const SILHOUETTE_POINTS: HotspotPoint[] = [
  { key: "height_cm", label: "Height", x: 200, y: 35, labelSide: "right" },
  { key: "shoulder_width_cm", label: "Shoulders", x: 135, y: 195, labelSide: "left" },
  { key: "chest_cm", label: "Chest", x: 200, y: 245, labelSide: "right" },
  { key: "waist_cm", label: "Waist", x: 200, y: 330, labelSide: "left" },
  { key: "hips_cm", label: "Hips", x: 200, y: 410, labelSide: "right" },
  { key: "inseam_cm", label: "Inseam", x: 215, y: 560, labelSide: "left" },
];

export function BodySilhouette({
  measurements,
  unit,
  onSelectPoint,
}: BodySilhouetteProps) {
  const [activeKey, setActiveKey] = useState<MeasurementKey | null>("chest_cm");

  const selectedGuidance = activeKey ? MEASUREMENT_CATALOGUE[activeKey] : null;
  const selectedValue = activeKey ? measurements[activeKey] : null;

  return (
    <div className="bg-[#FAF8F5] border border-[#E8E4DC] rounded-2xl p-6 lg:p-8 flex flex-col md:flex-row gap-8 items-center shadow-xs">
      {/* SVG Silhouette Interactive Diagram */}
      <div className="relative w-full max-w-[320px] aspect-[1/2] flex items-center justify-center select-none">
        <svg
          viewBox="0 0 400 800"
          className="w-full h-full drop-shadow-sm"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          {/* Subtle Silhouette Outline (Universal Minimalist Human Proportion) */}
          <g className="stroke-[#CFC8BC] fill-[#F5F2EB]/60" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round">
            {/* Head */}
            <ellipse cx="200" cy="95" rx="34" ry="44" />
            
            {/* Neck */}
            <path d="M185 137 C185 155, 175 168, 155 178" />
            <path d="M215 137 C215 155, 225 168, 245 178" />

            {/* Shoulders & Torso */}
            <path d="M155 178 L125 195 C118 200, 114 212, 116 225 L126 315 C128 328, 134 336, 142 336 L152 336 C165 336, 170 348, 168 368 L160 410 C154 440, 165 470, 174 485 L182 720 C183 738, 170 750, 156 752 L150 753" />
            <path d="M245 178 L275 195 C282 200, 286 212, 284 225 L274 315 C272 328, 266 336, 258 336 L248 336 C235 336, 230 348, 232 368 L240 410 C246 440, 235 470, 226 485 L218 720 C217 738, 230 750, 244 752 L250 753" />

            {/* Inner Leg & Crotch Inseam */}
            <path d="M185 490 C194 482, 206 482, 215 490 L204 748" />
            <path d="M196 748 L204 748" />
          </g>

          {/* Dimension Guide Lines */}
          {/* Height bracket */}
          <path
            d="M50 40 L40 40 L40 760 L50 760"
            stroke="#967046"
            strokeWidth="1.5"
            strokeDasharray="4 4"
          />
          <text x="32" y="405" fill="#967046" fontSize="12" fontFamily="sans-serif" textAnchor="end" className="font-mono">
            Height
          </text>

          {/* Shoulder line */}
          <line x1="125" y1="195" x2="275" y2="195" stroke="#967046" strokeWidth="1.5" strokeDasharray="3 3" />
          
          {/* Chest line */}
          <line x1="130" y1="245" x2="270" y2="245" stroke="#967046" strokeWidth="1.5" strokeDasharray="3 3" />

          {/* Waist line */}
          <line x1="150" y1="330" x2="250" y2="330" stroke="#967046" strokeWidth="1.5" strokeDasharray="3 3" />

          {/* Hip line */}
          <line x1="145" y1="410" x2="255" y2="410" stroke="#967046" strokeWidth="1.5" strokeDasharray="3 3" />

          {/* Inseam line */}
          <line x1="202" y1="485" x2="202" y2="745" stroke="#967046" strokeWidth="1.5" strokeDasharray="3 3" />

          {/* Interactive Target Pins */}
          {SILHOUETTE_POINTS.map((pt) => {
            const isSelected = activeKey === pt.key;
            const hasVal = measurements[pt.key] !== null && measurements[pt.key] !== undefined;

            return (
              <g
                key={pt.key}
                className="cursor-pointer group"
                onClick={() => {
                  setActiveKey(pt.key);
                  if (onSelectPoint) onSelectPoint(pt.key);
                }}
              >
                {/* Active Ring Animation */}
                {isSelected && (
                  <circle
                    cx={pt.x}
                    cy={pt.y}
                    r="14"
                    className="stroke-[#967046] fill-[#967046]/20 animate-ping opacity-75"
                    strokeWidth="1.5"
                  />
                )}
                {/* Pin Base */}
                <circle
                  cx={pt.x}
                  cy={pt.y}
                  r="8"
                  className={`transition-all duration-200 ${
                    isSelected
                      ? "fill-[#967046] stroke-white stroke-2 shadow-md"
                      : hasVal
                      ? "fill-[#141413] group-hover:fill-[#967046] stroke-white stroke-2"
                      : "fill-[#DDD6C8] stroke-white stroke-2 group-hover:fill-[#967046]"
                  }`}
                />
                <circle cx={pt.x} cy={pt.y} r="3" className="fill-white" />
              </g>
            );
          })}
        </svg>
      </div>

      {/* Selected Measurement Detail Drawer */}
      <div className="flex-1 w-full bg-white border border-[#E8E4DC] rounded-xl p-6 shadow-xs">
        {selectedGuidance ? (
          <div>
            <div className="flex items-center justify-between pb-3 border-b border-[#F0ECE1]">
              <div>
                <span className="text-[11px] font-semibold tracking-wider uppercase text-[#967046]">
                  {selectedGuidance.category.toUpperCase()} MEASUREMENT
                </span>
                <h3 className="text-xl font-serif font-medium text-[#141413]">
                  {selectedGuidance.label}
                </h3>
              </div>
              <div className="text-right">
                <span className="text-xs text-[#8A857B] block">Saved Value</span>
                <span className="text-lg font-mono font-medium text-[#141413]">
                  {formatMeasurementValue(selectedValue, selectedGuidance.key, unit)}
                </span>
              </div>
            </div>

            <p className="mt-4 text-sm text-[#4A4740] leading-relaxed">
              {selectedGuidance.shortDescription}
            </p>

            <div className="mt-5 space-y-3 bg-[#FAF8F5] p-4 rounded-lg border border-[#EFECE6] text-xs">
              <div>
                <span className="font-semibold text-[#141413] block mb-1">
                  📐 Placement
                </span>
                <p className="text-[#5C574F]">{selectedGuidance.tapePlacement}</p>
              </div>

              <div>
                <span className="font-semibold text-[#141413] block mb-1">
                  🧘 Stance & Posture
                </span>
                <p className="text-[#5C574F]">{selectedGuidance.bodyPosture}</p>
              </div>
            </div>

            <div className="mt-6 flex flex-wrap gap-2 pt-4 border-t border-[#F0ECE1]">
              {SILHOUETTE_POINTS.map((pt) => (
                <button
                  key={pt.key}
                  type="button"
                  onClick={() => {
                    setActiveKey(pt.key);
                    if (onSelectPoint) onSelectPoint(pt.key);
                  }}
                  className={`px-3 py-1.5 rounded-full text-xs font-medium transition-all ${
                    activeKey === pt.key
                      ? "bg-[#141413] text-white shadow-xs"
                      : "bg-[#F5F2EB] text-[#5C574F] hover:bg-[#EBE6DC]"
                  }`}
                >
                  {pt.label}
                </button>
              ))}
            </div>
          </div>
        ) : (
          <div className="text-center py-12 text-[#8A857B]">
            <p>Select any measurement marker on the silhouette to inspect placement and details.</p>
          </div>
        )}
      </div>
    </div>
  );
}
