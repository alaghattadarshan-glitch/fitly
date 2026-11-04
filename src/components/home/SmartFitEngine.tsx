import React from "react";
import { Ruler, Cpu, CheckCircle2, ArrowRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export function SmartFitEngine() {
  const steps = [
    {
      step: "01",
      icon: Ruler,
      title: "Input Your Measurements Once",
      subtitle: "3-minute precision setup",
      description:
        "Input your core physical dimensions—chest, natural waist, hips, inseam, and height. Prefer not to measure? Input 2 garments you already own that fit perfectly, and our system computes your baseline.",
      details: ["Chest & bust circumference", "Natural waist & hip ratio", "Inseam & torso length", "Preferred fit style (Tailored vs Relaxed)"],
    },
    {
      step: "02",
      icon: Cpu,
      title: "Universal Pattern Matrix Mapping",
      subtitle: "Algorithmic garment translation",
      description:
        "FITLY normalizes sizing specs across hundreds of global brands. We don't compare labels—we cross-reference physical garment ease, fabric elasticity, shoulder slope, and brand grading conventions.",
      details: ["Ease allowance modeling", "Fabric stretch factor indexing", "International size translation (US/EU/UK/JP)", "Brand-specific pattern deviation detection"],
    },
    {
      step: "03",
      icon: CheckCircle2,
      title: "Instant Size Match Across Every Brand",
      subtitle: "Total dimensional certainty",
      description:
        "Browse any fashion store. FITLY immediately specifies your exact size, tells you if the cut runs slim or roomy, and gives you a confidence score. Say goodbye to returns forever.",
      details: ["Exact size recommendation (e.g. Zara L / Uniqlo M)", "Tailored fit feel commentary", "Zero bracketing or multiple size orders", "Seamless browser & mobile accessibility"],
    },
  ];

  return (
    <section className="py-20 sm:py-28 bg-[#F5F2EB] border-t border-[#E8E3D9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-20">
          <Badge variant="subtle" size="md">
            The Methodology
          </Badge>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#141413] tracking-tight">
            How FITLY Works
          </h2>
          <p className="text-base sm:text-lg text-[#66615A] leading-relaxed">
            From one baseline profile to mathematically guaranteed fit confidence across any clothing rack or digital storefront in the world.
          </p>
        </div>

        {/* Steps Grid */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 relative">
          {steps.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="bg-white p-8 rounded-2xl border border-[#E8E3D9] shadow-xs relative flex flex-col justify-between hover:border-[#141413] transition-all duration-200"
              >
                <div>
                  {/* Step Number & Icon */}
                  <div className="flex items-center justify-between pb-6 border-b border-[#F0ECE4]">
                    <span className="font-serif text-3xl font-bold text-[#D8D2C4]">
                      {item.step}
                    </span>
                    <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                      <Icon className="w-6 h-6" />
                    </div>
                  </div>

                  {/* Titles */}
                  <div className="pt-6 space-y-2">
                    <span className="text-[11px] font-semibold uppercase tracking-widest text-[#967046]">
                      {item.subtitle}
                    </span>
                    <h3 className="text-xl font-serif font-bold text-[#141413]">
                      {item.title}
                    </h3>
                    <p className="text-sm text-[#66615A] leading-relaxed pt-2">
                      {item.description}
                    </p>
                  </div>
                </div>

                {/* Bullets */}
                <div className="pt-6 mt-6 border-t border-[#F0ECE4] space-y-2">
                  {item.details.map((detail, dIdx) => (
                    <div key={dIdx} className="flex items-center gap-2 text-xs text-[#57534E]">
                      <div className="w-1.5 h-1.5 rounded-full bg-[#141413]" />
                      <span>{detail}</span>
                    </div>
                  ))}
                </div>
              </div>
            );
          })}
        </div>

        {/* Bottom CTA bar */}
        <div className="mt-16 text-center">
          <Button href="/how-it-works" variant="outline" size="md">
            <span>Explore Deep Dive & Sizing Matrix Details</span>
            <ArrowRight className="w-4 h-4" />
          </Button>
        </div>
      </div>
    </section>
  );
}
