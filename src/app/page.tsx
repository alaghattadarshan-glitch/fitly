import React from "react";
import { ArrowRight, ArrowUpRight } from "lucide-react";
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
import { UnifiedFitlyHub } from "@/components/UnifiedFitlyHub";

export default function HomePage() {
  return (
    <div className="flex flex-col">
      {/* Editorial Hero Section */}
      <section className="relative pt-14 pb-20 sm:pt-20 sm:pb-28 bg-[#FAF8F5] border-b border-[#E8E3D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-12 lg:gap-16 items-center">
            {/* Left Column: Editorial Headline & CTAs */}
            <div className="lg:col-span-7 space-y-8">
              <div className="inline-flex items-center gap-2.5 text-xs uppercase tracking-[0.2em] text-[#967046] font-semibold">
                <span className="w-6 h-[1px] bg-[#967046]" />
                <span>One Body. Every Brand. The Right Fit.</span>
              </div>

              <h1 className="text-[2.25rem] sm:text-5xl lg:text-[4.25rem] font-serif font-bold text-[#141413] tracking-tight leading-[1.08]">
                Your fit. <br />
                <span className="italic font-normal text-[#48443F]">Without the guesswork.</span>
              </h1>

              <p className="text-base sm:text-xl text-[#57534E] max-w-xl leading-relaxed">
                One personal fit profile. Intelligent size recommendations across the brands you love.
              </p>

              <div className="flex flex-col sm:flex-row items-stretch sm:items-center gap-3.5 pt-1">
                <Button href="#fitly-hub" size="lg" variant="primary" className="px-8">
                  <span>Analyze Product &amp; Size</span>
                  <ArrowRight className="w-4 h-4" />
                </Button>
                <Button href="#how-it-works" size="lg" variant="outline">
                  Explore FITLY
                </Button>
              </div>

              <div className="pt-6 border-t border-[#E8E3D9] space-y-2.5">
                <p className="text-[11px] uppercase tracking-[0.18em] text-[#888279] font-semibold">
                  Sample &amp; Verified Brand Charts
                </p>
                <p className="text-xs sm:text-sm text-[#48443F] tracking-wide leading-relaxed">
                  Zara &middot; Uniqlo &middot; ASKET &middot; KOTN &middot; Colorful Standard &middot; Nudie Jeans &middot; Nike &middot; Levi&apos;s
                </p>
              </div>
            </div>

            {/* Right Column: Editorial Fit Match Composition */}
            <div className="lg:col-span-5">
              <div className="bg-white border border-[#E8E3D9] rounded-xl p-6 sm:p-8 shadow-xs space-y-6">
                <div className="flex items-start justify-between border-b border-[#F0ECE4] pb-5">
                  <div>
                    <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#967046] block">
                      Recommended Size
                    </span>
                    <div className="flex items-baseline gap-3 mt-1">
                      <span className="text-5xl font-serif font-bold text-[#141413]">L</span>
                      <span className="text-xs text-[#66615A]">
                        Best match for your Regular Fit preference
                      </span>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 rounded-sm bg-[#F3EFE9] border border-[#E3DDCF] text-[11px] font-mono text-[#141413]">
                    96 / 100
                  </span>
                </div>

                <div className="space-y-3 text-xs">
                  <div className="flex items-center justify-between py-1.5 border-b border-[#F0ECE4]">
                    <span className="text-[#66615A]">Your Chest</span>
                    <span className="font-mono font-semibold text-[#141413]">102.0 cm</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-[#F0ECE4]">
                    <span className="text-[#66615A]">ASKET Size L (Garment Spec)</span>
                    <span className="font-mono font-semibold text-[#141413]">110.0 cm (+8.0 cm ease)</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5 border-b border-[#F0ECE4]">
                    <span className="text-[#66615A]">KOTN Equivalent</span>
                    <span className="font-mono font-semibold text-[#141413]">Size M (112.0 cm)</span>
                  </div>
                  <div className="flex items-center justify-between py-1.5">
                    <span className="text-[#66615A]">Confidence</span>
                    <span className="font-mono text-[#2E7D32] font-semibold">High &middot; Verified Spec</span>
                  </div>
                </div>

                <div className="p-3.5 bg-[#FAF8F5] border border-[#E8E3D9] rounded-lg text-xs text-[#57534E] leading-relaxed">
                  Same body, different labels: FITLY compares actual garment dimensions so you never assume Size M equals Size M across brands.
                </div>
              </div>
            </div>
          </div>

          {/* Interactive Product Demonstration */}
          <div className="mt-16 sm:mt-20">
            <InteractiveFitSimulator />
          </div>
        </div>
      </section>

      {/* Unified Single-Link Workspace: Before You Buy + Find My Size + Admin Review */}
      <UnifiedFitlyHub />

      {/* 3-Step Editorial Workflow */}
      <section id="how-it-works" className="py-20 sm:py-24 bg-white border-b border-[#E8E3D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
          <div className="max-w-2xl space-y-3 mb-14">
            <span className="text-xs uppercase tracking-[0.2em] text-[#967046] font-semibold block">
              How FITLY Works
            </span>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413] tracking-tight">
              Three steps to dimensional certainty.
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8 lg:gap-12">
            <div className="border-t-2 border-[#141413] pt-6 space-y-2.5">
              <span className="font-mono text-xs text-[#967046] font-semibold">01</span>
              <h3 className="text-xl font-serif font-bold text-[#141413]">Create Your Profile</h3>
              <p className="text-sm text-[#66615A] leading-relaxed">
                Enter your upper-body, lower-body, and category fit preferences once using our guided tape-measure instructions.
              </p>
            </div>
            <div className="border-t-2 border-[#141413] pt-6 space-y-2.5">
              <span className="font-mono text-xs text-[#967046] font-semibold">02</span>
              <h3 className="text-xl font-serif font-bold text-[#141413]">Compare Every Brand</h3>
              <p className="text-sm text-[#66615A] leading-relaxed">
                FITLY analyses brand-specific size charts, distinguishes flat-lay vs. body specs, and normalizes fabric stretch.
              </p>
            </div>
            <div className="border-t-2 border-[#141413] pt-6 space-y-2.5">
              <span className="font-mono text-xs text-[#967046] font-semibold">03</span>
              <h3 className="text-xl font-serif font-bold text-[#141413]">Find Your Fit</h3>
              <p className="text-sm text-[#66615A] leading-relaxed">
                Receive personalized size recommendations with clear dimension-by-dimension explanations and confidence ratings.
              </p>
            </div>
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
