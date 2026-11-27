"use client";

import React from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils";

const DASHBOARD_NAV_ITEMS = [
  { label: "Overview", href: "/dashboard", exact: true },
  { label: "Find My Size", href: "/find-my-size", exact: false },
  { label: "Authenticity Check", href: "/dashboard/authenticity", exact: false },
  { label: "My Body Profile", href: "/dashboard/body-profile", exact: false },
  { label: "My Fit Wardrobe", href: "/dashboard/my-fit-wardrobe", exact: false },
  { label: "Fit Insights", href: "/dashboard/fit-insights", exact: false },
  { label: "Fit Feedback", href: "/dashboard/fit-feedback", exact: false },
  { label: "Settings", href: "/dashboard/settings", exact: false },
];

export function DashboardSidebar() {
  const pathname = usePathname();

  const isActive = (href: string, exact: boolean) => {
    if (exact) return pathname === href;
    return pathname?.startsWith(href) ?? false;
  };

  return (
    <>
      {/* Desktop Left Sidebar */}
      <aside className="hidden lg:flex lg:w-60 lg:shrink-0 flex-col border-r border-[#E8E3D9] bg-[#FAF8F5] py-8 px-5">
        <div className="mb-6 px-3">
          <span className="text-[10px] font-mono uppercase tracking-[0.2em] text-[#888279]">
            Workspace
          </span>
        </div>
        <nav aria-label="Dashboard Navigation" className="space-y-1">
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "flex items-center justify-between px-3 py-2.5 rounded-md text-xs font-medium transition-colors",
                  active
                    ? "bg-[#141413] text-[#FAF8F5] font-semibold"
                    : "text-[#5C574F] hover:text-[#141413] hover:bg-[#EFECE5]"
                )}
              >
                <span>{item.label}</span>
                {active && <span className="w-1.5 h-1.5 rounded-full bg-[#967046]" />}
              </Link>
            );
          })}
        </nav>
      </aside>

      {/* Mobile / Tablet Compact Navigation Strip */}
      <div className="lg:hidden border-b border-[#E8E3D9] bg-white px-4 py-2 overflow-x-auto scrollbar-none">
        <nav aria-label="Dashboard Mobile Navigation" className="flex items-center gap-1.5 min-w-max">
          {DASHBOARD_NAV_ITEMS.map((item) => {
            const active = isActive(item.href, item.exact);
            return (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "min-h-[44px] flex items-center px-3.5 py-2 rounded-md text-xs font-medium whitespace-nowrap transition-colors",
                  active
                    ? "bg-[#141413] text-[#FAF8F5] font-semibold"
                    : "text-[#5C574F] hover:text-[#141413] hover:bg-[#FAF8F5]"
                )}
              >
                {item.label}
              </Link>
            );
          })}
        </nav>
      </div>
    </>
  );
}
