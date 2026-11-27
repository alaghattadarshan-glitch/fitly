import React from "react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import { ArrowRight, ShieldCheck, Heart, Compass } from "lucide-react";

export const metadata: Metadata = {
  title: "About Us",
  description:
    "Learn about the mission, values, and engineering team behind FITLY's universal fashion sizing technology.",
};

export default function AboutPage() {
  const values = [
    {
      icon: Compass,
      title: "Radical Dimensional Precision",
      description:
        "We reject arbitrary letters (S/M/L) as an outdated proxy for the human body. We engineer solutions anchored in physical geometry.",
    },
    {
      icon: ShieldCheck,
      title: "Absolute Biometric Privacy",
      description:
        "Your anatomical proportions are personal. We protect your measurements with military-grade encryption and will never sell your profile to data brokers.",
    },
    {
      icon: Heart,
      title: "Sustainable Fashion Ecosystem",
      description:
        "Every eliminated return saves fuel, packaging, and keeps perfectly good clothing out of municipal incinerators and landfills.",
    },
  ];

  return (
    <div className="bg-[#FAF8F5]">
      {/* Header */}
      <section className="pt-16 pb-20 sm:pt-24 sm:pb-28 border-b border-[#E8E3D9]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <Badge variant="subtle" size="md">
            Our Purpose & Vision
          </Badge>
          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-[#141413] tracking-tight">
            Building the Universal Standard for Fashion Fit
          </h1>
          <p className="text-lg sm:text-xl text-[#66615A] leading-relaxed max-w-3xl mx-auto">
            FITLY was founded on a simple conviction: you shouldn&apos;t need a PhD in international sizing charts just to buy a shirt that fits.
          </p>
        </div>
      </section>

      {/* Origin Story */}
      <section className="py-20 sm:py-28 max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-8">
        <div className="space-y-4">
          <span className="text-xs font-semibold uppercase tracking-widest text-[#967046]">
            The Genesis
          </span>
          <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413] tracking-tight">
            Why fashion sizing is 50 years behind the rest of technology
          </h2>
        </div>

        <div className="prose prose-stone text-sm sm:text-base text-[#57534E] leading-relaxed space-y-6">
          <p>
            In the 1940s, governments attempted to standardize clothing sizes based on a small sample of military recruits. Decades later, as fashion shifted to global fast-fashion manufacturing, every brand began modifying their internal &ldquo;fit models&rdquo; to flatter specific consumer demographics—a practice known as <em>vanity sizing</em>.
          </p>
          <p>
            Today, a &ldquo;Size 8&rdquo; dress or a &ldquo;Medium&rdquo; button-down means completely different things across Zara, Nike, Uniqlo, and COS. Shoppers are forced into &ldquo;bracket ordering&rdquo;—buying 3 sizes of the same piece and returning the two that don&apos;t fit.
          </p>
          <p>
            The result? Roughly <strong>24.4% of online apparel orders are returned</strong> (Coresight Research)—with <strong>53% driven by wrong size or poor fit</strong>—contributing to 24 million metric tons of CO₂ and 9.5 billion lbs of US landfill waste annually (Optoro).
          </p>
          <p>
            We created <strong>FITLY</strong> to permanently solve this. By treating human anatomy as an immutable coordinate framework, we build the mathematical bridge between your body and every garment on earth.
          </p>
        </div>
      </section>

      {/* Core Values */}
      <section className="py-20 bg-[#F5F2EB] border-t border-[#E8E3D9]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-16">
          <div className="max-w-3xl mx-auto text-center space-y-4">
            <Badge variant="subtle" size="md">
              Core Principles
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413] tracking-tight">
              What We Stand For
            </h2>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {values.map((val, idx) => {
              const Icon = val.icon;
              return (
                <div
                  key={idx}
                  className="bg-white p-8 rounded-2xl border border-[#E8E3D9] shadow-xs space-y-4"
                >
                  <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-xl font-serif font-bold text-[#141413]">
                    {val.title}
                  </h3>
                  <p className="text-sm text-[#66615A] leading-relaxed">
                    {val.description}
                  </p>
                </div>
              );
            })}
          </div>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-20 bg-[#141413] text-white text-center">
        <div className="max-w-3xl mx-auto px-4 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight">
            Join the Universal Fit Movement
          </h2>
          <p className="text-[#A8A29E] text-sm sm:text-base">
            Create your profile once and shop with confidence forever.
          </p>
          <div className="pt-2">
            <Button href="/signup" size="lg" variant="gold">
              <span>Create My Fit Profile</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
