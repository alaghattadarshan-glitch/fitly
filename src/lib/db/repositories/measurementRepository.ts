/**
 * FITLY Measurement Repository
 *
 * Handles customer body measurements, revisions, and scanner metadata.
 */

import { query, isNeonConfigured } from "../client";
import { BodyMeasurementRow } from "../schema";
import { logger } from "@/lib/observability/logger";

const inMemoryMeasurements = new Map<string, BodyMeasurementRow>();

export const measurementRepository = {
  async getMeasurementsByUserId(userId: string): Promise<BodyMeasurementRow | null> {
    if (isNeonConfigured()) {
      const rows = await query<BodyMeasurementRow>(
        `SELECT * FROM public.body_measurements WHERE user_id = $1 LIMIT 1`,
        [userId]
      );
      return rows[0] || null;
    }
    return inMemoryMeasurements.get(userId) || null;
  },

  async upsertMeasurements(
    userId: string,
    data: Partial<BodyMeasurementRow>
  ): Promise<BodyMeasurementRow> {
    if (isNeonConfigured()) {
      const existing = await this.getMeasurementsByUserId(userId);

      if (existing) {
        const fields: string[] = [];
        const values: unknown[] = [];
        let index = 1;

        for (const [key, val] of Object.entries(data)) {
          if (key !== "id" && key !== "user_id" && key !== "created_at") {
            fields.push(`${key} = $${index}`);
            values.push(val);
            index++;
          }
        }

        values.push(userId);
        const rows = await query<BodyMeasurementRow>(
          `UPDATE public.body_measurements 
           SET ${fields.join(", ")}, updated_at = now() 
           WHERE user_id = $${index} 
           RETURNING *`,
          values
        );
        return rows[0];
      } else {
        const keys = Object.keys(data).filter((k) => k !== "id");
        keys.push("user_id");
        const values = keys.map((k) => (k === "user_id" ? userId : (data as Record<string, unknown>)[k]));
        const placeholders = keys.map((_, i) => `$${i + 1}`);

        const rows = await query<BodyMeasurementRow>(
          `INSERT INTO public.body_measurements (${keys.join(", ")}) 
           VALUES (${placeholders.join(", ")}) 
           RETURNING *`,
          values
        );
        return rows[0];
      }
    }

    // In-memory fallback
    let current = inMemoryMeasurements.get(userId);
    if (current) {
      Object.assign(current, data, { updated_at: new Date().toISOString() });
    } else {
      current = {
        id: `msr_${Math.random().toString(36).substring(2, 10)}`,
        user_id: userId,
        height_cm: data.height_cm ?? null,
        chest_cm: data.chest_cm ?? null,
        waist_cm: data.waist_cm ?? null,
        hips_cm: data.hips_cm ?? null,
        shoulder_width_cm: data.shoulder_width_cm ?? null,
        neck_cm: data.neck_cm ?? null,
        upper_arm_cm: data.upper_arm_cm ?? null,
        sleeve_length_cm: data.sleeve_length_cm ?? null,
        inseam_cm: data.inseam_cm ?? null,
        thigh_cm: data.thigh_cm ?? null,
        outseam_cm: data.outseam_cm ?? null,
        torso_length_cm: data.torso_length_cm ?? null,
        weight_kg: data.weight_kg ?? null,
        notes: data.notes ?? null,
        measurement_unit: data.measurement_unit ?? "cm",
        measurement_method: data.measurement_method ?? "manual",
        measurement_confidence: data.measurement_confidence ?? "unrated",
        measurement_metadata: data.measurement_metadata ?? {},
        scanner_version: data.scanner_version ?? null,
        last_scan_at: data.last_scan_at ?? null,
        measured_at: data.measured_at ?? new Date().toISOString(),
        created_at: new Date().toISOString(),
        updated_at: new Date().toISOString(),
      };
      inMemoryMeasurements.set(userId, current);
    }
    return current;
  },

  async deleteMeasurementsByUserId(userId: string): Promise<boolean> {
    if (isNeonConfigured()) {
      try {
        await query(`DELETE FROM public.body_measurements WHERE user_id = $1`, [userId]);
        await query(`DELETE FROM public.body_measurement_history WHERE user_id = $1`, [userId]);
        return true;
      } catch (err) {
        logger.error("Failed to delete user measurements from Neon", { userId, error: String(err) });
        return false;
      }
    }

    inMemoryMeasurements.delete(userId);
    return true;
  },

  clearMemory() {
    inMemoryMeasurements.clear();
  },
};

