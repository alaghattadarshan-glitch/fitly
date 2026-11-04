import React from "react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { InteractiveFitSimulator } from "@/components/demo/InteractiveFitSimulator";
import { ArrowRight, CheckCircle2 } from "lucide-react";

export const metadata: Metadata = {
  title: "How It Works",
  description:
    "Discover how FITLY bridges physical human anatomy with proprietary brand grading tables to deliver guaranteed clothing sizes.",
};

export default function HowItWorksPage() {
  const deepDiveSteps = [
    {
      num: "01",
      title: "Anatomical Baseline Acquisition",
      summary: "Three accurate inputs replace guesswork",
      description:
        "Conventional sizing guides expect you to measure yourself awkwardly with 15 different points. FITLY uses an optimized 4-parameter anatomical framework: Chest/Bust circumference, natural waist contour, maximum hip breadth, and vertical torso/inseam. Alternatively, simply select 2 reference garments from your closet that already fit you like a glove.",
      callout: "98.4% of apparel fit issues stem from chest width, shoulder pitch, and waist rise miscalculations.",
    },
    {
      num: "02",
      title: "Garment Ease & Fabric Behavioral Modeling",
      summary: "Sizing is about drape, not just dimensions",
      description:
        "A garment with the exact same dimensions as your body will suffocate you. Clothes require 'garment ease'—extra circumference for breathing, movement, and aesthetic drape. FITLY indexes fabric behavior (e.g. 100% rigid poplin cotton vs 4% elastane stretch jersey) to project how a garment will actually rest on your frame.",
      callout: "We model tailored ease (+2cm to +3.5cm) versus relaxed streetwear drape (+6cm to +10cm).",
    },
    {
      num: "03",
      title: "Continuous Brand Pattern Calibration",
      summary: "Tracking silent manufacturer sizing drift",
      description:
        "Fashion brands adjust their pattern blocks frequently. A Zara Large in 2024 is cut differently than in 2026. FITLY continuously updates pattern specifications across hundreds of retailers, tracking country-of-origin grading (Spanish high-armscye vs Scandinavian torso-drop vs American relaxed-taper).",
      callout: "Live cross-indexing ensures you never get surprised by silent manufacturer pattern changes.",
    },
    {
      num: "04",
      title: "Universal Size Translation & Shopping Confidence",
      summary: "One token, any store",
      description:
        "When shopping on any retail destination, FITLY immediately tells you your precise size for that specific item. No charts to read, no measurement conversions, and no ordering multiple sizes to return.",
      callout: "Save 3 to 5 hours a year and eliminate return slip hassles permanently.",
    },
  ];

  return (
    <div className="bg-[#FAF8F5]">
      {/* Hero Header */}
      <section className="pt-16 pb-20 sm:pt-24 sm:pb-28 border-b border-[#E8E3D9]">
        <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <Badge variant="subtle" size="md">
            Methodology & Science
          </Badge>
          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-[#141413] tracking-tight">
            How FITLY Translates Your Body to Every Brand
          </h1>
          <p className="text-lg sm:text-xl text-[#66615A] max-w-3xl mx-auto leading-relaxed">
            Clothing sizes are arbitrary labels. Human anatomy is pure geometry. Here is how our universal sizing architecture bridges the gap.
          </p>
        </div>
      </section>

      {/* Deep Dive Pillars */}
      <section className="py-20 sm:py-28 max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
        {deepDiveSteps.map((step, idx) => (
          <div
            key={idx}
            className="bg-white p-8 sm:p-12 rounded-2xl border border-[#E8E3D9] shadow-xs grid grid-cols-1 md:grid-cols-12 gap-8 items-start"
          >
            <div className="md:col-span-3">
              <span className="font-serif text-5xl font-bold text-[#D8D2C4] block">
                {step.num}
              </span>
              <span className="text-xs font-semibold uppercase tracking-wider text-[#967046] mt-2 block">
                {step.summary}
              </span>
            </div>

            <div className="md:col-span-9 space-y-4">
              <h2 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
                {step.title}
              </h2>
              <p className="text-sm sm:text-base text-[#57534E] leading-relaxed">
                {step.description}
              </p>
              <div className="p-4 bg-[#F5F2EB] rounded-xl border border-[#E8E3D9] text-xs sm:text-sm text-[#48443F] font-medium flex items-start gap-2.5">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32] shrink-0 mt-0.5" />
                <span>{step.callout}</span>
              </div>
            </div>
          </div>
        ))}
      </section>

      {/* Simulator Section */}
      <section className="py-16 sm:py-24 bg-[#F5F2EB] border-t border-[#E8E3D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <Badge variant="subtle" size="md">
              Interactive Evidence
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413] tracking-tight">
              Experience the Sizing Drift in Action
            </h2>
            <p className="text-sm sm:text-base text-[#66615A] leading-relaxed">
              Test how a single set of measurements requires completely different sizes across Zara, H&M, Nike, and COS.
            </p>
          </div>
          <InteractiveFitSimulator />
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-20 text-center bg-[#141413] text-white">
        <div className="max-w-3xl mx-auto px-4 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight">
            Ready to end sizing guesswork forever?
          </h2>
          <p className="text-[#A8A29E] text-sm sm:text-base">
            Create your universal profile in 3 minutes. Zero measuring tape mandatory.
          </p>
          <div className="pt-2">
            <Button href="/signup" size="lg" variant="gold">
              <span>Create My Universal Profile</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
