import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getProductSearchHistoryAction } from "@/app/actions/productLinkActions";
import { ProductSearchHistoryView } from "@/components/dashboard/ProductSearchHistoryView";
import { Link2, Sparkles, ArrowRight } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Product Link History — FITLY",
  description: "History of previously analyzed retailer product links and fit recommendations.",
};

export default async function ProductSearchHistoryPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  if (!isConfigured) {
    return (
      <div className="space-y-6">
        <HistoryHeader />
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 text-xs text-amber-800">
          Supabase is not configured. Link analysis history requires a live database connection.
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) {
    redirect("/login?redirect_to=/dashboard/product-search-history");
  }

  const { history = [] } = await getProductSearchHistoryAction();

  return (
    <div className="space-y-8">
      <HistoryHeader />

      {/* Quick Action Banner */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white border border-[#E8E3D9] rounded-2xl p-5 shadow-xs">
        <div className="space-y-1">
          <p className="text-sm font-bold text-[#141413]">Have another clothing link to check?</p>
          <p className="text-xs text-[#66615A]">
            Paste any product link from Zara, H&M, Nike, Adidas, Uniqlo, or Levi&apos;s
          </p>
        </div>
        <Link
          href="/find-my-size"
          className="inline-flex items-center gap-1.5 px-4 py-2.5 bg-[#141413] text-white text-xs font-semibold rounded-xl hover:bg-[#2C2B29] transition-colors self-start sm:self-auto shrink-0"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Analyze New Link
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      <ProductSearchHistoryView history={history} />
    </div>
  );
}

function HistoryHeader() {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-[#967046]">
        <Link2 className="w-3.5 h-3.5" />
        Product Link Intelligence
      </div>
      <h1 className="text-2xl font-bold font-serif text-[#141413]">Product Search History</h1>
      <p className="text-xs text-[#66615A]">
        Review previously submitted retailer product links and their verified size recommendations.
      </p>
    </div>
  );
}

