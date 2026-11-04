import React from "react";
import { Check, ShoppingBag, Store, ArrowUpRight } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";

export function ShopperBrandBenefits() {
  const shopperBenefits = [
    {
      title: "Eliminate Sizing Chart Frustration",
      description: "Stop squinting at static sizing tables and guessing whether you're a US 6, EU 38, or UK 10.",
    },
    {
      title: "Zero Return Hassle & Post Office Trips",
      description: "Never waste your weekend boxing up wrong-sized garments and waiting weeks for refunds.",
    },
    {
      title: "Confidence Across International Brands",
      description: "Shop Japanese street labels, Scandinavian minimalist designers, or Spanish houses with zero fear.",
    },
    {
      title: "One Universal Profile for Life",
      description: "Measure once, update whenever you want, and carry your personal sizing concierge wherever you shop.",
    },
  ];

  const brandBenefits = [
    {
      title: "Slash Sizing Returns by 30%+",
      description: "Directly eliminate the #1 driver of apparel reverse logistics costs and inventory depreciation.",
    },
    {
      title: "Eradicate Cart Sizing Hesitation",
      description: "Convert shoppers who drop off at product pages because they aren't sure which size fits.",
    },
    {
      title: "Eliminate 'Bracketing' Purchases",
      description: "Prevent customers from buying 2 to 3 sizes of the same piece to try at home and return.",
    },
    {
      title: "Granular Fit & Demand Analytics",
      description: "Identify pattern defects, grading discrepancies, and regional sizing demand curves in real-time.",
    },
  ];

  return (
    <section className="py-20 sm:py-28 bg-[#FAF8F5] border-t border-[#E8E3D9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        {/* Header */}
        <div className="max-w-3xl mx-auto text-center space-y-4 mb-20">
          <Badge variant="subtle" size="md">
            Mutual Value Creation
          </Badge>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#141413] tracking-tight">
            Designed for thoughtful shoppers. Engineered for modern apparel brands.
          </h2>
          <p className="text-base sm:text-lg text-[#66615A] leading-relaxed">
            Eliminating fit uncertainty restores confidence to consumers while protecting retail operating margins and environmental resources.
          </p>
        </div>

        {/* Two-Column Editorial Cards */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-8 items-stretch">
          {/* Shoppers Card */}
          <div className="bg-white p-8 sm:p-10 rounded-2xl border border-[#E8E3D9] flex flex-col justify-between shadow-2xs hover:border-[#141413] transition-all duration-200">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-6 border-b border-[#F0ECE4]">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                    <ShoppingBag className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-serif font-bold text-[#141413]">
                      For Shoppers
                    </h3>
                    <p className="text-xs text-[#78716C]">
                      Free universal fit intelligence
                    </p>
                  </div>
                </div>
                <Badge variant="neutral" size="sm">
                  Consumer
                </Badge>
              </div>

              <div className="space-y-5 pt-2">
                {shopperBenefits.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3.5">
                    <div className="w-5 h-5 rounded-full bg-[#EFECE5] flex items-center justify-center shrink-0 mt-0.5 text-[#141413]">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-[#141413]">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#66615A] leading-relaxed mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-[#F0ECE4]">
              <Button href="/signup" variant="primary" className="w-full">
                <span>Create My Free Fit Profile</span>
                <ArrowUpRight className="w-4 h-4" />
              </Button>
            </div>
          </div>

          {/* Brands Card */}
          <div className="bg-[#141413] text-white p-8 sm:p-10 rounded-2xl border border-[#292623] flex flex-col justify-between shadow-md">
            <div className="space-y-6">
              <div className="flex items-center justify-between pb-6 border-b border-[#292623]">
                <div className="flex items-center gap-3">
                  <div className="w-12 h-12 rounded-xl bg-[#221F1C] border border-[#3A352F] flex items-center justify-center text-[#FAF8F5]">
                    <Store className="w-6 h-6" />
                  </div>
                  <div>
                    <h3 className="text-2xl font-serif font-bold text-[#FAF8F5]">
                      For Fashion Brands
                    </h3>
                    <p className="text-xs text-[#A8A29E]">
                      API & storefront integration
                    </p>
                  </div>
                </div>
                <Badge variant="gold" size="sm">
                  Enterprise
                </Badge>
              </div>

              <div className="space-y-5 pt-2">
                {brandBenefits.map((item, idx) => (
                  <div key={idx} className="flex items-start gap-3.5">
                    <div className="w-5 h-5 rounded-full bg-[#2A2622] flex items-center justify-center shrink-0 mt-0.5 text-[#FAF8F5]">
                      <Check className="w-3 h-3 stroke-[3]" />
                    </div>
                    <div>
                      <h4 className="text-sm font-semibold text-[#FAF8F5]">
                        {item.title}
                      </h4>
                      <p className="text-xs sm:text-sm text-[#A8A29E] leading-relaxed mt-0.5">
                        {item.description}
                      </p>
                    </div>
                  </div>
                ))}
              </div>
            </div>

            <div className="pt-8 mt-8 border-t border-[#292623]">
              <Button href="/for-brands" variant="gold" className="w-full">
                <span>Explore Brand Solutions</span>
                <ArrowUpRight className="w-4 h-4" />
              </Button>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
