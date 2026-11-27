"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, Mail } from "lucide-react";

const FOOTER_NAV = [
  { label: "About", href: "/about" },
  { label: "Find My Size", href: "/find-my-size" },
  { label: "Brands", href: "/brands" },
  { label: "Privacy", href: "/privacy" },
  { label: "Terms", href: "/terms" },
];

export function Footer() {
  const pathname = usePathname();

  // Do not render the public marketing footer inside authenticated workspaces or enterprise portals
  if (
    pathname?.startsWith("/dashboard") ||
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/brand-portal")
  ) {
    return null;
  }

  return (
    <footer className="bg-[#141413] text-[#FAF8F5] border-t border-[#292623]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-14 sm:py-16">
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-10 pb-10 border-b border-[#292623]">
          {/* Brand Identity */}
          <div className="space-y-3 max-w-md">
            <Link href="/" className="inline-flex items-center gap-3 group">
              <div className="w-7 h-7 rounded-sm bg-[#FAF8F5] flex items-center justify-center text-[#141413] font-serif font-bold text-sm">
                F
              </div>
              <span className="font-serif text-xl tracking-[0.25em] font-bold text-[#FAF8F5] uppercase">
                FITLY
              </span>
            </Link>
            <p className="text-sm text-[#D8D2C4] font-serif italic">
              One Body. Every Brand. The Right Fit.
            </p>
          </div>

          {/* Primary Public Navigation */}
          <nav aria-label="Footer Navigation" className="flex flex-wrap items-center gap-x-7 gap-y-3 text-xs tracking-wide uppercase">
            {FOOTER_NAV.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className="text-[#D8D2C4] hover:text-white transition-colors font-medium"
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        {/* Bottom Bar: Developer Credit + Socials + Copyright */}
        <div className="pt-8 flex flex-col sm:flex-row items-start sm:items-center justify-between gap-4 text-xs text-[#A8A29E]">
          <div className="flex flex-col sm:flex-row sm:items-center gap-2 sm:gap-4">
            <span className="text-[#D8D2C4]">Made with care by Darshan Prabhu K.</span>
            <span className="hidden sm:inline text-[#48443F]">|</span>
            <div className="flex items-center gap-4">
              <a
                href="https://github.com/alaghattadarshan-glitch"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#A8A29E] hover:text-white transition-colors"
                aria-label="GitHub"
              >
                <span>GitHub</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
              <a
                href="https://www.linkedin.com/in/darshan-prabhu-k-63275231b"
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-[#A8A29E] hover:text-white transition-colors"
                aria-label="LinkedIn"
              >
                <span>LinkedIn</span>
                <ArrowUpRight className="w-3 h-3" />
              </a>
              <a
                href="mailto:alaghattadarshan@gmail.com"
                className="inline-flex items-center gap-1.5 text-[#A8A29E] hover:text-white transition-colors"
                aria-label="Email"
              >
                <Mail className="w-3.5 h-3.5" />
                <span>Email</span>
              </a>
            </div>
          </div>

          <p className="text-[#78716C]">© 2026 FITLY. All rights reserved.</p>
        </div>
      </div>
    </footer>
  );
}
