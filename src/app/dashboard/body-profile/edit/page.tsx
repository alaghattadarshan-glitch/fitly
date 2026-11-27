import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/clerk";
import { measurementRepository } from "@/lib/db/repositories/measurementRepository";
import { MeasurementWizard } from "@/components/profile/MeasurementWizard";
import { MeasurementKey } from "@/types";

export const metadata: Metadata = {
  title: "Edit Body Profile — FITLY",
  description:
    "Record and update your universal body measurements for personalized sizing across every brand.",
};

export default async function EditBodyProfilePage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  const authUser = await getCurrentUser();
  let initialValues: Partial<Record<MeasurementKey, number | null>> | null = null;
  let preferredUnit: "cm" | "in" = "cm";
  let isDemo = !isConfigured && !authUser;

  if (authUser) {
    const dbMeasurements = await measurementRepository.getMeasurementsByUserId(authUser.userId);
    isDemo = false;
    if (dbMeasurements) {
      preferredUnit = dbMeasurements.measurement_unit as "cm" | "in";
      initialValues = {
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
        torso_length_cm: dbMeasurements.torso_length_cm ?? null,
        weight_kg: dbMeasurements.weight_kg,
      };
    }
  } else if (isConfigured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect("/login?redirect_to=/dashboard/body-profile/edit");
    }

    const { data: dbMeasurements } = await supabase
      .from("body_measurements")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (dbMeasurements) {
      preferredUnit = dbMeasurements.measurement_unit as "cm" | "in";
      initialValues = {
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
    // Demonstration profile for architectural inspection when Supabase is unconfigured
    initialValues = {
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
    };
  }

  return (
    <MeasurementWizard
      initialMetricValues={initialValues}
      initialUnit={preferredUnit}
      isDemo={isDemo}
    />
  );
}
