import React from "react";
import { Accordion } from "@/components/ui/Accordion";
import { FAQS } from "@/lib/constants";
import { Badge } from "@/components/ui/Badge";
import Link from "next/link";

export function FaqSection() {
  return (
    <section className="py-20 sm:py-28 bg-[#FAF8F5] border-t border-[#E8E3D9]">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="text-center space-y-4 mb-16">
          <Badge variant="subtle" size="md">
            Common Inquiries
          </Badge>
          <h2 className="text-3xl sm:text-4xl lg:text-5xl font-serif font-bold text-[#141413] tracking-tight">
            Frequently Asked Questions
          </h2>
          <p className="text-base sm:text-lg text-[#66615A] leading-relaxed">
            Everything you need to know about the FITLY universal sizing system and privacy guarantees.
          </p>
        </div>

        <div className="bg-white p-6 sm:p-10 rounded-2xl border border-[#E8E3D9] shadow-xs">
          <Accordion items={FAQS} />
        </div>

        <div className="mt-8 text-center text-xs sm:text-sm text-[#78716C]">
          Have a specific brand or integration question?{" "}
          <Link
            href="/contact"
            className="text-[#141413] font-medium underline hover:text-[#967046]"
          >
            Speak with our sizing concierge
          </Link>
        </div>
      </div>
    </section>
  );
}
