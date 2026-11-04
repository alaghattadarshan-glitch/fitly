"use client";

import React, { useState } from "react";
import Link from "next/link";
import { ArrowRight, Check, ShieldCheck } from "lucide-react";
import { SITE_CONFIG } from "@/lib/constants";

export function Footer() {
  const [email, setEmail] = useState("");
  const [subscribed, setSubscribed] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (email) {
      setSubscribed(true);
      setEmail("");
    }
  };

  return (
    <footer className="bg-[#141413] text-[#FAF8F5] pt-16 pb-12 border-t border-[#292623]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="grid grid-cols-1 md:grid-cols-12 gap-12 pb-16 border-b border-[#292623]">
          {/* Brand Col */}
          <div className="md:col-span-5 space-y-6">
            <div className="flex items-center gap-3">
              <div className="w-8 h-8 rounded-sm bg-[#FAF8F5] flex items-center justify-center text-[#141413] font-serif font-bold text-lg">
                F
              </div>
              <span className="font-serif text-xl tracking-[0.25em] font-bold text-[#FAF8F5] uppercase">
                FITLY
              </span>
            </div>
            <p className="text-sm text-[#A8A29E] leading-relaxed max-w-sm">
              Universal clothing size and fit recommendation platform. Measure once, unlock your exact size across every major fashion brand, and shop with total dimensional confidence.
            </p>
            <div className="flex items-center gap-2 text-xs text-[#78716C] pt-2">
              <ShieldCheck className="w-4 h-4 text-[#D8D2C4]" />
              <span>Biometric privacy guaranteed &bull; Zero advertising data brokerage</span>
            </div>
          </div>

          {/* Platform Links */}
          <div className="md:col-span-2 space-y-4">
            <h4 className="text-xs font-semibold tracking-widest uppercase text-[#A8A29E]">
              Platform
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/how-it-works"
                  className="text-[#D8D2C4] hover:text-white transition-colors"
                >
                  How It Works
                </Link>
              </li>
              <li>
                <Link
                  href="/features"
                  className="text-[#D8D2C4] hover:text-white transition-colors"
                >
                  Features
                </Link>
              </li>
              <li>
                <Link
                  href="/pricing"
                  className="text-[#D8D2C4] hover:text-white transition-colors"
                >
                  Pricing
                </Link>
              </li>
              <li>
                <Link
                  href="/brands"
                  className="text-[#D8D2C4] hover:text-white transition-colors"
                >
                  Brand Sizing Directory
                </Link>
              </li>
              <li>
                <Link
                  href="/admin"
                  className="text-[#D8D2C4] hover:text-white transition-colors text-xs opacity-75"
                >
                  Admin Intelligence
                </Link>
              </li>
            </ul>
          </div>

          {/* Solutions & Company Links */}
          <div className="md:col-span-2 space-y-4">
            <h4 className="text-xs font-semibold tracking-widest uppercase text-[#A8A29E]">
              Ecosystem
            </h4>
            <ul className="space-y-2.5 text-sm">
              <li>
                <Link
                  href="/for-brands"
                  className="text-[#D8D2C4] hover:text-white transition-colors"
                >
                  For Fashion Brands
                </Link>
              </li>
              <li>
                <Link
                  href="/about"
                  className="text-[#D8D2C4] hover:text-white transition-colors"
                >
                  About FITLY
                </Link>
              </li>
              <li>
                <Link
                  href="/contact"
                  className="text-[#D8D2C4] hover:text-white transition-colors"
                >
                  Contact Concierge
                </Link>
              </li>
              <li>
                <Link
                  href="/login"
                  className="text-[#D8D2C4] hover:text-white transition-colors"
                >
                  Member Sign In
                </Link>
              </li>
            </ul>
          </div>

          {/* Newsletter / Early Access */}
          <div className="md:col-span-3 space-y-4">
            <h4 className="text-xs font-semibold tracking-widest uppercase text-[#A8A29E]">
              Fit Updates & Drops
            </h4>
            <p className="text-xs text-[#A8A29E] leading-relaxed">
              Receive quarterly fashion sizing index reports, brand grading alerts, and platform release notes.
            </p>
            {subscribed ? (
              <div className="flex items-center gap-2 p-3 rounded-md bg-[#221F1C] border border-[#3E3832] text-xs text-[#FAF8F5]">
                <Check className="w-4 h-4 text-[#D8D2C4]" />
                <span>You are on the priority sizing access list.</span>
              </div>
            ) : (
              <form onSubmit={handleSubscribe} className="space-y-2">
                <div className="flex items-center gap-2">
                  <input
                    type="email"
                    required
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    placeholder="Enter your email"
                    className="w-full px-3.5 py-2 text-xs bg-[#221F1C] border border-[#3E3832] rounded-md text-[#FAF8F5] placeholder-[#78716C] focus:outline-none focus:border-[#FAF8F5] transition-colors"
                  />
                  <button
                    type="submit"
                    className="px-3 py-2 bg-[#FAF8F5] text-[#141413] rounded-md hover:bg-[#EAE5DC] transition-colors shrink-0 text-xs font-medium cursor-pointer"
                    aria-label="Subscribe to newsletter"
                  >
                    <ArrowRight className="w-3.5 h-3.5" />
                  </button>
                </div>
                <p className="text-[10px] text-[#78716C]">
                  No spam. Unsubscribe anytime with one click.
                </p>
              </form>
            )}
          </div>
        </div>

        {/* Bottom Legal bar */}
        <div className="pt-8 flex flex-col sm:flex-row items-center justify-between gap-4 text-xs text-[#78716C]">
          <p>
            &copy; 2026 {SITE_CONFIG.legalName}. All rights reserved.
          </p>
          <div className="flex items-center gap-6">
            <Link
              href="/privacy"
              className="hover:text-[#D8D2C4] transition-colors"
            >
              Privacy Policy
            </Link>
            <Link
              href="/terms"
              className="hover:text-[#D8D2C4] transition-colors"
            >
              Terms & Conditions
            </Link>
            <Link
              href="/contact"
              className="hover:text-[#D8D2C4] transition-colors"
            >
              Security
            </Link>
          </div>
        </div>
      </div>
    </footer>
  );
}
