import React from "react";
import { AlertTriangle, TrendingUp, RefreshCcw, Leaf } from "lucide-react";
import { Badge } from "@/components/ui/Badge";

export function SizingProblem() {
  const stats = [
    {
      icon: RefreshCcw,
      stat: "38%",
      label: "Average E-Commerce Apparel Return Rate",
      description:
        "Over 70% of clothing returns are driven purely by incorrect sizing, poor drape, and fit mismatch.",
    },
    {
      icon: AlertTriangle,
      stat: "12 cm",
      label: "Discrepancy in 'Size Medium' Across Brands",
      description:
        "A Size M shirt in Zara has a chest circumference up to 12cm tighter than a Size M in US retail brands.",
    },
    {
      icon: TrendingUp,
      stat: "$212B",
      label: "Annual Retail Losses from Size Returns",
      description:
        "Reverse logistics, restocking, and markdown write-offs devastate apparel retailer operating margins.",
    },
    {
      icon: Leaf,
      stat: "24M Tons",
      label: "CO₂ Generated Annually by Return Shipping",
      description:
        "Millions of ill-fitting garments end up discarded or incinerated due to the hidden environmental cost of return transit.",
    },
  ];

  return (
    <section className="py-20 sm:py-28 bg-[#FAF8F5] border-t border-[#E8E3D9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Section Header */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-16">
          <Badge variant="subtle" size="md">
            The Industry Breakdown
          </Badge>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#141413] tracking-tight">
            Sizing in fashion is fundamentally broken.
          </h2>
          <p className="text-base sm:text-lg text-[#66615A] leading-relaxed">
            There is no universal standard for Small, Medium, or Large. Every brand cuts for a different fit model, leaving shoppers to gamble and retailers to absorb billions in return costs.
          </p>
        </div>

        {/* Stats Grid */}
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {stats.map((item, idx) => {
            const Icon = item.icon;
            return (
              <div
                key={idx}
                className="bg-white p-7 rounded-xl border border-[#E8E3D9] shadow-2xs hover:border-[#141413] transition-all duration-200 flex flex-col justify-between"
              >
                <div className="space-y-4">
                  <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <div>
                    <span className="text-3xl sm:text-4xl font-serif font-bold text-[#141413] tracking-tight block">
                      {item.stat}
                    </span>
                    <h3 className="text-sm font-semibold text-[#141413] mt-1 leading-snug">
                      {item.label}
                    </h3>
                  </div>
                </div>
                <p className="text-xs text-[#78716C] leading-relaxed pt-4 border-t border-[#F0ECE4] mt-6">
                  {item.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Comparison Callout Quote */}
        <div className="mt-12 bg-[#F3EFE9] border border-[#E3DDCF] rounded-2xl p-8 sm:p-10 flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2 max-w-2xl">
            <h3 className="text-lg font-serif font-bold text-[#141413]">
              The &ldquo;Bracket Ordering&rdquo; Trap
            </h3>
            <p className="text-sm text-[#57534E] leading-relaxed">
              Tired of uncertainty, 43% of digital shoppers now order 2 to 3 sizes of the same garment intending to return the rest. FITLY replaces guesswork with mathematical certainty.
            </p>
          </div>
          <div className="shrink-0 text-center sm:text-right">
            <span className="text-xs uppercase font-semibold text-[#888279] tracking-widest block">
              The FITLY Standard
            </span>
            <span className="text-xl font-serif font-bold text-[#141413]">
              One Profile. Zero Bracketing.
            </span>
          </div>
        </div>
      </div>
    </section>
  );
}
