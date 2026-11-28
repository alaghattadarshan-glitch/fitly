import React from "react";
import Link from "next/link";
import { createClient } from "@/lib/supabase/server";
import { Badge } from "@/components/ui/Badge";
import {
  Ruler,
  Sparkles,
  ShoppingBag,
  Heart,
  Clock,
  Layers,
  CheckCircle2,
} from "lucide-react";
import { POPULAR_BRANDS } from "@/lib/constants";
import { Database } from "@/lib/supabase/types";
import { UnifiedFitlyHub } from "@/components/UnifiedFitlyHub";

export default async function DashboardPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let profile = {
    full_name: "Alex",
    gender_preference: "menswear",
    country: "United States",
    measurement_unit: "cm",
    shopping_preferences: ["menswear"],
    fit_preferences: ["tailored", "regular"],
    onboarding_completed: true,
  };

  let bodyMeasurements: Partial<Database["public"]["Tables"]["body_measurements"]["Row"]> | null = null;
  let measurementsCount = 0;
  let lastMeasuredText: string | null = null;

  if (isConfigured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      const { data: dbProfile } = await supabase
        .from("profiles")
        .select("*")
        .eq("id", user.id)
        .single();

      if (dbProfile) {
        profile = {
          full_name: dbProfile.full_name || "Shopper",
          gender_preference: dbProfile.gender_preference || "unisex",
          country: dbProfile.country || "United States",
          measurement_unit: dbProfile.measurement_unit || "cm",
          shopping_preferences: dbProfile.shopping_preferences || ["menswear"],
          fit_preferences: dbProfile.fit_preferences || ["regular"],
          onboarding_completed: dbProfile.onboarding_completed,
        };
      }

      const { data: dbMeasurements } = await supabase
        .from("body_measurements")
        .select("*")
        .eq("user_id", user.id)
        .maybeSingle();

      if (dbMeasurements) {
        bodyMeasurements = dbMeasurements;
        if (dbMeasurements.updated_at) {
          lastMeasuredText = new Date(dbMeasurements.updated_at).toLocaleDateString("en-US", {
            month: "short",
            day: "numeric",
            year: "numeric",
          });
        }
      }
    }
  } else {
    // Demonstration data for architectural inspection
    bodyMeasurements = {
      height_cm: 182,
      chest_cm: 101,
      waist_cm: 83,
      hips_cm: 98,
      shoulder_width_cm: 46,
      neck_cm: 40,
      upper_arm_cm: 34,
      sleeve_length_cm: 86,
      inseam_cm: 81,
      thigh_cm: 58,
      outseam_cm: 104,
      weight_kg: 78,
      measurement_unit: "cm",
      updated_at: "2026-11-01T12:00:00.000Z",
    };
    lastMeasuredText = "Calibrated (Demo)";
  }

  // Count recorded measurements
  if (bodyMeasurements) {
    const keysToCheck: (keyof Database["public"]["Tables"]["body_measurements"]["Row"])[] = [
      "height_cm", "chest_cm", "waist_cm", "hips_cm", "shoulder_width_cm",
      "neck_cm", "upper_arm_cm", "sleeve_length_cm", "inseam_cm", "thigh_cm", "outseam_cm", "weight_kg"
    ];
    measurementsCount = keysToCheck.filter((k) => bodyMeasurements?.[k] !== null && bodyMeasurements?.[k] !== undefined).length;
  }

  const isCoreCalibrated = Boolean(
    bodyMeasurements?.height_cm &&
    bodyMeasurements?.chest_cm &&
    bodyMeasurements?.waist_cm &&
    bodyMeasurements?.hips_cm &&
    bodyMeasurements?.shoulder_width_cm
  );

  const completionPercentage = bodyMeasurements
    ? Math.min(100, Math.round(((isCoreCalibrated ? 70 : 0) + (measurementsCount / 12) * 30)))
    : 40;

  const firstName = profile.full_name.split(" ")[0];

  return (
    <div className="space-y-10">
      {/* 1. Header Welcome & Completion Bar */}
      <div className="bg-white p-6 sm:p-8 rounded-2xl border border-[#E8E3D9] shadow-xs flex flex-col md:flex-row md:items-center justify-between gap-6">
        <div className="space-y-2">
          <div className="flex items-center gap-2">
            <Badge variant="gold" size="sm">
              Universal Silhouette Profile
            </Badge>
            <span className="text-xs text-[#78716C]">
              ID: FIT-{(profile.full_name || "USER").slice(0, 3).toUpperCase()}-2026
            </span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-serif font-bold text-[#141413]">
            Welcome back, {firstName}.
          </h1>
          <p className="text-xs sm:text-sm text-[#66615A] max-w-xl leading-relaxed">
            Your universal fit profile is active. Ready to match sizing across Zara, H&M, Nike, and global retailers.
          </p>
        </div>

        {/* Profile Completion Indicator */}
        <div className="bg-[#FAF8F5] p-4 rounded-xl border border-[#E8E3D9] flex items-center gap-4 shrink-0">
          <div className="relative w-12 h-12 flex items-center justify-center">
            {/* SVG circular progress */}
            <svg className="w-12 h-12 -rotate-90" viewBox="0 0 36 36">
              <path
                className="text-[#E8E3D9]"
                strokeWidth="3.5"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
              <path
                className="text-[#141413]"
                strokeDasharray={`${completionPercentage}, 100`}
                strokeWidth="3.5"
                strokeLinecap="round"
                stroke="currentColor"
                fill="none"
                d="M18 2.0845 a 15.9155 15.9155 0 0 1 0 31.831 a 15.9155 15.9155 0 0 1 0 -31.831"
              />
            </svg>
            <span className="absolute text-xs font-serif font-bold text-[#141413]">
              {completionPercentage}%
            </span>
          </div>
          <div>
            <span className="text-xs font-bold text-[#141413] block">
              Profile Status
            </span>
            <span className={`text-[11px] font-medium flex items-center gap-1 ${isCoreCalibrated ? "text-[#2E7D32]" : "text-[#967046]"}`}>
              {isCoreCalibrated ? (
                <>
                  <CheckCircle2 className="w-3 h-3" /> Core Measurements Calibrated
                </>
              ) : (
                <>
                  <Clock className="w-3 h-3" /> Needs Core Measurements
                </>
              )}
            </span>
            <span className="text-[10px] text-[#888279] block mt-0.5">
              {measurementsCount} of 12 dimensions recorded
            </span>
          </div>
        </div>
      </div>

      {/* Unified Hub: Before You Buy + Find My Size + Admin Review */}
      <UnifiedFitlyHub />

      {/* Grid: 2. Body Profile & 3. Fit Recommendations */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left Col: Body Profile Parameters */}
        <div className="lg:col-span-5 bg-white p-6 sm:p-7 rounded-2xl border border-[#E8E3D9] shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E8E3D9]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                <Ruler className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg font-serif font-bold text-[#141413]">
                  Universal Body Profile
                </h2>
                <span className="text-[11px] text-[#78716C]">
                  {lastMeasuredText ? `Updated: ${lastMeasuredText}` : "Not yet recorded"}
                </span>
              </div>
            </div>
            <Link
              href="/dashboard/body-profile"
              className="text-xs font-semibold text-[#141413] underline hover:text-[#967046] flex items-center gap-1"
            >
              <span>View Full</span>
            </Link>
          </div>

          <div className="space-y-3.5 text-xs">
            <div className="flex justify-between items-center py-2 border-b border-[#F0ECE4]">
              <span className="text-[#66615A]">Region & Standard</span>
              <span className="font-semibold text-[#141413]">
                {profile.country} ({bodyMeasurements?.measurement_unit || profile.measurement_unit})
              </span>
            </div>

            <div className="flex justify-between items-center py-2 border-b border-[#F0ECE4]">
              <span className="text-[#66615A]">Recorded Dimensions</span>
              <span className="font-mono font-bold text-[#141413]">
                {measurementsCount} / 12 saved
              </span>
            </div>

            <div className="flex justify-between items-center py-2 border-b border-[#F0ECE4]">
              <span className="text-[#66615A]">Core Calibration</span>
              <span className={`font-semibold ${isCoreCalibrated ? "text-[#2E7D32]" : "text-[#967046]"}`}>
                {isCoreCalibrated ? "5/5 Core Complete" : "Incomplete"}
              </span>
            </div>

            {bodyMeasurements?.chest_cm && (
              <div className="flex justify-between items-center py-2 border-b border-[#F0ECE4]">
                <span className="text-[#66615A]">Chest / Bust</span>
                <span className="font-mono font-bold text-[#141413]">
                  {bodyMeasurements.chest_cm} cm
                </span>
              </div>
            )}

            {bodyMeasurements?.waist_cm && (
              <div className="flex justify-between items-center py-2 border-b border-[#F0ECE4]">
                <span className="text-[#66615A]">Natural Waist</span>
                <span className="font-mono font-bold text-[#141413]">
                  {bodyMeasurements.waist_cm} cm
                </span>
              </div>
            )}

            {bodyMeasurements?.hips_cm && (
              <div className="flex justify-between items-center py-2 border-b border-[#F0ECE4]">
                <span className="text-[#66615A]">Hips Circumference</span>
                <span className="font-mono font-bold text-[#141413]">
                  {bodyMeasurements.hips_cm} cm
                </span>
              </div>
            )}
          </div>

          {/* Quick Actions Links */}
          <div className="p-4 bg-[#FAF8F5] rounded-xl border border-[#E8E3D9] space-y-3">
            <div className="flex items-center justify-between text-xs">
              <span className="font-semibold text-[#141413]">Profile Actions</span>
              <Link
                href="/dashboard/body-profile/history"
                className="text-[11px] text-[#967046] hover:underline flex items-center gap-1 font-medium"
              >
                <Clock className="w-3 h-3" />
                <span>Version History</span>
              </Link>
            </div>
            <div className="grid grid-cols-2 gap-2 pt-1">
              <Link
                href="/dashboard/body-profile/edit"
                className="px-3 py-2 bg-[#141413] text-white rounded-lg text-xs font-semibold text-center hover:bg-[#2A2926] transition-colors"
              >
                Edit Values
              </Link>
              <Link
                href="/dashboard/body-profile"
                className="px-3 py-2 bg-white border border-[#DDD6C8] text-[#141413] rounded-lg text-xs font-semibold text-center hover:bg-[#F5F2EB] transition-colors"
              >
                Silhouette Map
              </Link>
            </div>
          </div>
        </div>

        {/* Right Col: My Fit Recommendations (Truthful Stage 3 Status) */}
        <div className="lg:col-span-7 bg-white p-6 sm:p-7 rounded-2xl border border-[#E8E3D9] shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E8E3D9]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                <Layers className="w-4 h-4" />
              </div>
              <div>
                <h2 className="text-lg font-serif font-bold text-[#141413]">
                  My Fit Recommendations
                </h2>
                <p className="text-[11px] text-[#78716C]">
                  Cross-brand sizing intelligence
                </p>
              </div>
            </div>
            <Badge variant="subtle" size="sm">
              {isCoreCalibrated ? "Calibrated" : "Calibration Required"}
            </Badge>
          </div>

          {/* Truthful Stage 3 State */}
          <div className="py-10 px-6 text-center space-y-4 bg-[#FAF8F5] rounded-xl border border-dashed border-[#D8D2C4]">
            <div className="w-12 h-12 rounded-full bg-white border border-[#E8E3D9] flex items-center justify-center mx-auto text-[#888279]">
              <Sparkles className="w-6 h-6 text-[#967046]" />
            </div>
            <div className="space-y-1.5 max-w-md mx-auto">
              {isCoreCalibrated ? (
                <>
                  <h3 className="text-base font-serif font-bold text-[#141413]">
                    Body Measurements Calibrated &amp; Ready
                  </h3>
                  <p className="text-xs text-[#66615A] leading-relaxed">
                    Your universal silhouette data is stored and validated. In Stage 4, FITLY&apos;s sizing engine will compare your exact dimensions against brand-specific grade rules and garment ease charts without fabricating synthetic predictions.
                  </p>
                </>
              ) : (
                <>
                  <h3 className="text-base font-serif font-bold text-[#141413]">
                    Record Measurements to Enable Matching
                  </h3>
                  <p className="text-xs text-[#66615A] leading-relaxed">
                    Please provide your 5 core measurements (Height, Chest, Waist, Hips, and Shoulders) to activate the universal brand size matching engine.
                  </p>
                </>
              )}
            </div>
            <div className="pt-2 flex flex-wrap justify-center gap-3">
              <Link
                href="/dashboard/body-profile/edit"
                className="inline-flex items-center px-4 py-2 bg-[#141413] text-white rounded-full text-xs font-semibold hover:bg-[#2A2926] transition-colors"
              >
                {isCoreCalibrated ? "Review Measurements" : "Calibrate Measurements Now"}
              </Link>
              <Link
                href="/#matrix"
                className="inline-flex items-center px-4 py-2 bg-white border border-[#DDD6C8] text-[#141413] rounded-full text-xs font-semibold hover:bg-[#F5F2EB] transition-colors"
              >
                Preview Benchmark Sizing Matrix &rarr;
              </Link>
            </div>
          </div>
        </div>
      </div>

      {/* Grid: 4. Saved Brands & 5. Shopping History */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Saved Brands */}
        <div className="lg:col-span-6 bg-white p-6 sm:p-7 rounded-2xl border border-[#E8E3D9] shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E8E3D9]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                <Heart className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-serif font-bold text-[#141413]">
                Saved Brands & Retailers
              </h2>
            </div>
            <span className="text-xs text-[#78716C]">
              {POPULAR_BRANDS.slice(0, 4).length} Benchmark Brands
            </span>
          </div>

          <div className="space-y-2.5">
            {POPULAR_BRANDS.slice(0, 4).map((brand) => (
              <div
                key={brand.id}
                className="p-3 bg-[#FAF8F5] rounded-xl border border-[#E8E3D9] flex items-center justify-between"
              >
                <div className="flex items-center gap-3">
                  <div className="w-8 h-8 rounded-lg bg-[#141413] text-white flex items-center justify-center font-serif text-sm font-bold">
                    {brand.name[0]}
                  </div>
                  <div>
                    <span className="text-xs font-semibold text-[#141413] block">
                      {brand.name}
                    </span>
                    <span className="text-[10px] text-[#78716C]">
                      {brand.country} &bull; {brand.category.replace("_", " ")}
                    </span>
                  </div>
                </div>

                <Badge variant="subtle" size="sm">
                  {brand.sizingTendency.replace("_", " ")}
                </Badge>
              </div>
            ))}
          </div>
        </div>

        {/* Shopping History (Empty State) */}
        <div className="lg:col-span-6 bg-white p-6 sm:p-7 rounded-2xl border border-[#E8E3D9] shadow-xs space-y-6">
          <div className="flex items-center justify-between pb-4 border-b border-[#E8E3D9]">
            <div className="flex items-center gap-2">
              <div className="w-8 h-8 rounded-lg bg-[#FAF8F5] border border-[#E8E3D9] flex items-center justify-center text-[#141413]">
                <ShoppingBag className="w-4 h-4" />
              </div>
              <h2 className="text-lg font-serif font-bold text-[#141413]">
                Shopping & Return History
              </h2>
            </div>
            <Badge variant="subtle" size="sm">
              Stage 2
            </Badge>
          </div>

          {/* Empty State */}
          <div className="py-10 px-4 text-center space-y-3 bg-[#FAF8F5] rounded-xl border border-dashed border-[#D8D2C4]">
            <div className="w-10 h-10 rounded-full bg-white border border-[#E8E3D9] flex items-center justify-center mx-auto text-[#888279]">
              <Clock className="w-5 h-5" />
            </div>
            <div className="space-y-1 max-w-sm mx-auto">
              <h3 className="text-sm font-semibold text-[#141413]">
                No Storefront Purchases Recorded
              </h3>
              <p className="text-xs text-[#78716C] leading-relaxed">
                Connect your preferred browser extension or partner merchant account in later stages to track sizing accuracy over time.
              </p>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
