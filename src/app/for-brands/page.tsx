import React from "react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  ShoppingCart,
  BarChart3,
  Code2,
  ArrowRight,
} from "lucide-react";

export const metadata: Metadata = {
  title: "For Fashion Brands & Retailers",
  description:
    "Slash sizing return rates by 30%+, eliminate bracketing orders, and unlock verified fit demand analytics with FITLY Enterprise.",
};

export default function ForBrandsPage() {
  const brandMetrics = [
    {
      stat: "30%+",
      label: "Reduction in Sizing Returns",
      description: "Directly removes the primary cause of reverse logistics costs and markdown losses.",
    },
    {
      stat: "+18%",
      label: "Increase in Cart Conversion",
      description: "Shoppers who know their exact fit check out 3x faster without sizing hesitation.",
    },
    {
      stat: "-65%",
      label: "Drop in 'Bracket Ordering'",
      description: "Eliminates multi-size cart orders where shoppers intend to return 2 out of 3 garments.",
    },
    {
      stat: "< 10ms",
      label: "Ultra-Lightweight SDK Latency",
      description: "Zero impact on page load speed or Core Web Vitals across your storefront.",
    },
  ];

  return (
    <div className="bg-[#FAF8F5]">
      {/* Hero */}
      <section className="pt-16 pb-20 sm:pt-24 sm:pb-28 border-b border-[#E8E3D9]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <Badge variant="gold" size="md">
            FITLY for Retailers & Fashion Houses
          </Badge>
          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-[#141413] tracking-tight">
            Stop Absorbing the Staggering Cost of Sizing Returns
          </h1>
          <p className="text-lg sm:text-xl text-[#66615A] leading-relaxed max-w-3xl mx-auto">
            Give your shoppers mathematical sizing certainty on your product pages. Boost margins, protect brand equity, and reduce reverse logistics overhead.
          </p>
          <div className="pt-4 flex flex-col sm:flex-row items-center justify-center gap-3.5">
            <Button href="/contact?intent=brand" size="lg" variant="primary">
              <span>Request Brand Pilot Access</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
            <Button href="#metrics" size="lg" variant="outline">
              Review Business Impact
            </Button>
          </div>
        </div>
      </section>

      {/* Metrics */}
      <section id="metrics" className="py-20 sm:py-24 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {brandMetrics.map((item, idx) => (
            <div
              key={idx}
              className="bg-white p-8 rounded-2xl border border-[#E8E3D9] shadow-xs hover:border-[#141413] transition-all"
            >
              <span className="font-serif text-4xl sm:text-5xl font-bold text-[#141413] block">
                {item.stat}
              </span>
              <h3 className="text-base font-semibold text-[#141413] mt-2 mb-1">
                {item.label}
              </h3>
              <p className="text-xs sm:text-sm text-[#78716C] leading-relaxed">
                {item.description}
              </p>
            </div>
          ))}
        </div>
      </section>

      {/* Architecture & Integration */}
      <section className="py-20 bg-[#F5F2EB] border-t border-[#E8E3D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <Badge variant="subtle" size="md">
              Integration Architecture
            </Badge>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#141413] tracking-tight">
              Seamlessly Integrates With Your Existing Stack
            </h2>
            <p className="text-base text-[#66615A] leading-relaxed">
              Whether you operate on Shopify Plus, Salesforce Commerce Cloud, or custom headless infrastructure, FITLY embeds without friction.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            <div className="bg-white p-8 rounded-2xl border border-[#E8E3D9] space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                <ShoppingCart className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-serif font-bold text-[#141413]">
                Shopify & E-Commerce Apps
              </h3>
              <p className="text-sm text-[#66615A] leading-relaxed">
                One-click app store install. Automatically maps product variant SKUs and size guides without manual spreadsheet uploads.
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-[#E8E3D9] space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                <Code2 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-serif font-bold text-[#141413]">
                Headless REST & GraphQL APIs
              </h3>
              <p className="text-sm text-[#66615A] leading-relaxed">
                For custom retail apps and high-volume multi-brand marketplaces. Real-time recommendation tokens in under 15ms.
              </p>
            </div>

            <div className="bg-white p-8 rounded-2xl border border-[#E8E3D9] space-y-4">
              <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                <BarChart3 className="w-6 h-6" />
              </div>
              <h3 className="text-xl font-serif font-bold text-[#141413]">
                Fit Defect & Return Heatmaps
              </h3>
              <p className="text-sm text-[#66615A] leading-relaxed">
                Uncover if a specific garment batch is running 1.5cm too narrow in the biceps before negative reviews accumulate.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Brand Inquiry Box */}
      <section className="py-20 sm:py-28 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-white p-8 sm:p-12 rounded-3xl border border-[#E8E3D9] shadow-sm text-center space-y-6">
          <Badge variant="gold" size="sm">
            Stage 1 Brand Pilot Initiative
          </Badge>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413] tracking-tight">
            Join Our Closed Retailer Pilot Program
          </h2>
          <p className="text-sm sm:text-base text-[#66615A] max-w-2xl mx-auto leading-relaxed">
            We are accepting 10 select apparel brands for our Q3 pilot cohort. Benefit from tailored model calibration, dedicated engineering onboarding, and zero platform fees for 6 months.
          </p>
          <div className="pt-2 flex flex-wrap items-center justify-center gap-3">
            <Button href="/contact?intent=brand" size="lg" variant="primary">
              Apply for Brand Pilot Cohort
            </Button>
            <Button href="/brand-portal" size="lg" variant="secondary">
              Access Brand Intelligence Portal
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
