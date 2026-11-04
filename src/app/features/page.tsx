import React from "react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/Badge";
import { Button } from "@/components/ui/Button";
import {
  Ruler,
  Globe2,
  Sliders,
  Users,
  ShieldCheck,
  Layers,
  Sparkles,
  Zap,
  ArrowRight,
} from "lucide-react";

export const metadata: Metadata = {
  title: "Features",
  description:
    "Explore the architectural capabilities of the FITLY universal fashion sizing platform.",
};

export default function FeaturesPage() {
  const featureList = [
    {
      icon: Ruler,
      title: "Universal Body Profile Vault",
      description:
        "Input your physical chest, waist, hip, inseam, shoulder width, and sleeve dimensions once. Supports metric (cm) and imperial (in) with instant conversion.",
    },
    {
      icon: Globe2,
      title: "250+ Fashion Brand Matrix",
      description:
        "Instant matching across fast fashion giants (Zara, H&M), athletic apparel leaders (Nike, Adidas, Lululemon), contemporary labels (Uniqlo, COS), and luxury houses.",
    },
    {
      icon: Sliders,
      title: "Garment Ease & Silhouette Controls",
      description:
        "Choose your preferred drape—from skin-tight athletic compression, to tailored European cuts, to architectural oversized fits.",
    },
    {
      icon: Layers,
      title: "Fabric Elasticity & Shrinkage Modeling",
      description:
        "Distinguishes between 100% rigid non-stretch twill and elastane-infused performance knit to predict post-wash fit stability.",
    },
    {
      icon: Users,
      title: "Multi-Profile Management (Family & Gifting)",
      description:
        "Save profiles for yourself, partner, and family members. Never buy the wrong gift size for holidays or birthdays again.",
    },
    {
      icon: ShieldCheck,
      title: "Zero-Knowledge Biometric Vault",
      description:
        "Your measurements are encrypted with AES-256 and never shared raw with retailers or data brokers. Only tokenized size codes are transmitted.",
    },
    {
      icon: Zap,
      title: "Rapid Reference Garment Calibration",
      description:
        "No measuring tape? No problem. Simply select two garments in your wardrobe that fit you exceptionally well to reverse-engineer your baseline.",
    },
    {
      icon: Sparkles,
      title: "Global Sizing Scale Translation",
      description:
        "Flawlessly translates between US, UK, EU, IT, FR, and Asian (JP/KR) sizing systems with pattern grading adjustment factors.",
    },
  ];

  return (
    <div className="bg-[#FAF8F5]">
      {/* Header */}
      <section className="pt-16 pb-20 sm:pt-24 sm:pb-28 border-b border-[#E8E3D9]">
        <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 text-center space-y-6">
          <Badge variant="subtle" size="md">
            Product Capabilities
          </Badge>
          <h1 className="text-4xl sm:text-6xl font-serif font-bold text-[#141413] tracking-tight">
            Engineered for Precision Fashion Sizing
          </h1>
          <p className="text-lg sm:text-xl text-[#66615A] leading-relaxed">
            Every feature in FITLY is built to eliminate fit uncertainty, reduce environmental waste, and empower your personal style.
          </p>
        </div>
      </section>

      {/* Grid */}
      <section className="py-20 sm:py-28 max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
          {featureList.map((feat, idx) => {
            const Icon = feat.icon;
            return (
              <div
                key={idx}
                className="bg-white p-7 rounded-2xl border border-[#E8E3D9] shadow-xs flex flex-col justify-between hover:border-[#141413] transition-all duration-200"
              >
                <div className="space-y-4">
                  <div className="w-12 h-12 rounded-xl bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                    <Icon className="w-6 h-6" />
                  </div>
                  <h3 className="text-lg font-serif font-bold text-[#141413] leading-snug">
                    {feat.title}
                  </h3>
                </div>
                <p className="text-xs sm:text-sm text-[#66615A] leading-relaxed mt-4 pt-4 border-t border-[#F0ECE4]">
                  {feat.description}
                </p>
              </div>
            );
          })}
        </div>

        {/* Roadmap Stage 1 Notice */}
        <div className="mt-16 bg-[#F5F2EB] p-8 rounded-2xl border border-[#E8E3D9] flex flex-col md:flex-row items-center justify-between gap-6">
          <div className="space-y-2">
            <Badge variant="gold" size="sm">
              Stage 1 Foundation Milestone
            </Badge>
            <h3 className="text-xl font-serif font-bold text-[#141413]">
              Active Development & Platform Rollout
            </h3>
            <p className="text-xs sm:text-sm text-[#66615A] max-w-2xl leading-relaxed">
              We are currently in Stage 1 establishing our universal core architecture. Automated e-commerce checkout injection, mobile camera scanning, and direct retailer API integrations will be phased in during upcoming stages.
            </p>
          </div>
          <Button href="/signup" variant="primary" size="md" className="shrink-0">
            Join Early Access
          </Button>
        </div>
      </section>

      {/* Bottom CTA */}
      <section className="py-20 bg-[#141413] text-white text-center">
        <div className="max-w-3xl mx-auto px-4 space-y-6">
          <h2 className="text-3xl sm:text-4xl font-serif font-bold tracking-tight">
            Experience Universal Sizing Today
          </h2>
          <p className="text-[#A8A29E] text-sm sm:text-base">
            Create your universal body profile and discover sizing across your favorite brands.
          </p>
          <div className="pt-2">
            <Button href="/signup" size="lg" variant="gold">
              <span>Create My Free Profile</span>
              <ArrowRight className="w-4 h-4" />
            </Button>
          </div>
        </div>
      </section>
    </div>
  );
}
