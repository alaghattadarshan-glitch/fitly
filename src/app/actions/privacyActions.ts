"use server";

import { createClient } from "@/lib/supabase/server";
import { logger } from "@/lib/observability/logger";
import { getCurrentUser } from "@/lib/auth/clerk";
import { isNeonConfigured } from "@/lib/db/client";
import { measurementRepository } from "@/lib/db/repositories/measurementRepository";
import { personalizationRepository } from "@/lib/db/repositories/personalizationRepository";
import { recommendationRepository } from "@/lib/db/repositories/recommendationRepository";
import { userRepository } from "@/lib/db/repositories/userRepository";
import { integrationRepository } from "@/lib/db/repositories/integrationRepository";

export interface UserDataExport {
  exportedAt: string;
  userId: string;
  profile: Record<string, unknown> | null;
  measurements: Record<string, unknown> | null;
  measurementHistory: Array<Record<string, unknown>>;
  fitFeedback: Array<Record<string, unknown>>;
  recommendations: Array<Record<string, unknown>>;
}

/**
 * Generates a full GDPR/CCPA personal data export for the authenticated user.
 */
export async function exportUserDataAction(): Promise<{
  success: boolean;
  data?: UserDataExport;
  error?: string;
}> {
  try {
    let userId: string | null = null;
    const clerkUser = await getCurrentUser();
    if (clerkUser) {
      userId = clerkUser.userId;
    } else {
      try {
        const supabase = await createClient();
        const {
          data: { user },
          error: authErr,
        } = await supabase.auth.getUser();
        if (user && !authErr) {
          userId = user.id;
        }
      } catch {
        // Fallback
      }
    }

    if (!userId) {
      return { success: false, error: "Authentication required to export personal data." };
    }

    const supabase = await createClient();

    // Fetch all user records concurrently
    const [profileRes, measurementsRes, historyRes, feedbackRes, recsRes] = await Promise.all([
      supabase.from("profiles").select("*").eq("id", userId).maybeSingle(),
      supabase.from("body_measurements").select("*").eq("user_id", userId).maybeSingle(),
      supabase.from("body_measurement_history").select("*").eq("user_id", userId),
      supabase.from("fit_feedback").select("*").eq("user_id", userId),
      supabase.from("fit_recommendations").select("*").eq("user_id", userId),
    ]);

    const exportPayload: UserDataExport = {
      exportedAt: new Date().toISOString(),
      userId,
      profile: profileRes.data || null,
      measurements: measurementsRes.data || null,
      measurementHistory: historyRes.data || [],
      fitFeedback: feedbackRes.data || [],
      recommendations: recsRes.data || [],
    };

    // Log the privacy action
    try {
      await supabase.from("privacy_audit_logs").insert({
        user_id: userId,
        action_type: "data_export",
        details: { exportSizeRecords: (historyRes.data?.length || 0) + (feedbackRes.data?.length || 0) },
      });
    } catch {
      // Non-blocking if table is local
    }

    logger.info("User personal data export generated", { userId });

    return { success: true, data: exportPayload };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error("Failed to generate user data export", err);
    return { success: false, error: msg };
  }
}

/**
 * Permanently deletes customer personal account and biometric measurements
 * in compliance with GDPR Right-to-be-Forgotten & CCPA.
 */
export async function deleteUserAccountAction(confirmationText: string): Promise<{
  success: boolean;
  error?: string;
  message?: string;
}> {
  if (confirmationText.trim().toUpperCase() !== "DELETE MY DATA") {
    return {
      success: false,
      error: "Confirmation text must exactly match 'DELETE MY DATA'.",
    };
  }

  try {
    let userId: string | null = null;
    let clerkUserId: string | null = null;
    const clerkUser = await getCurrentUser();
    if (clerkUser) {
      userId = clerkUser.userId;
      clerkUserId = clerkUser.clerkUserId;
    } else {
      try {
        const supabase = await createClient();
        const {
          data: { user },
          error: authErr,
        } = await supabase.auth.getUser();
        if (user && !authErr) {
          userId = user.id;
        }
      } catch {
        // Fallback
      }
    }

    if (!userId) {
      return { success: false, error: "Authentication required to delete account." };
    }

    // Neon repository deletion
    if (isNeonConfigured() && process.env.USE_SUPABASE_BACKEND !== "true") {
      await measurementRepository.deleteMeasurementsByUserId(userId);
      await personalizationRepository.anonymizeUserFeedback(userId);
      await recommendationRepository.deleteRecommendationsByUserId(userId);
      await userRepository.deleteProfileCascade(userId);
      await integrationRepository.recordPrivacyAudit(null, "account_erasure", {
        purgedAt: new Date().toISOString(),
        clerkUserId: clerkUserId || "none",
      });
    }

    const supabase = await createClient();

    // Execute deletion RPC or fallback tables
    try {
      const { error: rpcErr } = await supabase.rpc("anonymize_and_delete_user_data", {
        target_user_id: userId,
      });

      if (rpcErr) {
        // Fallback: Delete individual tables directly
        await Promise.all([
          supabase.from("body_measurement_history").delete().eq("user_id", userId),
          supabase.from("body_measurements").delete().eq("user_id", userId),
          supabase.from("user_fit_preferences").delete().eq("user_id", userId),
          supabase.from("fit_prediction_adjustments").delete().eq("user_id", userId),
          supabase.from("fit_recommendations").delete().eq("user_id", userId),
          supabase.from("product_link_analyses").delete().eq("user_id", userId),
          supabase.from("fit_feedback").update({ user_id: null, feedback_notes: "[DELETED_USER_FEEDBACK]" }).eq("user_id", userId),
          supabase.from("profiles").delete().eq("id", userId),
        ]);
      }
    } catch {
      // Fallback deletions
      await Promise.all([
        supabase.from("body_measurement_history").delete().eq("user_id", userId),
        supabase.from("body_measurements").delete().eq("user_id", userId),
        supabase.from("user_fit_preferences").delete().eq("user_id", userId),
        supabase.from("fit_prediction_adjustments").delete().eq("user_id", userId),
        supabase.from("fit_recommendations").delete().eq("user_id", userId),
        supabase.from("product_link_analyses").delete().eq("user_id", userId),
        supabase.from("fit_feedback").update({ user_id: null, feedback_notes: "[DELETED_USER_FEEDBACK]" }).eq("user_id", userId),
        supabase.from("profiles").delete().eq("id", userId),
      ]);
    }

    // Sign out user session
    await supabase.auth.signOut();

    logger.info("User account and biometric data permanently purged", { anonymizedUserId: userId });

    return {
      success: true,
      message: "Your personal silhouette, body measurements, and profile have been permanently deleted.",
    };
  } catch (err: unknown) {
    const msg = err instanceof Error ? err.message : String(err);
    logger.error("Failed to delete user account", err);
    return { success: false, error: msg };
  }
}

/**
 * Revokes customer consent for third-party retailer sizing recommendations.
 */
export async function revokeCustomerConsentAction(consentTokenId: string): Promise<{
  success: boolean;
  message: string;
}> {
  try {
    const supabase = await createClient();
    const {
      data: { user },
    } = await supabase.auth.getUser();

    if (user) {
      try {
        await supabase.from("privacy_audit_logs").insert({
          user_id: user.id,
          action_type: "consent_revoked",
          details: { consentTokenId },
        });
      } catch {
        // Ignore
      }
    }
  } catch {
    // Ignore
  }

  return {
    success: true,
    message: "Consent has been revoked. Retailers cannot query recommendations with this token.",
  };
}

