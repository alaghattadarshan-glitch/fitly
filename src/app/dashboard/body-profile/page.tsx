import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/clerk";
import { measurementRepository } from "@/lib/db/repositories/measurementRepository";
import { BodyProfileView } from "@/components/profile/BodyProfileView";
import { MeasurementKey, BodyMeasurementsRecord } from "@/types";

export const metadata: Metadata = {
  title: "Universal Body Profile — FITLY",
  description:
    "Manage your universal body measurements. One verified profile for precise sizing across every fashion brand.",
};

export default async function BodyProfilePage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  const authUser = await getCurrentUser();
  let initialMeasurements: Partial<Record<MeasurementKey, number | null>> | null = null;
  let rawRecord: BodyMeasurementsRecord | null = null;
  let lastUpdatedText: string | null = null;
  let measurementUnit: "cm" | "in" = "cm";
  let isDemo = !isConfigured && !authUser;

  if (authUser) {
    isDemo = false;
    const dbMeasurements = await measurementRepository.getMeasurementsByUserId(authUser.userId);
    if (dbMeasurements) {
      measurementUnit = dbMeasurements.measurement_unit as "cm" | "in";
      initialMeasurements = {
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
      lastUpdatedText = new Date(dbMeasurements.updated_at).toLocaleDateString("en-US", {
        month: "short",
        day: "numeric",
        year: "numeric",
      });
    }
  } else if (isConfigured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect("/login?redirect_to=/dashboard/body-profile");
    }

    const { data: dbMeasurements } = await supabase
      .from("body_measurements")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (dbMeasurements) {
      measurementUnit = dbMeasurements.measurement_unit as "cm" | "in";
      initialMeasurements = {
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

      rawRecord = {
        id: dbMeasurements.id,
        userId: dbMeasurements.user_id,
        heightCm: dbMeasurements.height_cm,
        chestCm: dbMeasurements.chest_cm,
        waistCm: dbMeasurements.waist_cm,
        hipsCm: dbMeasurements.hips_cm,
        shoulderWidthCm: dbMeasurements.shoulder_width_cm,
        neckCm: dbMeasurements.neck_cm,
        upperArmCm: dbMeasurements.upper_arm_cm,
        sleeveLengthCm: dbMeasurements.sleeve_length_cm,
        inseamCm: dbMeasurements.inseam_cm,
        thighCm: dbMeasurements.thigh_cm,
        outseamCm: dbMeasurements.outseam_cm,
        weightKg: dbMeasurements.weight_kg,
        measurementUnit: dbMeasurements.measurement_unit as "cm" | "in",
        measurementMethod: dbMeasurements.measurement_method as "manual" | "garment_ref" | "assisted",
        measurementConfidence: dbMeasurements.measurement_confidence as "unrated" | "verified" | "provisional",
        measuredAt: dbMeasurements.measured_at,
        createdAt: dbMeasurements.created_at,
        updatedAt: dbMeasurements.updated_at,
      };

      if (dbMeasurements.updated_at) {
        lastUpdatedText = new Date(dbMeasurements.updated_at).toLocaleDateString(
          "en-US",
          {
            year: "numeric",
            month: "short",
            day: "numeric",
          }
        );
      }
    }
  } else {
    // Demonstration profile for architectural inspection when Supabase is unconfigured
    initialMeasurements = {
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
    lastUpdatedText = "Demo Preview Active";
  }

  return (
    <BodyProfileView
      initialMeasurements={initialMeasurements}
      rawRecord={rawRecord}
      lastUpdatedText={lastUpdatedText}
      initialUnit={measurementUnit}
      isDemo={isDemo}
    />
  );
}
