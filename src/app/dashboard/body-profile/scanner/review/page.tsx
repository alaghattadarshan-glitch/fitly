import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MeasurementReviewView } from "@/components/scanner/MeasurementReviewView";
import { BodyMeasurementsRecord } from "@/types";

export const metadata: Metadata = {
  title: "Review Body Scan Measurements — FITLY",
  description:
    "Review and confirm computer vision estimated dimensions before updating your universal body profile.",
};

export default async function ScannerReviewPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let existingRecord: BodyMeasurementsRecord | null = null;
  let preferredUnit: "cm" | "in" = "cm";

  if (isConfigured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect("/login?redirect_to=/dashboard/body-profile/scanner/review");
    }

    const { data: dbMeasurements } = await supabase
      .from("body_measurements")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (dbMeasurements) {
      preferredUnit = dbMeasurements.measurement_unit as "cm" | "in";
      existingRecord = {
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
        measurementMetadata: (dbMeasurements.measurement_metadata as Record<string, unknown> | null) ?? null,
        scannerVersion: dbMeasurements.scanner_version,
        lastScanAt: dbMeasurements.last_scan_at,
        measuredAt: dbMeasurements.measured_at,
        createdAt: dbMeasurements.created_at,
        updatedAt: dbMeasurements.updated_at,
      };
    }
  } else {
    // Demonstration fallback
    existingRecord = {
      id: "demo-id",
      userId: "demo-user",
      heightCm: 182,
      chestCm: 101,
      waistCm: 83,
      hipsCm: 98,
      shoulderWidthCm: 46,
      neckCm: 40,
      upperArmCm: 34,
      sleeveLengthCm: 86,
      inseamCm: 81,
      thighCm: 58,
      outseamCm: 104,
      weightKg: 78,
      measurementUnit: "cm",
      measurementMethod: "assisted",
      measurementConfidence: "verified",
      measuredAt: "2026-11-01T12:00:00.000Z",
      createdAt: "2026-11-01T12:00:00.000Z",
      updatedAt: "2026-11-01T12:00:00.000Z",
    };
  }

  return (
    <MeasurementReviewView
      existingRecord={existingRecord}
      initialUnit={preferredUnit}
      isDemo={!isConfigured}
    />
  );
}
