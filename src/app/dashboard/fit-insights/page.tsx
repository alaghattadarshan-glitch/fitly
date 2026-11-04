import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getFitInsightsAction } from "@/app/actions/fitFeedbackActions";
import { FitInsightsView } from "@/components/feedback/FitInsightsView";
import { Sliders } from "lucide-react";

export const metadata: Metadata = {
  title: "Fit Insights & Personalization — FITLY",
  description: "View your personalized fit insights, satisfaction statistics, and active calibrations.",
};

export default async function FitInsightsPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  if (!isConfigured) {
    return (
      <div className="space-y-8">
        <FitInsightsHeader />
        <FitInsightsView
          insights={{
            totalFeedbackCount: 0,
            confirmedPurchases: 0,
            returnedCount: 0,
            exchangedCount: 0,
            overallSatisfactionRate: 100,
            commonTightDimensions: [],
            commonLooseDimensions: [],
            activeAdjustments: [],
            recentFeedback: [],
          }}
        />
      </div>
    );
  }

  const supabase = await createClient();
  const { data: { user } } = await supabase.auth.getUser();
  if (!user) redirect("/login?redirect_to=/dashboard/fit-insights");

  const { success, insights, error } = await getFitInsightsAction();

  return (
    <div className="space-y-8">
      <FitInsightsHeader />

      {!success && error && (
        <div className="p-4 bg-rose-50 border border-rose-200 rounded-xl text-xs text-rose-700">
          {error}
        </div>
      )}

      {insights && <FitInsightsView insights={insights} />}
    </div>
  );
}

function FitInsightsHeader() {
  return (
    <div className="space-y-1">
      <div className="flex items-center gap-3">
        <div className="w-9 h-9 rounded-xl bg-[#141413] flex items-center justify-center">
          <Sliders className="w-5 h-5 text-white" />
        </div>
        <div>
          <h1 className="text-2xl font-bold font-serif text-[#141413]">Fit Insights & Personalization</h1>
          <p className="text-xs text-[#66615A]">
            Continuous sizing calibration powered by your verified wear feedback
          </p>
        </div>
      </div>
    </div>
  );
}
