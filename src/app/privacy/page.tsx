import React from "react";
import type { Metadata } from "next";
import { Badge } from "@/components/ui/Badge";
import { SITE_CONFIG } from "@/lib/constants";

export const metadata: Metadata = {
  title: "Privacy Policy",
  description: "FITLY Biometric Privacy Charter and Data Protection Policy.",
};

export default function PrivacyPage() {
  return (
    <div className="bg-[#FAF8F5] py-16 sm:py-24">
      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 space-y-12">
        <div className="space-y-4 border-b border-[#E8E3D9] pb-8">
          <Badge variant="subtle" size="md">
            Legal & Security
          </Badge>
          <h1 className="text-3xl sm:text-5xl font-serif font-bold text-[#141413] tracking-tight">
            Privacy Policy & Biometric Charter
          </h1>
          <p className="text-xs text-[#78716C]">
            Effective Date: November 2, 2026 &bull; Last Revised: Version 1.0 (Foundation)
          </p>
        </div>

        <div className="prose prose-stone max-w-none text-sm sm:text-base text-[#57534E] leading-relaxed space-y-8">
          <section className="space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              1. Our Foundational Privacy Pledge
            </h2>
            <p>
              At {SITE_CONFIG.legalName} (&ldquo;FITLY&rdquo;, &ldquo;we&rdquo;, &ldquo;us&rdquo;), we recognize that human body measurements, anatomical dimensions, and sizing histories are deeply intimate personal information. We treat your physical specifications with the same standard of care and encryption typically reserved for biometric health records.
            </p>
            <p className="font-semibold text-[#141413]">
              We strictly NEVER sell, rent, monetize, or broker your personal body measurements to third-party advertisers, data aggregators, or marketing networks.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              2. Information We Collect
            </h2>
            <p>To provide accurate apparel sizing recommendations, FITLY collects:</p>
            <ul className="list-disc pl-5 space-y-1.5 text-xs sm:text-sm">
              <li>
                <strong>Account Credentials:</strong> Name, email address, hashed passwords, and authentication tokens.
              </li>
              <li>
                <strong>Body Measurements:</strong> Height, chest/bust circumference, waist circumference, hip breadth, inseam length, and shoulder width.
              </li>
              <li>
                <strong>Fit Preferences:</strong> Aesthetic silhouette inclinations (e.g. skin-tight, tailored, relaxed, oversized).
              </li>
              <li>
                <strong>Wardrobe Reference Points:</strong> Information regarding brands and garment models you already own that fit well.
              </li>
            </ul>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              3. How Your Data Is Utilized
            </h2>
            <p>
              Your data is solely processed to compute mathematical intersections with apparel brand pattern blocks and generate garment size recommendations (e.g., &ldquo;Zara Size L&rdquo;).
            </p>
            <p>
              When communicating with e-commerce brand integrations, FITLY utilizes a tokenized architecture. Partner retail sites receive only the recommended size code for their storefront; your actual physical dimensions remain encrypted inside the FITLY vault.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              4. Technical Security & Encryption Standards
            </h2>
            <p>
              All body measurement profiles are encrypted at rest using AES-256 standards. All data transmission between your browser and our platform operates strictly over TLS 1.3 encrypted sockets.
            </p>
          </section>

          <section className="space-y-3">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              5. Your Rights: Export & Instant Deletion
            </h2>
            <p>
              Under global privacy frameworks including GDPR (General Data Protection Regulation) and CCPA (California Consumer Privacy Act), you hold unconditional rights to:
            </p>
            <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm">
              <li>Export your complete measurement record in standard JSON/CSV format.</li>
              <li>Permanently purge your account, biometric dimensions, and history with one click.</li>
              <li>Revoke authorization for third-party storefront tokens at any moment.</li>
            </ul>
          </section>

          <section className="space-y-3 pt-4 border-t border-[#E8E3D9]">
            <h2 className="text-xl font-serif font-bold text-[#141413]">
              6. Data Protection Inquiries
            </h2>
            <p className="text-xs sm:text-sm">
              For any questions regarding our biometric privacy protocol or to exercise statutory privacy rights, email our Data Protection Officer at{" "}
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
