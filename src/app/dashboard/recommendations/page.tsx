import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUserRecommendationHistory } from "@/app/actions/recommendations";
import { RecommendationHistoryView } from "@/components/recommendations/RecommendationHistoryView";
import { Ruler, ArrowRight, BookOpen } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "My Recommendations — FITLY",
  description: "Your personalised size recommendation history.",
};

export default async function RecommendationsPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  if (!isConfigured) {
    return (
      <div className="space-y-8">
        <RecommendationsHeader />
        <div className="bg-amber-50 border border-amber-200 rounded-xl px-5 py-4 text-xs text-amber-800">
          Supabase is not configured. Recommendation history requires a live database connection.
        </div>
      </div>
    );
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect_to=/dashboard/recommendations");

  const { success, items, error, currentBodyUpdatedAt } = await getUserRecommendationHistory();

  return (
    <div className="space-y-8">
      <RecommendationsHeader />

      {/* Quick action */}
      <div className="flex items-center justify-between bg-white border border-[#E8E3D9] rounded-xl px-5 py-4">
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-[#141413]">Get a New Recommendation</p>
          <p className="text-xs text-[#66615A]">Browse verified products and find your perfect size</p>
        </div>
        <Link
          href="/recommend"
          className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-colors"
        >
          <Ruler className="w-3.5 h-3.5" />
          Find My Size
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {/* History */}
      <div className="space-y-4">
        <div className="flex items-center gap-2">
          <BookOpen className="w-4 h-4 text-[#66615A]" />
          <h2 className="text-sm font-bold text-[#141413] uppercase tracking-wider">
            Recommendation History
          </h2>
        </div>

        {!success ? (
          <div className="bg-rose-50 border border-rose-200 rounded-xl px-5 py-4 text-xs text-rose-700">
            {error ?? "Failed to load recommendation history."}
          </div>
        ) : (
          <RecommendationHistoryView
            items={items ?? []}
            currentBodyUpdatedAt={currentBodyUpdatedAt ?? null}
          />
        )}
      </div>
    </div>
  );
}

function RecommendationsHeader() {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#141413] flex items-center justify-center">
          <Ruler className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold font-serif text-[#141413]">My Recommendations</h1>
          <p className="text-xs text-[#66615A]">Your personalised size recommendation history</p>
        </div>
      </div>
    </div>
  );
}

