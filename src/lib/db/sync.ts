/**
 * FITLY Backend Synchronization & Rollback Reconciliation Engine
 *
 * Provides bidirectional delta synchronization between Neon PostgreSQL and Supabase
 * to prevent customer data loss during dual-backend transitions and emergency rollbacks.
 */

import { query, isNeonConfigured } from "./client";
import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/observability/logger";
import { BodyMeasurementRow, FitRecommendationRow, FitFeedbackRow, ProfileRow } from "./schema";
import { Database } from "@/lib/supabase/types";

export interface SyncResult {
  success: boolean;
  syncedProfiles: number;
  syncedMeasurements: number;
  syncedRecommendations: number;
  syncedFeedback: number;
  conflictsDetected: number;
  retriesAttempted: number;
  errors: string[];
}

export interface DeltaPayload {
  profiles: ProfileRow[];
  measurements: BodyMeasurementRow[];
  recommendations: FitRecommendationRow[];
  feedback: FitFeedbackRow[];
  deletedUserIds?: string[];
}

export const backendSync = {
  /**
   * Extracts delta records from Neon PostgreSQL modified after a specified timestamp.
   */
  async extractNeonDelta(sinceTimestamp: string): Promise<DeltaPayload> {
    if (!isNeonConfigured()) {
      return {
        profiles: [],
        measurements: [],
        recommendations: [],
        feedback: [],
      };
    }

    try {
      const [profiles, measurements, recommendations, feedback] = await Promise.all([
        query<ProfileRow>(
          `SELECT * FROM public.profiles WHERE updated_at >= $1`,
          [sinceTimestamp]
        ),
        query<BodyMeasurementRow>(
          `SELECT * FROM public.body_measurements WHERE updated_at >= $1`,
          [sinceTimestamp]
        ),
        query<FitRecommendationRow>(
          `SELECT * FROM public.fit_recommendations WHERE created_at >= $1`,
          [sinceTimestamp]
        ),
        query<FitFeedbackRow>(
          `SELECT * FROM public.fit_feedback WHERE created_at >= $1`,
          [sinceTimestamp]
        ),
      ]);

      return { profiles, measurements, recommendations, feedback };
    } catch (err) {
      logger.error("Failed to extract Neon delta records", { sinceTimestamp, error: String(err) });
      throw err;
    }
  },

  /**
   * Applies delta records into Supabase to guarantee zero customer data loss upon rollback.
   * Enforces foreign-key dependency ordering:
   * 1. Profiles -> 2. Body Measurements -> 3. Fit Recommendations -> 4. Fit Feedback -> 5. Deletions
   */
  async applyDeltaToSupabase(delta: DeltaPayload, options?: { maxRetries?: number }): Promise<SyncResult> {
    const maxRetries = options?.maxRetries ?? 3;
    const result: SyncResult = {
      success: true,
      syncedProfiles: 0,
      syncedMeasurements: 0,
      syncedRecommendations: 0,
      syncedFeedback: 0,
      conflictsDetected: 0,
      retriesAttempted: 0,
      errors: [],
    };

    const executeWithRetry = async (operationName: string, op: () => PromiseLike<{ error: { message: string } | null }>): Promise<boolean> => {
      let attempts = 0;
      while (attempts < maxRetries) {
        attempts++;
        try {
          const res = await op();
          if (!res.error) {
            return true;
          }
          if (attempts < maxRetries) {
            result.retriesAttempted++;
            await new Promise((r) => setTimeout(r, 10 * attempts));
          } else {
            result.errors.push(`${operationName} failed after ${maxRetries} attempts: ${res.error.message}`);
          }
        } catch (err) {
          if (attempts < maxRetries) {
            result.retriesAttempted++;
            await new Promise((r) => setTimeout(r, 10 * attempts));
          } else {
            result.errors.push(`${operationName} threw error: ${String(err)}`);
          }
        }
      }
      return false;
    };

    try {
      const supabase = await createClient();

      // 1. Sync Profiles (Foreign-Key Root)
      for (const p of delta.profiles) {
        // Conflict detection: verify if Supabase has a newer version
        const { data: existing } = await supabase
          .from("profiles")
          .select("updated_at")
          .eq("id", p.id)
          .maybeSingle();

        if (existing?.updated_at && new Date(existing.updated_at) > new Date(p.updated_at)) {
          result.conflictsDetected++;
          logger.info("Conflict detected on profile sync: Supabase record is newer, skipping overwrite", { id: p.id });
          continue;
        }

        const ok = await executeWithRetry(`Profile ${p.id}`, () =>
          supabase.from("profiles").upsert({
            id: p.id,
            email: p.email || "",
            full_name: p.full_name,
            avatar_url: p.avatar_url,
            gender_preference: p.gender_preference as "menswear" | "womenswear" | "unisex" | null,
            country: p.country,
            measurement_unit: p.measurement_unit,
            shopping_preferences: p.shopping_preferences,
            fit_preferences: p.fit_preferences,
            onboarding_completed: p.onboarding_completed,
            updated_at: p.updated_at,
          })
        );
        if (ok) result.syncedProfiles++;
      }

      // 2. Sync Body Measurements (Child of Profiles)
      for (const m of delta.measurements) {
        const ok = await executeWithRetry(`Measurement ${m.id}`, () =>
          supabase.from("body_measurements").upsert({
            id: m.id,
            user_id: m.user_id,
            height_cm: m.height_cm,
            chest_cm: m.chest_cm,
            waist_cm: m.waist_cm,
            hips_cm: m.hips_cm,
            shoulder_width_cm: m.shoulder_width_cm,
            neck_cm: m.neck_cm,
            upper_arm_cm: m.upper_arm_cm,
            sleeve_length_cm: m.sleeve_length_cm,
            inseam_cm: m.inseam_cm,
            thigh_cm: m.thigh_cm,
            outseam_cm: m.outseam_cm,
            weight_kg: m.weight_kg,
            measurement_unit: m.measurement_unit,
            measurement_method: m.measurement_method,
            measurement_confidence: m.measurement_confidence,
            measured_at: m.measured_at,
            updated_at: m.updated_at,
          })
        );
        if (ok) result.syncedMeasurements++;
      }

      // 3. Sync Recommendations (Child of Profiles & Products)
      for (const r of delta.recommendations) {
        if (!r.user_id) continue;
        const confidenceLevel =
          r.confidence_score >= 85
            ? "high"
            : r.confidence_score >= 60
            ? "moderate"
            : "low";

        const ok = await executeWithRetry(`Recommendation ${r.id}`, () =>
          supabase.from("fit_recommendations").upsert({
            id: r.id,
            user_id: r.user_id!,
            product_id: r.product_id,
            recommended_size: r.recommended_size,
            compatibility_score: r.confidence_score,
            confidence_level: confidenceLevel,
            fit_preference: (r.fit_type || "Regular") as "Slim" | "Regular" | "Relaxed" | "Oversized",
            recommendation_details: r.dimension_breakdown as unknown as Database["public"]["Tables"]["fit_recommendations"]["Insert"]["recommendation_details"],
            algorithm_version: "v2.0",
            created_at: r.created_at,
          })
        );
        if (ok) result.syncedRecommendations++;
      }

      // 4. Sync Fit Feedback (Child of Recommendations & Products)
      for (const f of delta.feedback) {
        if (!f.user_id) continue;
        const mappedOverallFit =
          f.overall_fit === "true_to_size"
            ? "Perfect"
            : f.overall_fit === "runs_small"
            ? "Too tight"
            : "Too loose";

        const isReturned = f.purchase_outcome === "returned";
        const isExchanged = f.purchase_outcome === "exchanged";

        const ok = await executeWithRetry(`Feedback ${f.id}`, () =>
          supabase.from("fit_feedback").upsert({
            id: f.id,
            user_id: f.user_id,
            recommendation_id: f.recommendation_id,
            product_id: f.product_id,
            purchased_size: f.purchased_size,
            purchase_confirmed: true,
            returned: isReturned,
            exchanged: isExchanged,
            overall_fit: mappedOverallFit,
            feedback_notes: f.feedback_notes,
            feedback_source: "shopper_portal",
            created_at: f.created_at,
          })
        );
        if (ok) result.syncedFeedback++;
      }

      // 5. Sync Deleted Users (Tombstones)
      if (delta.deletedUserIds && delta.deletedUserIds.length > 0) {
        for (const userId of delta.deletedUserIds) {
          await supabase.from("body_measurements").delete().eq("user_id", userId);
          await supabase.from("body_measurement_history").delete().eq("user_id", userId);
          await supabase.from("fit_feedback").update({ user_id: null, feedback_notes: "[DELETED_USER_FEEDBACK]" }).eq("user_id", userId);
          await supabase.from("profiles").delete().eq("id", userId);
        }
      }

      result.success = result.errors.length === 0;
      return result;
    } catch (err) {
      logger.error("Failed to apply delta to Supabase", { error: String(err) });
      result.success = false;
      result.errors.push(String(err));
      return result;
    }
  },
};
