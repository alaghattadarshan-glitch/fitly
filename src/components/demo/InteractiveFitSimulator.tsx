"use client";

import React, { useState } from "react";
import { CheckCircle2, Sliders, Sparkles, AlertCircle } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { cn } from "@/lib/utils";

interface DemoPersona {
  id: string;
  name: string;
  archetype: string;
  gender: string;
  measurements: {
    chest: number;
    waist: number;
    hips: number;
    height: number;
    unit: string;
  };
  recommendations: {
    brand: string;
    logoLetter: string;
    recommendedSize: string;
    cutStyle: string;
    fitVerdict: string;
    confidence: number;
    reason: string;
    tolerance: string;
  }[];
}

const PERSONAS: DemoPersona[] = [
  {
    id: "alex",
    name: "Alex M.",
    archetype: "Athletic Build",
    gender: "Menswear / Unisex",
    measurements: {
      chest: 98,
      waist: 82,
      hips: 100,
      height: 180,
      unit: "cm",
    },
    recommendations: [
      {
        brand: "Zara",
        logoLetter: "Z",
        recommendedSize: "L",
        cutStyle: "Slim European Cut",
        fitVerdict: "Size UP for shoulder comfort",
        confidence: 96,
        reason: "Zara's Spanish armscye is cut 2.4cm narrower than international averages. Size L prevents tension across the back yoke.",
        tolerance: "+1.8 cm ease across chest",
      },
      {
        brand: "H&M",
        logoLetter: "H",
        recommendedSize: "M",
        cutStyle: "Standard Scandinavian",
        fitVerdict: "True to Size",
        confidence: 94,
        reason: "Generous Scandinavian torso grading accommodates 98cm chest with classic everyday drape.",
        tolerance: "+3.2 cm ease across chest",
      },
      {
        brand: "Nike",
        logoLetter: "N",
        recommendedSize: "M",
        cutStyle: "Athletic Contour",
        fitVerdict: "Exact Performance Fit",
        confidence: 98,
        reason: "Tapered chest-to-waist ratio of Nike's athletic block mirrors your 16cm chest-waist drop.",
        tolerance: "+2.5 cm dynamic stretch ease",
      },
      {
        brand: "Uniqlo",
        logoLetter: "U",
        recommendedSize: "M",
        cutStyle: "Relaxed Boxy Cut",
        fitVerdict: "Contemporary Drape",
        confidence: 95,
        reason: "Japanese ease allowance allows natural shoulder line without tailoring or boxiness.",
        tolerance: "+4.0 cm relaxed drape",
      },
      {
        brand: "COS",
        logoLetter: "C",
        recommendedSize: "S",
        cutStyle: "Architectural Oversized",
        fitVerdict: "Size DOWN for tailored look",
        confidence: 91,
        reason: "COS patterns incorporate +7cm built-in runway ease. S gives you tailored elegance instead of extreme oversized slouch.",
        tolerance: "+2.2 cm clean architectural ease",
      },
      {
        brand: "Levi's",
        logoLetter: "L",
        recommendedSize: "32W × 32L",
        fitVerdict: "Precision Waist Match",
        cutStyle: "Heritage Straight 501",
        confidence: 99,
        reason: "82cm waist converts cleanly to 32 inches with no waistband gap, resting naturally at mid-rise.",
        tolerance: "+0.5 cm waistband allowance",
      },
    ],
  },
  {
    id: "elena",
    name: "Elena R.",
    archetype: "Classic Proportion",
    gender: "Womenswear",
    measurements: {
      chest: 90,
      waist: 70,
      hips: 97,
      height: 168,
      unit: "cm",
    },
    recommendations: [
      {
        brand: "Zara",
        logoLetter: "Z",
        recommendedSize: "M",
        cutStyle: "Contour Tailored",
        fitVerdict: "Ideal Fit in Size M",
        confidence: 95,
        reason: "Accommodates 90cm bustline cleanly while maintaining fitted silhouette through the 70cm waist.",
        tolerance: "+2.0 cm bust clearance",
      },
      {
        brand: "H&M",
        logoLetter: "H",
        recommendedSize: "S",
        cutStyle: "Relaxed Everyday",
        fitVerdict: "Size DOWN for fitted look",
        confidence: 93,
        reason: "H&M tops in size M would gap at the waist; Size S provides precise silhouette definition.",
        tolerance: "+1.5 cm contour ease",
      },
      {
        brand: "Nike",
        logoLetter: "N",
        recommendedSize: "M",
        cutStyle: "Dri-FIT Active",
        fitVerdict: "True to Size",
        confidence: 97,
        reason: "Seamless bust support and shoulder freedom for athletic movement.",
        tolerance: "+2.8 cm elastic tolerance",
      },
      {
        brand: "Uniqlo",
        logoLetter: "U",
        recommendedSize: "S",
        cutStyle: "Minimalist Essential",
        fitVerdict: "Crisp Clean Silhouette",
        confidence: 96,
        reason: "Uniqlo's standard women's block in Small aligns accurately with your 90cm bust.",
        tolerance: "+2.2 cm neat drape",
      },
      {
        brand: "COS",
        logoLetter: "C",
        recommendedSize: "XS/S",
        cutStyle: "Draped Contemporary",
        fitVerdict: "Size DOWN 1 full size",
        confidence: 90,
        reason: "Architectural proportions require sizing down to prevent excess fabric volume around the torso.",
        tolerance: "+3.0 cm relaxed drape",
      },
      {
        brand: "Levi's",
        logoLetter: "L",
        recommendedSize: "27W × 30L",
        fitVerdict: "Sculpted Hip & Waist",
        cutStyle: "Ribcage High-Rise",
        confidence: 98,
        reason: "Curved waistband geometry eliminates back-waist gap across your 27cm waist-hip differential.",
        tolerance: "+0.8 cm seat tolerance",
      },
    ],
  },
];

export function InteractiveFitSimulator() {
  const [selectedPersona, setSelectedPersona] = useState<DemoPersona>(PERSONAS[0]);
  const [activeBrandIndex, setActiveBrandIndex] = useState(0);

  const activeRec = selectedPersona.recommendations[activeBrandIndex];

  return (
    <div className="w-full bg-[#FFFFFF] rounded-2xl border border-[#E8E3D9] shadow-sm overflow-hidden">
      {/* Header Bar */}
      <div className="px-6 py-4 bg-[#F8F6F1] border-b border-[#E8E3D9] flex flex-wrap items-center justify-between gap-4">
        <div className="flex items-center gap-2.5">
          <span className="w-2.5 h-2.5 rounded-full bg-[#141413] animate-pulse" />
          <span className="text-xs font-semibold uppercase tracking-wider text-[#141413]">
            Universal Sizing Engine Simulation
          </span>
          <Badge variant="gold" size="sm">
            Live Demo
          </Badge>
        </div>

        {/* Persona Switcher */}
        <div className="flex items-center gap-1.5 bg-[#EFECE5] p-1 rounded-lg border border-[#E2DDD1]">
          <span className="text-[11px] font-medium text-[#78716C] px-2 flex items-center gap-1">
            <Sliders className="w-3 h-3" /> Persona:
          </span>
          {PERSONAS.map((p) => {
            const isSelected = p.id === selectedPersona.id;
            return (
              <button
                key={p.id}
                type="button"
                onClick={() => {
                  setSelectedPersona(p);
                  setActiveBrandIndex(0);
                }}
                className={cn(
                  "px-3 py-1 text-xs rounded-md font-medium transition-all cursor-pointer",
                  isSelected
                    ? "bg-white text-[#141413] shadow-xs font-semibold"
                    : "text-[#66615A] hover:text-[#141413]"
                )}
              >
                {p.name} ({p.archetype})
              </button>
            );
          })}
        </div>
      </div>

      {/* Main Simulator Viewport */}
      <div className="p-6 sm:p-8 grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Col: Persona Bio & Body Dimensions */}
        <div className="lg:col-span-4 space-y-6">
          <div className="bg-[#FAF8F5] p-5 rounded-xl border border-[#ECE7DC] space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="text-sm font-semibold text-[#141413]">
                  {selectedPersona.name}
                </h3>
                <p className="text-xs text-[#78716C]">
                  {selectedPersona.archetype} &bull; {selectedPersona.gender}
                </p>
              </div>
              <Badge variant="dark" size="sm">
                Single Profile
              </Badge>
            </div>

            {/* Dimension Pills */}
            <div className="grid grid-cols-2 gap-2.5 pt-2">
              <div className="bg-white p-2.5 rounded-lg border border-[#E8E3D9]">
                <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider block">
                  Chest / Bust
                </span>
                <span className="text-base font-serif font-bold text-[#141413]">
                  {selectedPersona.measurements.chest} {selectedPersona.measurements.unit}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-[#E8E3D9]">
                <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider block">
                  Waist
                </span>
                <span className="text-base font-serif font-bold text-[#141413]">
                  {selectedPersona.measurements.waist} {selectedPersona.measurements.unit}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-[#E8E3D9]">
                <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider block">
                  Hips
                </span>
                <span className="text-base font-serif font-bold text-[#141413]">
                  {selectedPersona.measurements.hips} {selectedPersona.measurements.unit}
                </span>
              </div>
              <div className="bg-white p-2.5 rounded-lg border border-[#E8E3D9]">
                <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider block">
                  Height
                </span>
                <span className="text-base font-serif font-bold text-[#141413]">
                  {selectedPersona.measurements.height} {selectedPersona.measurements.unit}
                </span>
              </div>
            </div>

            <div className="p-3 bg-[#F0EDE6] rounded-lg text-xs text-[#57534E] flex items-start gap-2">
              <Sparkles className="w-4 h-4 text-[#967046] shrink-0 mt-0.5" />
              <span>
                One physical body profile. Watch how your correct clothing size shifts across brands:
              </span>
            </div>
          </div>

          {/* Quick Brands Selector */}
          <div className="space-y-2">
            <span className="text-xs font-semibold uppercase tracking-wider text-[#888279]">
              Compare Brands:
            </span>
            <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-3 gap-2">
              {selectedPersona.recommendations.map((rec, idx) => {
                const isActive = idx === activeBrandIndex;
                return (
                  <button
                    key={rec.brand}
                    type="button"
                    onClick={() => setActiveBrandIndex(idx)}
                    className={cn(
                      "p-2.5 rounded-lg border text-left transition-all cursor-pointer flex flex-col justify-between",
                      isActive
                        ? "bg-[#141413] text-white border-[#141413] shadow-xs"
                        : "bg-white text-[#141413] border-[#E8E3D9] hover:border-[#141413]"
                    )}
                  >
                    <span className="text-xs font-semibold">{rec.brand}</span>
                    <span
                      className={cn(
                        "text-sm font-serif font-bold mt-1",
                        isActive ? "text-[#E8E3D9]" : "text-[#967046]"
                      )}
                    >
                      {rec.recommendedSize}
                    </span>
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        {/* Right Col: Active Brand Fit Recommendation Breakdown */}
        <div className="lg:col-span-8 bg-[#FAF8F5] p-6 sm:p-7 rounded-xl border border-[#ECE7DC] space-y-6">
          {/* Header of Active Brand */}
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E8E3D9]">
            <div className="flex items-center gap-3">
              <div className="w-12 h-12 rounded-lg bg-[#141413] text-white flex items-center justify-center font-serif text-xl font-bold">
                {activeRec.logoLetter}
              </div>
              <div>
                <div className="flex items-center gap-2">
                  <h4 className="text-xl font-bold text-[#141413] font-serif tracking-tight">
                    {activeRec.brand}
                  </h4>
                  <Badge variant="subtle" size="sm">
                    {activeRec.cutStyle}
                  </Badge>
                </div>
                <p className="text-xs text-[#78716C] mt-0.5">
                  Verified Sizing Matrix Match
                </p>
              </div>
            </div>

            {/* Recommendation Hero Box */}
            <div className="bg-white px-5 py-3 rounded-lg border border-[#E8E3D9] text-right flex sm:flex-col justify-between items-center sm:items-end">
              <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider">
                Recommended Size
              </span>
              <span className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
                {activeRec.recommendedSize}
              </span>
            </div>
          </div>

          {/* Fit Verdict Banner */}
          <div className="p-4 rounded-lg bg-white border border-[#E8E3D9] flex items-start gap-3">
            <CheckCircle2 className="w-5 h-5 text-[#2E7D32] shrink-0 mt-0.5" />
            <div className="space-y-1">
              <div className="flex items-center gap-2">
                <span className="text-sm font-semibold text-[#141413]">
                  {activeRec.fitVerdict}
                </span>
                <span className="text-xs font-medium text-[#2E7D32] bg-[#E8F5E9] px-2 py-0.5 rounded-full">
                  {activeRec.confidence}% Fit Confidence
                </span>
              </div>
              <p className="text-xs sm:text-sm text-[#57534E] leading-relaxed">
                {activeRec.reason}
              </p>
            </div>
          </div>

          {/* Garment Ease & Tolerance Specs */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="bg-white p-4 rounded-lg border border-[#E8E3D9] space-y-1.5">
              <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider">
                Garment Ease Allowance
              </span>
              <p className="text-sm font-medium text-[#141413]">
                {activeRec.tolerance}
              </p>
              <p className="text-xs text-[#888279]">
                Fabric ease prevents tightness while maintaining your requested silhouette.
              </p>
            </div>

            <div className="bg-white p-4 rounded-lg border border-[#E8E3D9] space-y-1.5">
              <span className="text-[10px] uppercase font-semibold text-[#888279] tracking-wider">
                Return Risk Analysis
              </span>
              <div className="flex items-center gap-2">
                <span className="w-2 h-2 rounded-full bg-[#2E7D32]" />
                <p className="text-sm font-medium text-[#141413]">
                  Very Low (&lt;3% probability)
                </p>
              </div>
              <p className="text-xs text-[#888279]">
                Zero reported chest or armhole binding with this size profile.
              </p>
            </div>
          </div>

          {/* Contrast Note */}
          <div className="p-3 bg-[#F0EDE6] rounded-lg text-xs text-[#66615A] flex items-center justify-between">
            <span className="flex items-center gap-1.5">
              <AlertCircle className="w-3.5 h-3.5 text-[#888279]" />
              Notice: The exact same body required <strong>Size L</strong> in Zara, but <strong>Size S</strong> in COS.
            </span>
            <span className="hidden sm:inline text-[#141413] font-medium text-[11px] underline">
              Sizing Delta Explained
            </span>
          </div>
        </div>
      </div>

      {/* Footer Info Strip */}
      <div className="px-6 py-3 bg-[#F5F2EB] border-t border-[#E8E3D9] flex flex-col sm:flex-row items-center justify-between gap-2 text-xs text-[#78716C]">
        <span>
          * Based on actual brand pattern blocks & body dimension modeling.
        </span>
        <span className="text-[#141413] font-medium flex items-center gap-1">
          Stage 1 Foundation Simulation &bull; Sizing engine preview
        </span>
      </div>
    </div>
  );
}
