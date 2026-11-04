import React from "react";
import { ArrowRight, ArrowUpRight, ShieldCheck, Sparkles, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { Badge } from "@/components/ui/Badge";
import { InteractiveFitSimulator } from "@/components/demo/InteractiveFitSimulator";
import { SizingProblem } from "@/components/home/SizingProblem";
import { SmartFitEngine } from "@/components/home/SmartFitEngine";
import { BodyProfileDemo } from "@/components/demo/BodyProfileDemo";
import { BrandMatrix } from "@/components/demo/BrandMatrix";
import { ShopperBrandBenefits } from "@/components/home/ShopperBrandBenefits";
import { DataPrivacySection } from "@/components/home/DataPrivacySection";
import { FaqSection } from "@/components/home/FaqSection";
import { CtaBanner } from "@/components/home/CtaBanner";

export default function HomePage() {
  const brandPills = ["Zara", "H&M", "Nike", "Adidas", "Uniqlo", "COS", "Levi's", "Ralph Lauren"];

  return (
    <div className="flex flex-col">
      {/* Hero Section */}
      <section className="relative pt-12 pb-20 sm:pt-20 sm:pb-28 bg-[#FAF8F5] overflow-hidden">
        {/* Subtle decorative background noise/glow */}
        <div className="absolute inset-0 bg-[radial-gradient(#E8E3D9_1px,transparent_1px)] [background-size:24px_24px] opacity-40 pointer-events-none" />

        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 relative z-10">
          <div className="max-w-4xl mx-auto text-center space-y-8">
            {/* Tagline Badge */}
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-[#EFECE5] border border-[#E0DACE] text-xs text-[#141413]">
              <Sparkles className="w-3.5 h-3.5 text-[#967046]" />
              <span className="font-medium tracking-wide">
                One body. Every brand. The right fit.
              </span>
            </div>

            {/* Headline */}
            <h1 className="text-4xl sm:text-6xl lg:text-7xl font-serif font-bold text-[#141413] tracking-tight leading-[1.08]">
              Your Body. Your Size. <br />
              <span className="italic font-normal">Every Brand.</span>
            </h1>

            {/* Supporting Text */}
            <p className="text-lg sm:text-xl text-[#57534E] max-w-2xl mx-auto leading-relaxed">
              Stop guessing your clothing size. Create your universal body profile and discover the perfect fit across your favorite fashion brands.
            </p>

            {/* CTA Buttons */}
            <div className="flex flex-col sm:flex-row items-center justify-center gap-3.5 pt-2">
              <Button href="/signup" size="lg" variant="primary" className="w-full sm:w-auto px-8">
                <span>Create My Fit Profile</span>
                <ArrowRight className="w-4 h-4" />
              </Button>
              <Button href="/how-it-works" size="lg" variant="outline" className="w-full sm:w-auto">
                How It Works
              </Button>
            </div>

            {/* Trust Badges */}
            <div className="flex flex-wrap items-center justify-center gap-6 pt-4 text-xs text-[#78716C]">
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
                Zero hardware required
              </span>
              <span className="flex items-center gap-1.5">
                <ShieldCheck className="w-4 h-4 text-[#967046]" />
                Private biometric encryption
              </span>
              <span className="flex items-center gap-1.5">
                <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
                94%+ first-time fit accuracy
              </span>
            </div>

            {/* Brand Strip */}
            <div className="pt-6 border-t border-[#E8E3D9]/60 max-w-3xl mx-auto">
              <p className="text-[11px] uppercase tracking-widest text-[#888279] font-semibold mb-3">
                Calibrated across global fashion houses
              </p>
              <div className="flex flex-wrap items-center justify-center gap-3">
                {brandPills.map((b) => (
                  <span
                    key={b}
                    className="px-3 py-1 rounded-md bg-white border border-[#E8E3D9] text-xs font-medium text-[#48443F] shadow-2xs"
                  >
                    {b}
                  </span>
                ))}
              </div>
            </div>
          </div>

          {/* Interactive Product Demonstration */}
          <div className="mt-16 sm:mt-20 max-w-5xl mx-auto">
            <InteractiveFitSimulator />
          </div>
        </div>
      </section>

      {/* The Sizing Problem Section */}
      <SizingProblem />

      {/* How FITLY Works (Methodology) */}
      <SmartFitEngine />

      {/* Universal Body Profile Demonstration Section */}
      <section className="py-20 sm:py-28 bg-[#FAF8F5] border-t border-[#E8E3D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-4 mb-16">
            <Badge variant="subtle" size="md">
              Dynamic Silhouette Modeling
            </Badge>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#141413] tracking-tight">
              One Universal Profile. Unlimited Brands.
            </h2>
            <p className="text-base sm:text-lg text-[#66615A] leading-relaxed">
              Your body is unique. FITLY stores your exact three-dimensional measurements once, adapting to your preferred silhouette drape.
            </p>
          </div>

          <BodyProfileDemo />
        </div>
      </section>

      {/* Brand Size Comparison Matrix Section */}
      <section className="py-20 sm:py-28 bg-[#F5F2EB] border-t border-[#E8E3D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-3xl mx-auto text-center space-y-4 mb-16">
            <Badge variant="subtle" size="md">
              Pattern Discrepancy Index
            </Badge>
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#141413] tracking-tight">
              Compare How Brands Cut Their Sizes
            </h2>
            <p className="text-base sm:text-lg text-[#66615A] leading-relaxed">
              Explore how pattern grading, armhole depth, and country origin create vast sizing variations between fashion brands.
            </p>
          </div>

          <BrandMatrix />
        </div>
      </section>

      {/* Smart Fit Recommendations Preview */}
      <section className="py-20 sm:py-28 bg-[#FAF8F5] border-t border-[#E8E3D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 items-center">
            <div className="lg:col-span-5 space-y-6">
              <Badge variant="subtle" size="md">
                Smart Fit Intelligence
              </Badge>
              <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413] tracking-tight">
                Beyond static size charts. Real garment ease analysis.
              </h2>
              <p className="text-base text-[#66615A] leading-relaxed">
                Standard size charts assume everyone with a 98cm chest wants identical tightness. FITLY computes physical garment ease, fabric elasticity (elastane vs raw denim), and your personal drape preference.
              </p>

              <div className="space-y-4 pt-2">
                <div className="p-4 rounded-xl bg-white border border-[#E8E3D9]">
                  <h4 className="text-sm font-semibold text-[#141413]">
                    Dynamic Ease Tolerance
                  </h4>
                  <p className="text-xs text-[#66615A] mt-1 leading-relaxed">
                    Evaluates +2cm to +6cm circumference allowance based on garment type (tailored blazer vs oversized hoodie).
                  </p>
                </div>
                <div className="p-4 rounded-xl bg-white border border-[#E8E3D9]">
                  <h4 className="text-sm font-semibold text-[#141413]">
                    Shoulder & Armhole Depth Modeling
                  </h4>
                  <p className="text-xs text-[#66615A] mt-1 leading-relaxed">
                    Flags restricted movement risk before you purchase, accounting for high European armscyes.
                  </p>
                </div>
              </div>

              <div className="pt-2">
                <Button href="/features" variant="outline" size="md">
                  <span>Explore All Platform Features</span>
                  <ArrowUpRight className="w-4 h-4" />
                </Button>
              </div>
            </div>

            <div className="lg:col-span-7 bg-white p-7 sm:p-9 rounded-2xl border border-[#E8E3D9] shadow-sm space-y-6">
              <div className="flex items-center justify-between pb-4 border-b border-[#E8E3D9]">
                <div>
                  <span className="text-xs font-semibold uppercase tracking-wider text-[#888279]">
                    Garment Ease Diagnostic Mockup
                  </span>
                  <h3 className="text-lg font-serif font-bold text-[#141413]">
                    Zara Double-Breasted Wool Blazer
                  </h3>
                </div>
                <Badge variant="neutral" size="sm">
                  Recommended: Size L
                </Badge>
              </div>

              <div className="space-y-4 text-xs sm:text-sm">
                <div className="flex justify-between items-center py-2.5 border-b border-[#F0ECE4]">
                  <span className="text-[#66615A]">Shopper Chest Measurement</span>
                  <span className="font-semibold text-[#141413]">98.0 cm</span>
                </div>
                <div className="flex justify-between items-center py-2.5 border-b border-[#F0ECE4]">
                  <span className="text-[#66615A]">Zara Pattern Size L Garment Spec</span>
                  <span className="font-semibold text-[#141413]">101.5 cm</span>
                </div>
                <div className="flex justify-between items-center py-2.5 border-b border-[#F0ECE4]">
                  <span className="text-[#66615A]">Net Fabric Ease</span>
                  <span className="font-semibold text-[#2E7D32]">+3.5 cm (Ideal tailored ease)</span>
                </div>
                <div className="flex justify-between items-center py-2.5 border-b border-[#F0ECE4]">
                  <span className="text-[#66615A]">If you chose Size M</span>
                  <span className="font-semibold text-[#B45309]">96.0 cm (-2.0 cm compression risk)</span>
                </div>
              </div>

              <div className="p-4 bg-[#F5F2EB] rounded-xl text-xs text-[#57534E] flex items-center justify-between">
                <span>
                  FITLY algorithm automatically detected the high armhole cut and advised sizing up from M to L.
                </span>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Shopper & Brand Benefits */}
      <ShopperBrandBenefits />

      {/* Data Privacy & Stewardship */}
      <DataPrivacySection />

      {/* FAQs */}
      <FaqSection />

      {/* Final Call to Action */}
      <CtaBanner />
    </div>
  );
}
