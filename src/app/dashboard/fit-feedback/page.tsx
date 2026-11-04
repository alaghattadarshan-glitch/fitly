import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getUserFitFeedbackHistoryAction } from "@/app/actions/fitFeedbackActions";
import { FitFeedbackHistoryView } from "@/components/feedback/FitFeedbackHistoryView";
import { Sparkles, ArrowRight, MessageSquareQuote } from "lucide-react";
import Link from "next/link";

export const metadata: Metadata = {
  title: "Fit Feedback History — FITLY",
  description: "Track and manage your clothing fit reviews and post-purchase feedback.",
};

export default async function FitFeedbackPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  if (!isConfigured) {
    return (
      <div className="space-y-8">
        <FitFeedbackHeader />
        <FitFeedbackHistoryView initialFeedback={[]} />
      </div>
    );
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect_to=/dashboard/fit-feedback");

  const { success, feedback = [], error } = await getUserFitFeedbackHistoryAction();

  return (
    <div className="space-y-8">
      <FitFeedbackHeader />

      {/* Action banner */}
      <div className="flex items-center justify-between bg-white border border-[#E8E3D9] rounded-xl px-5 py-4">
        <div className="space-y-0.5">
          <p className="text-sm font-bold text-[#141413]">Have you received clothing recently?</p>
          <p className="text-xs text-[#66615A]">Review past recommendations and tell us how they fit in real life</p>
        </div>
        <Link
          href="/dashboard/recommendations"
          className="shrink-0 flex items-center gap-1.5 px-4 py-2 bg-[#141413] text-white text-xs font-semibold rounded-lg hover:bg-[#2C2B29] transition-colors"
        >
          <Sparkles className="w-3.5 h-3.5" />
          Recommendations
          <ArrowRight className="w-3.5 h-3.5" />
        </Link>
      </div>

      {!success && error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
          {error}
        </div>
      )}

      <FitFeedbackHistoryView initialFeedback={feedback} />
    </div>
  );
}

function FitFeedbackHeader() {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#141413] flex items-center justify-center">
          <MessageSquareQuote className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold font-serif text-[#141413]">Fit Feedback History</h1>
          <p className="text-xs text-[#66615A]">Real-world fit observations calibrating your sizing intelligence</p>
        </div>
      </div>
    </div>
  );
}

