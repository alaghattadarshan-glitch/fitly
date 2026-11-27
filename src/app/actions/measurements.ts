"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { getCurrentUser } from "@/lib/auth/clerk";
import { measurementRepository } from "@/lib/db/repositories/measurementRepository";
import { isNeonConfigured } from "@/lib/db/client";
import {
  ALL_MEASUREMENT_KEYS,
  validateMeasurementField,
  displayToCanonical,
} from "@/lib/measurements";
import { MeasurementKey, MeasurementUnit } from "@/types";

import { Database, Json } from "@/lib/supabase/types";

type BodyMeasurementsInsert = Database["public"]["Tables"]["body_measurements"]["Insert"];
type BodyMeasurementsUpdate = Database["public"]["Tables"]["body_measurements"]["Update"];

export interface SaveMeasurementsResult {
  success: boolean;
  error?: string;
  fieldErrors?: Partial<Record<MeasurementKey, string>>;
}

export async function saveBodyMeasurementsAction(
  payload: {
    unit: MeasurementUnit;
    values: Partial<Record<MeasurementKey, number | string | null>>;
    method?: "manual" | "garment_ref" | "assisted";
    confidence?: "unrated" | "verified" | "provisional";
    metadata?: Record<string, unknown>;
    scannerVersion?: string;
    notes?: string;
    categoryFitPreferences?: Record<string, string>;
  }
): Promise<SaveMeasurementsResult> {
  let userId: string | null = null;
  const clerkUser = await getCurrentUser();
  if (clerkUser) {
    userId = clerkUser.userId;
  } else {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        userId = user.id;
      }
    } catch {
      // Offline fallback
    }
  }

  if (!userId) {
    return {
      success: false,
      error: "You must be logged in to save your body profile.",
    };
  }

  const { unit, values, method = "manual", confidence = "unrated", metadata = {}, scannerVersion, notes, categoryFitPreferences } = payload;
  const fieldErrors: Partial<Record<MeasurementKey, string>> = {};

  // Server-side validation for all submitted fields
  for (const key of ALL_MEASUREMENT_KEYS) {
    const rawVal = values[key];
    const validation = validateMeasurementField(key, rawVal, unit);
    if (!validation.isValid && validation.error) {
      fieldErrors[key] = validation.error;
    }
  }

  if (Object.keys(fieldErrors).length > 0) {
    return {
      success: false,
      error: "Please correct the highlighted measurement values before saving.",
      fieldErrors,
    };
  }

  // Convert all submitted values to canonical metric storage (cm / kg)
  const canonicalRow: BodyMeasurementsInsert = {
    user_id: userId,
    measurement_unit: unit,
    measurement_method: method,
    measurement_confidence: confidence,
    measurement_metadata: ({
      ...metadata,
      ...(notes ? { notes } : {}),
      ...(categoryFitPreferences ? { categoryFitPreferences } : {}),
    } as unknown) as Json,
    scanner_version: scannerVersion || (method === "assisted" ? "fitly-cv-1.0" : null),
    last_scan_at: method === "assisted" ? new Date().toISOString() : null,
    measured_at: new Date().toISOString(),
    updated_at: new Date().toISOString(),
    height_cm: null,
    chest_cm: null,
    waist_cm: null,
    hips_cm: null,
    shoulder_width_cm: null,
    neck_cm: null,
    upper_arm_cm: null,
    sleeve_length_cm: null,
    inseam_cm: null,
    thigh_cm: null,
    outseam_cm: null,
    weight_kg: null,
  };

  const existingRecord = await measurementRepository.getMeasurementsByUserId(userId);
  const rowRecord = canonicalRow as Record<string, unknown>;
  for (const key of ALL_MEASUREMENT_KEYS) {
    const rawVal = values[key];
    if (rawVal === undefined) {
      // Preserve existing measurement if not included in partial update
      rowRecord[key] = existingRecord ? (existingRecord as unknown as Record<string, unknown>)[key] ?? null : null;
      continue;
    }
    const num =
      rawVal !== null && rawVal !== ""
        ? typeof rawVal === "string"
          ? parseFloat(rawVal)
          : rawVal
        : null;

    if (num !== null && !isNaN(num)) {
      rowRecord[key] = displayToCanonical(num, key, unit);
    }
  }
  if (notes !== undefined) {
    rowRecord.notes = notes;
  }

  // Persist via Neon / local repository when Supabase is not active
  if (!process.env.NEXT_PUBLIC_SUPABASE_URL || process.env.NEXT_PUBLIC_SUPABASE_URL.includes("placeholder") || (isNeonConfigured() && process.env.USE_SUPABASE_BACKEND !== "true")) {
    try {
      await measurementRepository.upsertMeasurements(userId, canonicalRow as unknown as Record<string, unknown>);
      revalidatePath("/dashboard");
      revalidatePath("/dashboard/body-profile");
      revalidatePath("/dashboard/body-profile/history");
      revalidatePath("/dashboard/body-profile/edit");
      revalidatePath("/find-my-size");
      revalidatePath("/dashboard/fit-insights");
      return { success: true };
    } catch (neonErr) {
      console.error("Measurement write error:", neonErr);
      return {
        success: false,
        error: "Failed to persist measurements to the database.",
      };
    }
  }

  const supabase = await createClient();
  // Check if existing record exists to handle upsert
  const { data: existing, error: fetchErr } = await supabase
    .from("body_measurements")
    .select("id")
    .eq("user_id", userId)
    .maybeSingle();

  if (fetchErr) {
    console.error("Error checking existing measurements:", fetchErr);
  }

  let dbError = null;

  if (existing?.id) {
    const updateData: BodyMeasurementsUpdate = { ...canonicalRow };
    const { error: updateErr } = await supabase
      .from("body_measurements")
      .update(updateData)
      .eq("user_id", userId);
    dbError = updateErr;
  } else {
    const insertData: BodyMeasurementsInsert = {
      ...canonicalRow,
      created_at: new Date().toISOString(),
    };
    const { error: insertErr } = await supabase
      .from("body_measurements")
      .insert(insertData);
    dbError = insertErr;
  }

  if (dbError) {
    console.error("Supabase measurement write error:", dbError);
    return {
      success: false,
      error: dbError.message || "Failed to persist measurements to the database.",
    };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/body-profile");
  revalidatePath("/dashboard/body-profile/history");
  revalidatePath("/dashboard/body-profile/edit");

  return { success: true };
}

export async function deleteBodyMeasurementsAction(): Promise<{
  success: boolean;
  error?: string;
}> {
  let userId: string | null = null;
  const clerkUser = await getCurrentUser();
  if (clerkUser) {
    userId = clerkUser.userId;
  } else {
    try {
      const supabase = await createClient();
      const {
        data: { user },
      } = await supabase.auth.getUser();
      if (user) {
        userId = user.id;
      }
    } catch {
      // Offline fallback
    }
  }

  if (!userId) {
    return { success: false, error: "Authentication required." };
  }

  if (isNeonConfigured() && process.env.USE_SUPABASE_BACKEND !== "true") {
    await measurementRepository.deleteMeasurementsByUserId(userId);
    revalidatePath("/dashboard");
    revalidatePath("/dashboard/body-profile");
    revalidatePath("/dashboard/body-profile/history");
    return { success: true };
  }

  const supabase = await createClient();
  const { error: deleteErr } = await supabase
    .from("body_measurements")
    .delete()
    .eq("user_id", userId);

  if (deleteErr) {
    console.error("Supabase measurement delete error:", deleteErr);
    return { success: false, error: deleteErr.message };
  }

  revalidatePath("/dashboard");
  revalidatePath("/dashboard/body-profile");
  revalidatePath("/dashboard/body-profile/history");

  return { success: true };
}
