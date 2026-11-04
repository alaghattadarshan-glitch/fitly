import React from "react";
import { Lock, EyeOff, FileText, CheckCircle2 } from "lucide-react";
import { Badge } from "@/components/ui/Badge";
import Link from "next/link";

export function DataPrivacySection() {
  const pillars = [
    {
      icon: Lock,
      title: "Bank-Grade Encryption",
      description:
        "Your anatomical measurements and physical profile are encrypted with AES-256 at rest and TLS 1.3 in transit.",
    },
    {
      icon: EyeOff,
      title: "Zero Advertising Monetization",
      description:
        "We never sell, rent, or broker your personal body dimensions to ad networks, data brokers, or marketing consortiums.",
    },
    {
      icon: FileText,
      title: "Tokenized Retail Queries",
      description:
        "When you shop on partner stores, they only receive your recommended size code ('Size L'). Your raw dimensions remain private.",
    },
  ];

  return (
    <section className="py-20 sm:py-24 bg-[#FAF8F5] border-t border-[#E8E3D9]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="bg-[#FAF8F5] rounded-3xl border border-[#E8E3D9] p-8 sm:p-14 relative overflow-hidden">
          <div className="max-w-3xl space-y-4 mb-12">
            <Badge variant="subtle" size="md">
              Data Stewardship
            </Badge>
            <h2 className="text-3xl sm:text-4xl font-serif font-bold text-[#141413] tracking-tight">
              Your body data belongs exclusively to you.
            </h2>
            <p className="text-base text-[#66615A] leading-relaxed">
              We treat body measurements with the same security and dignity as health records. Here is our unwavering commitment to your privacy.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
            {pillars.map((pillar, idx) => {
              const Icon = pillar.icon;
              return (
                <div
                  key={idx}
                  className="bg-white p-6 rounded-xl border border-[#E8E3D9] space-y-3"
                >
                  <div className="w-10 h-10 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                    <Icon className="w-5 h-5" />
                  </div>
                  <h3 className="text-base font-semibold text-[#141413]">
                    {pillar.title}
                  </h3>
                  <p className="text-xs sm:text-sm text-[#66615A] leading-relaxed">
                    {pillar.description}
                  </p>
                </div>
              );
            })}
          </div>

          <div className="mt-10 pt-6 border-t border-[#E8E3D9] flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#78716C]">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="w-4 h-4 text-[#2E7D32]" />
              <span>Full compliance with GDPR, CCPA, and global biometric privacy frameworks.</span>
            </div>
            <Link
              href="/privacy"
              className="font-medium text-[#141413] underline hover:text-[#967046] transition-colors"
            >
              Read Complete Privacy Charter &rarr;
            </Link>
          </div>
        </div>
      </div>
    </section>
  );
}
