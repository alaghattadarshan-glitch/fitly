import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { CameraScanner } from "@/components/scanner/CameraScanner";
import { MeasurementKey } from "@/types";

export const metadata: Metadata = {
  title: "AI Body Scanner — FITLY",
  description:
    "AI-assisted camera scanning to detect anatomical body landmarks and estimate clothing fit dimensions.",
};

export default async function BodyScannerPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let existingHeight: number | null = null;
  let existingMeasurements: Partial<Record<MeasurementKey, number | null>> | null = null;

  if (isConfigured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect("/login?redirect_to=/dashboard/body-profile/scanner");
    }

    const { data: dbMeasurements } = await supabase
      .from("body_measurements")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (dbMeasurements) {
      existingHeight = dbMeasurements.height_cm;
      existingMeasurements = {
        height_cm: dbMeasurements.height_cm,
        chest_cm: dbMeasurements.chest_cm,
        waist_cm: dbMeasurements.waist_cm,
        hips_cm: dbMeasurements.hips_cm,
        shoulder_width_cm: dbMeasurements.shoulder_width_cm,
        neck_cm: dbMeasurements.neck_cm,
        upper_arm_cm: dbMeasurements.upper_arm_cm,
        sleeve_length_cm: dbMeasurements.sleeve_length_cm,
        inseam_cm: dbMeasurements.inseam_cm,
        thigh_cm: dbMeasurements.thigh_cm,
        outseam_cm: dbMeasurements.outseam_cm,
        weight_kg: dbMeasurements.weight_kg,
      };
    }
  } else {
    // Demonstration fallback
    existingHeight = 182;
    existingMeasurements = {
      height_cm: 182,
      shoulder_width_cm: 46,
      chest_cm: 101,
      waist_cm: 83,
      hips_cm: 98,
      sleeve_length_cm: 86,
      inseam_cm: 81,
    };
  }

  return (
    <CameraScanner
      existingHeightCm={existingHeight}
      existingMeasurements={existingMeasurements}
      isDemo={!isConfigured}
    />
  );
}
