"use client";

import React, { useState } from "react";
import { RefreshCw, Layers } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { FitPreference } from "@/types";

export function BodyProfileDemo() {
  const [chest, setChest] = useState(98);
  const [waist, setWaist] = useState(82);
  const [hips, setHips] = useState(99);
  const [inseam, setInseam] = useState(81);
  const [fitPref, setFitPref] = useState<FitPreference>("tailored");
  const [unit, setUnit] = useState<"cm" | "in">("cm");

  const fitOptions: { label: string; value: FitPreference }[] = [
    { label: "Tight", value: "tight" },
    { label: "Tailored", value: "tailored" },
    { label: "Regular", value: "regular" },
    { label: "Relaxed", value: "relaxed" },
    { label: "Oversized", value: "oversized" },
  ];

  // Dynamic calculations based on slider values
  const getZaraSize = () => {
    let base = "M";
    if (chest < 92) base = "S";
    else if (chest <= 96) base = fitPref === "relaxed" ? "L" : "M";
    else if (chest <= 104) base = fitPref === "tight" ? "M" : "L";
    else base = "XL";
    return base;
  };

  const getUniqloSize = () => {
    let base = "M";
    if (chest < 90) base = "S";
    else if (chest <= 98) base = fitPref === "oversized" ? "L" : "M";
    else if (chest <= 106) base = "L";
    else base = "XL";
    return base;
  };

  const getNikeSize = () => {
    let base = "M";
    if (chest < 93) base = "S";
    else if (chest <= 101) base = "M";
    else if (chest <= 109) base = "L";
    else base = "XL";
    return base;
  };

  const getLevisSize = () => {
    const waistInches = Math.round(waist / 2.54);
    const lengthInches = Math.round(inseam / 2.54);
    return `${waistInches}W × ${lengthInches}L`;
  };

  const resetDefaults = () => {
    setChest(98);
    setWaist(82);
    setHips(99);
    setInseam(81);
    setFitPref("tailored");
  };

  return (
    <div className="bg-white rounded-2xl border border-[#E8E3D9] p-6 sm:p-10 shadow-xs">
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-6 border-b border-[#E8E3D9]">
        <div>
          <div className="flex items-center gap-2">
            <h3 className="text-xl sm:text-2xl font-serif font-bold text-[#141413]">
              Universal Body Profile Studio
            </h3>
            <Badge variant="subtle" size="sm">
              Interactive
            </Badge>
          </div>
          <p className="text-xs sm:text-sm text-[#78716C] mt-1">
            Adjust the sliders below to see your universal measurements translated into live brand predictions.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <div className="bg-[#FAF8F5] p-1 rounded-md border border-[#E8E3D9] flex items-center">
            <button
              type="button"
              onClick={() => setUnit("cm")}
              className={`px-3 py-1 text-xs rounded font-medium transition-colors cursor-pointer ${
                unit === "cm"
                  ? "bg-[#141413] text-white shadow-2xs"
                  : "text-[#66615A] hover:text-[#141413]"
              }`}
            >
              Metric (cm)
            </button>
            <button
              type="button"
              onClick={() => setUnit("in")}
              className={`px-3 py-1 text-xs rounded font-medium transition-colors cursor-pointer ${
                unit === "in"
                  ? "bg-[#141413] text-white shadow-2xs"
                  : "text-[#66615A] hover:text-[#141413]"
              }`}
            >
              Imperial (in)
            </button>
          </div>
          <button
            type="button"
            onClick={resetDefaults}
            className="p-2 text-[#78716C] hover:text-[#141413] hover:bg-[#FAF8F5] rounded-md transition-colors border border-[#E8E3D9] cursor-pointer"
            title="Reset to defaults"
            aria-label="Reset sliders"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 pt-8 items-start">
        {/* Sliders Input Column */}
        <div className="lg:col-span-7 space-y-6">
          {/* Chest Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm font-medium">
              <span className="text-[#141413] flex items-center gap-1.5">
                Chest / Bust Circumference
              </span>
              <span className="font-serif font-bold text-base text-[#141413]">
                {unit === "cm" ? `${chest} cm` : `${(chest / 2.54).toFixed(1)} in`}
              </span>
            </div>
            <input
              type="range"
              min={80}
              max={125}
              value={chest}
              onChange={(e) => setChest(Number(e.target.value))}
              className="w-full accent-[#141413] cursor-pointer bg-[#FAF8F5] h-2 rounded-lg"
            />
            <div className="flex justify-between text-[10px] text-[#888279]">
              <span>80 cm (31.5 in)</span>
              <span>100 cm (39.4 in)</span>
              <span>125 cm (49.2 in)</span>
            </div>
          </div>

          {/* Waist Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm font-medium">
              <span className="text-[#141413]">Natural Waist</span>
              <span className="font-serif font-bold text-base text-[#141413]">
                {unit === "cm" ? `${waist} cm` : `${(waist / 2.54).toFixed(1)} in`}
              </span>
            </div>
            <input
              type="range"
              min={60}
              max={115}
              value={waist}
              onChange={(e) => setWaist(Number(e.target.value))}
              className="w-full accent-[#141413] cursor-pointer bg-[#FAF8F5] h-2 rounded-lg"
            />
            <div className="flex justify-between text-[10px] text-[#888279]">
              <span>60 cm (23.6 in)</span>
              <span>85 cm (33.5 in)</span>
              <span>115 cm (45.3 in)</span>
            </div>
          </div>

          {/* Hips Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm font-medium">
              <span className="text-[#141413]">Hip Circumference</span>
              <span className="font-serif font-bold text-base text-[#141413]">
                {unit === "cm" ? `${hips} cm` : `${(hips / 2.54).toFixed(1)} in`}
              </span>
            </div>
            <input
              type="range"
              min={75}
              max={130}
              value={hips}
              onChange={(e) => setHips(Number(e.target.value))}
              className="w-full accent-[#141413] cursor-pointer bg-[#FAF8F5] h-2 rounded-lg"
            />
          </div>

          {/* Inseam Slider */}
          <div className="space-y-2">
            <div className="flex justify-between items-center text-sm font-medium">
              <span className="text-[#141413]">Inner Leg Inseam</span>
              <span className="font-serif font-bold text-base text-[#141413]">
                {unit === "cm" ? `${inseam} cm` : `${(inseam / 2.54).toFixed(1)} in`}
              </span>
            </div>
            <input
              type="range"
              min={68}
              max={94}
              value={inseam}
              onChange={(e) => setInseam(Number(e.target.value))}
              className="w-full accent-[#141413] cursor-pointer bg-[#FAF8F5] h-2 rounded-lg"
            />
          </div>

          {/* Fit Preference Pills */}
          <div className="space-y-2 pt-2">
            <label className="text-xs font-semibold uppercase tracking-wider text-[#888279] block">
              Drape & Silhouette Preference:
            </label>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {fitOptions.map((opt) => (
                <button
                  key={opt.value}
                  type="button"
                  onClick={() => setFitPref(opt.value)}
                  className={`py-2 px-3 text-xs rounded-md font-medium border text-center transition-all cursor-pointer ${
                    fitPref === opt.value
                      ? "bg-[#141413] text-white border-[#141413] shadow-xs"
                      : "bg-[#FAF8F5] text-[#57534E] border-[#E8E3D9] hover:border-[#141413]"
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Live Output Card Column */}
        <div className="lg:col-span-5 bg-[#FAF8F5] p-6 rounded-xl border border-[#E8E3D9] space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E8E3D9]">
            <div className="flex items-center gap-2">
              <Layers className="w-4 h-4 text-[#967046]" />
              <span className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
                Instant Size Matrix Output
              </span>
            </div>
            <Badge variant="subtle" size="sm">
              Live Recalculation
            </Badge>
          </div>

          {/* Brand Match Rows */}
          <div className="space-y-3">
            {/* Zara */}
            <div className="bg-white p-3.5 rounded-lg border border-[#E8E3D9] flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-[#141413]">Zara</span>
                <p className="text-[11px] text-[#78716C]">European Slim Armscye</p>
              </div>
              <div className="text-right">
                <span className="text-lg font-serif font-bold text-[#141413]">
                  {getZaraSize()}
                </span>
                <p className="text-[10px] text-[#967046] font-medium">96% confidence</p>
              </div>
            </div>

            {/* Uniqlo */}
            <div className="bg-white p-3.5 rounded-lg border border-[#E8E3D9] flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-[#141413]">Uniqlo</span>
                <p className="text-[11px] text-[#78716C]">Precision Japanese Boxy</p>
              </div>
              <div className="text-right">
                <span className="text-lg font-serif font-bold text-[#141413]">
                  {getUniqloSize()}
                </span>
                <p className="text-[10px] text-[#2E7D32] font-medium">98% confidence</p>
              </div>
            </div>

            {/* Nike */}
            <div className="bg-white p-3.5 rounded-lg border border-[#E8E3D9] flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-[#141413]">Nike</span>
                <p className="text-[11px] text-[#78716C]">Athletic Torso Taper</p>
              </div>
              <div className="text-right">
                <span className="text-lg font-serif font-bold text-[#141413]">
                  {getNikeSize()}
                </span>
                <p className="text-[10px] text-[#2E7D32] font-medium">97% confidence</p>
              </div>
            </div>

            {/* Levi's */}
            <div className="bg-white p-3.5 rounded-lg border border-[#E8E3D9] flex items-center justify-between">
              <div>
                <span className="text-sm font-semibold text-[#141413]">Levi&apos;s Denim</span>
                <p className="text-[11px] text-[#78716C]">Waistband + Inseam Spec</p>
              </div>
              <div className="text-right">
                <span className="text-lg font-serif font-bold text-[#141413]">
                  {getLevisSize()}
                </span>
                <p className="text-[10px] text-[#2E7D32] font-medium">99% confidence</p>
              </div>
            </div>
          </div>

          <div className="p-3 bg-white rounded-lg border border-[#E8E3D9] text-xs text-[#57534E] space-y-1">
            <span className="font-semibold text-[#141413] block">
              Drape Profile: {fitPref.toUpperCase()}
            </span>
            <p className="text-[11px] text-[#78716C] leading-relaxed">
              Garment ease allowance automatically adjusted by +{fitPref === "tight" ? "0cm" : fitPref === "tailored" ? "2.5cm" : fitPref === "regular" ? "4.0cm" : "6.5cm"} to meet your desired aesthetic drape.
            </p>
          </div>

          <Button href="/signup" variant="primary" className="w-full">
            Save This Profile
          </Button>
        </div>
      </div>
    </div>
  );
}
