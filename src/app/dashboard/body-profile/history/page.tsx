import React from "react";
import { Metadata } from "next";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { MeasurementHistoryView } from "@/components/profile/MeasurementHistoryView";
import {
  MeasurementKey,
  BodyMeasurementHistoryRecord,
  MeasurementSnapshot,
} from "@/types";

export const metadata: Metadata = {
  title: "Measurement Version History — FITLY",
  description:
    "Review historical snapshots and dimensional changes in your universal body profile.",
};

export default async function BodyProfileHistoryPage() {
  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const isConfigured = Boolean(
    supabaseUrl &&
    process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY &&
    !supabaseUrl.includes("placeholder")
  );

  let currentMeasurements: Partial<Record<MeasurementKey, number | null>> | null = null;
  let historyRecords: BodyMeasurementHistoryRecord[] = [];
  let preferredUnit: "cm" | "in" = "cm";

  if (isConfigured) {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (!user) {
      redirect("/login?redirect_to=/dashboard/body-profile/history");
    }

    // Fetch current active measurements
    const { data: dbMeasurements } = await supabase
      .from("body_measurements")
      .select("*")
      .eq("user_id", user.id)
      .maybeSingle();

    if (dbMeasurements) {
      preferredUnit = dbMeasurements.measurement_unit as "cm" | "in";
      currentMeasurements = {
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

    // Fetch history snapshots
    const { data: dbHistory } = await supabase
      .from("body_measurement_history")
      .select("*")
      .eq("user_id", user.id)
      .order("changed_at", { ascending: false });

    if (dbHistory && dbHistory.length > 0) {
      historyRecords = dbHistory.map((item) => ({
        id: item.id,
        userId: item.user_id,
        snapshot: item.snapshot as unknown as MeasurementSnapshot,
        changedAt: item.changed_at,
      }));
    }
  } else {
    // Demonstration history snapshot when Supabase is unconfigured
    currentMeasurements = {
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

    historyRecords = [
      {
        id: "hist-demo-01",
        userId: "demo-user",
        snapshot: {
          height_cm: 182,
          chest_cm: 99,
          waist_cm: 85,
          hips_cm: 97,
          shoulder_width_cm: 45,
          neck_cm: 40,
          upper_arm_cm: 33,
          sleeve_length_cm: 85,
          inseam_cm: 81,
          thigh_cm: 57,
          outseam_cm: 104,
          weight_kg: 80,
          measurement_unit: "cm",
          snapshot_at: "2026-10-02T10:30:00.000Z",
        },
        changedAt: "2026-10-02T10:30:00.000Z",
      },
    ];
  }

  return (
    <MeasurementHistoryView
      currentMeasurements={currentMeasurements}
      historyRecords={historyRecords}
      initialUnit={preferredUnit}
    />
  );
}
