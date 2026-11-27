"use client";

import React, { useState, useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X, ArrowUpRight } from "lucide-react";
import { Button } from "@/components/ui/Button";
import { cn } from "@/lib/utils";

const NAV_LINKS = [
  { name: "Find My Size", href: "/find-my-size" },
  { name: "How It Works", href: "/how-it-works" },
  { name: "Brand Directory", href: "/brands" },
  { name: "Features", href: "/features" },
  { name: "For Brands", href: "/for-brands" },
  { name: "Pricing", href: "/pricing" },
  { name: "About", href: "/about" },
];

export function Navbar() {
  const [openOnPathname, setOpenOnPathname] = useState<string | null>(null);
  const [scrolled, setScrolled] = useState(false);
  const pathname = usePathname();
  const mobileMenuOpen = openOnPathname === pathname;

  useEffect(() => {
    const handleScroll = () => {
      setScrolled(window.scrollY > 20);
    };
    window.addEventListener("scroll", handleScroll, { passive: true });
    return () => window.removeEventListener("scroll", handleScroll);
  }, []);

  // Prevent background scrolling when mobile menu is open
  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = "hidden";
    } else {
      document.body.style.overflow = "";
    }
    return () => {
      document.body.style.overflow = "";
    };
  }, [mobileMenuOpen]);

  const closeMobileMenu = () => setOpenOnPathname(null);

  // Portals and dashboard use their own dedicated workspace navigation
  if (
    pathname?.startsWith("/dashboard") ||
    pathname?.startsWith("/admin") ||
    pathname?.startsWith("/brand-portal")
  ) {
    return null;
  }

  return (
    <header
      className={cn(
        "sticky top-0 z-50 w-full transition-all duration-200 border-b",
        scrolled
          ? "bg-[#FAF8F5]/90 backdrop-blur-md border-[#E8E3D9] shadow-xs"
          : "bg-[#FAF8F5] border-transparent"
      )}
    >
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex items-center justify-between h-20">
          {/* Logo */}
          <Link
            href="/"
            className="flex items-center gap-2.5 group focus:outline-none"
            aria-label="FITLY Homepage"
          >
            <div className="w-8 h-8 rounded-sm bg-[#141413] flex items-center justify-center text-[#FAF8F5] font-serif font-bold text-lg tracking-wider transition-transform group-hover:scale-105">
              F
            </div>
            <div className="flex flex-col">
              <span className="font-serif text-xl tracking-[0.2em] font-bold text-[#141413] uppercase leading-none">
                FITLY
              </span>
              <span className="text-[9px] tracking-[0.25em] text-[#888279] uppercase font-sans font-medium mt-1">
                Universal Fit
              </span>
            </div>
          </Link>

          {/* Desktop Navigation */}
          <nav className="hidden md:flex items-center gap-8" aria-label="Main Navigation">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  className={cn(
                    "text-sm font-medium transition-colors hover:text-[#141413] relative py-1",
                    isActive
                      ? "text-[#141413] font-semibold"
                      : "text-[#66615A]"
                  )}
                >
                  {link.name}
                  {isActive && (
                    <span className="absolute bottom-0 left-0 right-0 h-0.5 bg-[#141413] rounded-full" />
                  )}
                </Link>
              );
            })}
          </nav>

          {/* Desktop Actions */}
          <div className="hidden md:flex items-center gap-3">
            <Link
              href="/login"
              className="text-sm font-medium text-[#66615A] hover:text-[#141413] px-3 py-2 transition-colors"
            >
              Sign In
            </Link>
            <Button href="/signup" size="sm" variant="primary">
              <span>Get Started</span>
              <ArrowUpRight className="w-3.5 h-3.5" />
            </Button>
          </div>

          {/* Mobile Menu Trigger */}
          <div className="flex md:hidden items-center gap-2">
            <Button
              href="/signup"
              size="sm"
              variant="primary"
              className="text-xs px-3 py-1.5"
            >
              Get Started
            </Button>
            <button
              type="button"
              onClick={() => setOpenOnPathname(mobileMenuOpen ? null : pathname)}
              className="min-w-[44px] min-h-[44px] flex items-center justify-center text-[#48443F] hover:text-[#141413] hover:bg-[#F0ECE4] rounded-md transition-colors focus:outline-none"
              aria-expanded={mobileMenuOpen}
              aria-label="Toggle navigation menu"
            >
              {mobileMenuOpen ? (
                <X className="w-6 h-6" />
              ) : (
                <Menu className="w-6 h-6" />
              )}
            </button>
          </div>
        </div>
      </div>

      {/* Mobile Menu Drawer */}
      {mobileMenuOpen && (
        <div className="md:hidden fixed inset-x-0 top-20 bottom-0 z-50 bg-[#FAF8F5] border-t border-[#E8E3D9] px-4 pt-4 pb-8 space-y-4 overflow-y-auto">
          <nav className="flex flex-col space-y-1" aria-label="Mobile Navigation">
            {NAV_LINKS.map((link) => {
              const isActive = pathname === link.href;
              return (
                <Link
                  key={link.href}
                  href={link.href}
                  onClick={closeMobileMenu}
                  className={cn(
                    "min-h-[44px] flex items-center px-3.5 py-2.5 rounded-md text-base font-medium transition-colors",
                    isActive
                      ? "bg-[#EFECE5] text-[#141413] font-semibold"
                      : "text-[#66615A] hover:bg-[#F3EFE9] hover:text-[#141413]"
                  )}
                >
                  {link.name}
                </Link>
              );
            })}
          </nav>
          <div className="pt-4 border-t border-[#E8E3D9] flex flex-col gap-3">
            <Link
              href="/login"
              onClick={closeMobileMenu}
              className="w-full min-h-[44px] flex items-center justify-center text-sm font-medium text-[#48443F] hover:text-[#141413] bg-[#F5F2EB] rounded-md border border-[#E3DDCF]"
            >
              Sign In
            </Link>
            <Button href="/signup" variant="primary" className="w-full py-3" onClick={closeMobileMenu}>
              Create My Fit Profile
            </Button>
          </div>
        </div>
      )}
    </header>
  );
}
