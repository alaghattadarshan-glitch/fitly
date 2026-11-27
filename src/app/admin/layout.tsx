import React from "react";
import Link from "next/link";
import { redirect } from "next/navigation";
import { verifyAdminAccess } from "@/lib/sizing/adminAuth";
import {
  ShieldAlert,
  Layers,
  Tag,
  FolderTree,
  PlusCircle,
  Database,
  ArrowLeft,
  Sparkles,
  Network,
} from "lucide-react";

export default async function AdminLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  const auth = await verifyAdminAccess();

  if (!auth.isAdmin) {
    if (!auth.userId) {
      redirect("/login?redirect_to=/admin");
    }

    return (
      <main className="min-h-screen bg-[#FAF8F5] py-16 px-4 sm:px-6 lg:px-8">
        <div className="max-w-md mx-auto bg-white border border-[#E8E4DC] rounded-3xl p-8 text-center space-y-5 shadow-xs">
          <div className="w-12 h-12 rounded-full bg-[#FAF0EE] border border-[#F5D8D4] text-[#A04030] flex items-center justify-center mx-auto">
            <ShieldAlert className="w-6 h-6" />
          </div>
          <div className="space-y-2">
            <h1 className="text-xl font-serif font-bold text-[#141413]">
              Administrative Access Required
            </h1>
            <p className="text-xs text-[#78716C] leading-relaxed">
              This intelligence console requires an authorized administrator role verified in the database.
            </p>
          </div>
          <div className="pt-2">
            <Link
              href="/dashboard"
              className="px-6 py-2.5 rounded-full bg-[#141413] text-white text-xs font-semibold hover:bg-[#2A2926] transition-colors inline-block"
            >
              Return to Dashboard
            </Link>
          </div>
        </div>
      </main>
    );
  }

  return (
    <div className="min-h-screen bg-[#FAF8F5] flex flex-col">
      {/* Top Admin Header */}
      <header className="bg-white border-b border-[#E8E4DC] sticky top-0 z-40">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 h-16 flex items-center justify-between">
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="text-[#78716C] hover:text-[#141413] transition-colors p-1"
              title="Return to User Dashboard"
            >
              <ArrowLeft className="w-4 h-4" />
            </Link>
            <div className="h-5 w-[1px] bg-[#E8E4DC]" />
            <div className="flex items-center gap-2">
              <span className="w-2 h-2 rounded-full bg-[#2E7D32]" />
              <Link href="/admin" className="font-serif font-bold text-base text-[#141413]">
                FITLY Intelligence Admin
              </Link>
            </div>
            {auth.isDemo && (
              <span className="px-2.5 py-0.5 rounded-full bg-[#FFF8E1] border border-[#FFE082] text-[10px] font-mono font-bold text-[#B78103]">
                Admin Demo Mode
              </span>
            )}
          </div>

          <div className="flex items-center gap-2 text-xs">
            <Link
              href="/brands"
              className="px-3.5 py-1.5 rounded-full border border-[#DDD6C8] text-[#5C574F] hover:bg-[#FAF8F5] transition-colors font-medium flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5 text-[#967046]" />
              <span>Public Directory</span>
            </Link>
            <Link
              href="/admin/products/new"
              className="px-4 py-1.5 rounded-full bg-[#141413] text-white hover:bg-[#2A2926] transition-colors font-semibold flex items-center gap-1.5 shadow-xs"
            >
              <PlusCircle className="w-3.5 h-3.5" />
              <span>New Product</span>
            </Link>
          </div>
        </div>

        {/* Sub Navigation Bar */}
        <div className="border-t border-[#F0ECE1] bg-[#FAF8F5]/80 backdrop-blur-xs">
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 flex items-center gap-1 sm:gap-2 overflow-x-auto py-2 text-xs font-medium scrollbar-none">
            <Link
              href="/admin"
              className="px-3 py-1 rounded-lg text-[#5C574F] hover:text-[#141413] hover:bg-white transition-colors flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Overview</span>
            </Link>
            <Link
              href="/admin/brands"
              className="px-3 py-1 rounded-lg text-[#5C574F] hover:text-[#141413] hover:bg-white transition-colors flex items-center gap-1.5"
            >
              <Tag className="w-3.5 h-3.5" />
              <span>Brands</span>
            </Link>
            <Link
              href="/admin/categories"
              className="px-3 py-1 rounded-lg text-[#5C574F] hover:text-[#141413] hover:bg-white transition-colors flex items-center gap-1.5"
            >
              <FolderTree className="w-3.5 h-3.5" />
              <span>Categories</span>
            </Link>
            <Link
              href="/admin/products"
              className="px-3 py-1 rounded-lg text-[#5C574F] hover:text-[#141413] hover:bg-white transition-colors flex items-center gap-1.5"
            >
              <Layers className="w-3.5 h-3.5" />
              <span>Products &amp; Specs</span>
            </Link>
            <Link
              href="/admin/size-charts"
              className="px-3 py-1 rounded-lg text-[#5C574F] hover:text-[#141413] hover:bg-white transition-colors flex items-center gap-1.5"
            >
              <Sparkles className="w-3.5 h-3.5" />
              <span>AI Size Chart Queue</span>
            </Link>
            <Link
              href="/admin/authenticity"
              className="px-3 py-1 rounded-lg text-[#5C574F] hover:text-[#141413] hover:bg-white transition-colors flex items-center gap-1.5"
            >
              <ShieldAlert className="w-3.5 h-3.5" />
              <span>Authenticity Review</span>
            </Link>
            <Link
              href="/admin/data-sources"
              className="px-3 py-1 rounded-lg text-[#5C574F] hover:text-[#141413] hover:bg-white transition-colors flex items-center gap-1.5"
            >
              <Database className="w-3.5 h-3.5" />
              <span>Data Sources &amp; Audit</span>
            </Link>
            <Link
              href="/admin/integrations"
              className="px-3 py-1 rounded-lg text-[#5C574F] hover:text-[#141413] hover:bg-white transition-colors flex items-center gap-1.5"
            >
              <Network className="w-3.5 h-3.5" />
              <span>Retailer Integrations</span>
            </Link>
          </div>
        </div>
      </header>

      {/* Main Admin Page Content */}
      <main className="flex-1 max-w-7xl w-full mx-auto p-4 sm:p-6 lg:p-8">
        {children}
      </main>
    </div>
  );
}
