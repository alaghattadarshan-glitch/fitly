import React from "react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/Badge";
import { SITE_CONFIG } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Terms and Conditions",
  description: "Terms and Conditions of Use for the FITLY Fashion Technology Platform.",
};

export default function TermsPage() {
  return (
    <div className="bg-[#FAF8F5] py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="space-y-4 border-b border-[#E8E3D9] pb-8">
          <Badge variant="subtle" size="md">
            Legal Agreement
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#141413] tracking-tight">
            Terms & Conditions of Service
          </h1>
          <p className="text-xs text-[#78716C]">
            Effective Date: November 2, 2026 &bull; Last Revised: Version 1.0 (Foundation)
          </p>
        </div>

        <div className="prose prose-stone max-w-none text-sm sm:text-base text-[#57534E] leading-relaxed space-y-8">
          <section className="space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              1. Agreement to Terms
            </h2>
            <p>
              By accessing or using the FITLY website, platform, application programming interfaces, or associated services (collectively, the &ldquo;Service&rdquo;), operated by {SITE_CONFIG.legalName} (&ldquo;FITLY&rdquo;), you agree to be bound by these Terms and Conditions.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              2. Sizing Recommendations Nature & Scope
            </h2>
            <p>
              FITLY provides algorithmic size and fit advisory recommendations based on user-provided body dimensions, garment ease allowances, and publicly reported brand grading specifications.
            </p>
            <p>
              While FITLY strives for maximal precision (achieving 94%+ verified accuracy), apparel manufacturing involves physical tolerances, post-production textile shrinkage, and individual garment assembly variance (+/- 1-2cm). FITLY recommendations are designed as advanced purchasing guides and do not constitute an absolute guarantee of tailor-made fit.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              3. User Responsibilities & Account Security
            </h2>
            <p>
              You agree to provide truthful and reasonably accurate measurement approximations. You are responsible for maintaining the confidentiality of your login credentials and for all activities that occur under your account.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              4. Intellectual Property
            </h2>
            <p>
              The FITLY platform, including proprietary pattern matching algorithms, ease tolerance formulas, visual interfaces, logos, and digital designs, is the exclusive intellectual property of {SITE_CONFIG.legalName}. Brand names such as Zara, H&M, Nike, Adidas, Uniqlo, and COS are trademarks of their respective owners and are referenced solely for comparative size identification purposes.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              5. Limitation of Liability
            </h2>
            <p>
              To the maximum extent permitted by applicable law, FITLY shall not be liable for any indirect, incidental, or consequential damages resulting from your use of the Service, including third-party return shipping fees, merchant restocking penalties, or retail inventory availability.
            </p>
          </section>

          <section className="space-y-3 pt-4 border-t border-[#E8E3D9]">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              6. Contact Information
            </h2>
            <p className="text-xs sm:text-sm">
              For questions regarding these Terms, contact our legal counsel at{" "}
              <a
                href={`mailto:${SITE_CONFIG.supportEmail}`}
                className="text-[#141413] underline font-medium"
              >
                {SITE_CONFIG.supportEmail}
              </a>
              .
            </p>
          </section>
        </div>
      </div>
    </div>
  );
}
