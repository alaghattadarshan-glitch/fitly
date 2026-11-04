"use client";

import React, { useState } from "react";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { PRICING_PLANS, FAQS } from "@/lib/constants";
import { Check, ArrowRight } from "lucide-react";
import { Accordion } from "@/components/ui/Accordion";

export default function PricingPage() {
  const [billingCycle, setBillingCycle] = useState<"monthly" | "annually">("monthly");

  return (
    <div className="bg-[#FAF8F5]">
      {/* Header */}
      <section className="pt-16 pb-20 sm:pt-24 sm:pb-28 border-b border-[#E8E3D9]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <Badge variant="subtle" size="md">
            Transparent Pricing
          </Badge>
          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-[#141413] tracking-tight">
            Predictable Plans for Every Wardrobe & Business
          </h1>
          <p className="text-lg sm:text-xl text-[#66615A] leading-relaxed max-w-2xl mx-auto">
            Free forever for individual shoppers. Advanced silhouette analytics for collectors and fashion brands.
          </p>

          {/* Billing Cycle Toggle */}
          <div className="pt-4 flex items-center justify-center gap-3">
            <span
              className={`text-xs font-semibold cursor-pointer ${
                billingCycle === "monthly" ? "text-[#141413]" : "text-[#888279]"
              }`}
              onClick={() => setBillingCycle("monthly")}
            >
              Billed Monthly
            </span>
            <button
              type="button"
              onClick={() =>
                setBillingCycle(billingCycle === "monthly" ? "annually" : "monthly")
              }
              className="w-12 h-6 rounded-full bg-[#E8E3D9] p-0.5 transition-colors focus:outline-none flex items-center"
              aria-label="Toggle billing frequency"
            >
              <div
                className={`w-5 h-5 rounded-full bg-[#141413] transition-transform ${
                  billingCycle === "annually" ? "translate-x-6" : "translate-x-0"
                }`}
              />
            </button>
            <span
              className={`text-xs font-semibold cursor-pointer flex items-center gap-1.5 ${
                billingCycle === "annually" ? "text-[#141413]" : "text-[#888279]"
              }`}
              onClick={() => setBillingCycle("annually")}
            >
              Billed Annually
              <span className="text-[10px] font-bold text-[#2E7D32] bg-[#E8F5E9] px-2 py-0.5 rounded-full">
                Save 20%
              </span>
            </span>
          </div>
        </div>
      </section>

      {/* Pricing Cards */}
      <section className="py-20 sm:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-3 gap-8 items-stretch">
          {PRICING_PLANS.map((plan) => {
            const price =
              billingCycle === "annually" && plan.priceAnnually !== undefined
                ? Math.round(plan.priceAnnually / 12)
                : plan.priceMonthly;

            return (
              <div
                key={plan.id}
                className={`rounded-2xl p-8 sm:p-10 flex flex-col justify-between transition-all duration-200 ${
                  plan.isPopular
                    ? "bg-[#141413] text-[#FAF8F5] border-2 border-[#141413] shadow-lg relative"
                    : "bg-white text-[#141413] border border-[#E8E3D9] shadow-xs hover:border-[#141413]"
                }`}
              >
                {plan.isPopular && (
                  <div className="absolute -top-3.5 left-1/2 -translate-x-1/2">
                    <span className="bg-[#967046] text-white text-[10px] uppercase font-bold tracking-widest px-3 py-1 rounded-full shadow-xs">
                      Most Popular
                    </span>
                  </div>
                )}

                <div>
                  <div className="space-y-2">
                    <span
                      className={`text-xs font-semibold uppercase tracking-wider ${
                        plan.isPopular ? "text-[#A8A29E]" : "text-[#888279]"
                      }`}
                    >
                      {plan.targetAudience === "shoppers" ? "Individual" : "Enterprise"}
                    </span>
                    <h3 className="text-2xl font-serif font-bold">{plan.name}</h3>
                    <p
                      className={`text-xs sm:text-sm leading-relaxed ${
                        plan.isPopular ? "text-[#A8A29E]" : "text-[#66615A]"
                      }`}
                    >
                      {plan.description}
                    </p>
                  </div>

                  {/* Price */}
                  <div className="py-8 my-6 border-y border-[#E8E3D9]/20 flex items-baseline gap-1">
                    <span className="font-serif text-4xl sm:text-5xl font-bold">
                      ${price}
                    </span>
                    <span
                      className={`text-xs ${
                        plan.isPopular ? "text-[#A8A29E]" : "text-[#78716C]"
                      }`}
                    >
                      {plan.priceMonthly === 0 ? "forever" : "/ month"}
                    </span>
                  </div>

                  {/* Features List */}
                  <div className="space-y-3.5">
                    <span
                      className={`text-[11px] font-semibold uppercase tracking-wider block ${
                        plan.isPopular ? "text-[#A8A29E]" : "text-[#78716C]"
                      }`}
                    >
                      What&apos;s Included:
                    </span>
                    {plan.features.map((feat, fIdx) => (
                      <div key={fIdx} className="flex items-start gap-2.5 text-xs sm:text-sm">
                        <Check
                          className={`w-4 h-4 shrink-0 mt-0.5 ${
                            plan.isPopular ? "text-[#967046]" : "text-[#2E7D32]"
                          }`}
                        />
                        <span
                          className={plan.isPopular ? "text-[#E8E3D9]" : "text-[#57534E]"}
                        >
                          {feat}
                        </span>
                      </div>
                    ))}
                  </div>
                </div>

                <div className="pt-8 mt-8 border-t border-[#E8E3D9]/20">
                  <Button
                    href={plan.ctaHref}
                    variant={plan.isPopular ? "gold" : "primary"}
                    className="w-full py-3"
                  >
                    <span>{plan.ctaLabel}</span>
                    <ArrowRight className="w-4 h-4" />
                  </Button>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Pricing FAQs */}
      <section className="py-20 bg-[#F5F2EB] border-t border-[#E8E3D9]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
          <div className="text-center space-y-4">
            <Badge variant="subtle" size="md">
              Pricing Clarity
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413] tracking-tight">
              Frequently Asked Questions About Billing
            </h2>
          </div>
          <div className="bg-white p-6 sm:p-10 rounded-2xl border border-[#E8E3D9]">
            <Accordion items={FAQS.slice(0, 4)} />
          </div>
        </div>
      </section>
    </div>
  );
}
