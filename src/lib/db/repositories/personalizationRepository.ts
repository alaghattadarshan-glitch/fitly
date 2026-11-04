/**
 * FITLY Personalization & Feedback Repository
 *
 * Persists fit feedback, learning events, ease adjustments, and customer fit profiles.
 */

import { query, isNeonConfigured } from "../client";
import { FitFeedbackRow, FitAdjustmentRow } from "../schema";

const inMemoryFeedback = new Map<string, FitFeedbackRow[]>();
const inMemoryAdjustments = new Map<string, Map<string, FitAdjustmentRow>>();

export const personalizationRepository = {
  async saveFitFeedback(
    data: Omit<FitFeedbackRow, "id" | "created_at">
  ): Promise<FitFeedbackRow> {
    if (isNeonConfigured()) {
      const rows = await query<FitFeedbackRow>(
        `INSERT INTO public.fit_feedback 
         (user_id, recommendation_id, product_id, purchased_size, fit_satisfaction, overall_fit, dimension_feedback, purchase_outcome, return_reason, feedback_notes)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)
         RETURNING *`,
        [
          data.user_id,
          data.recommendation_id,
          data.product_id,
          data.purchased_size,
          data.fit_satisfaction,
          data.overall_fit,
          JSON.stringify(data.dimension_feedback || {}),
          data.purchase_outcome,
          data.return_reason,
          data.feedback_notes,
        ]
      );
      return rows[0];
    }

    const row: FitFeedbackRow = {
      id: `fb_${Math.random().toString(36).substring(2, 10)}`,
      ...data,
      created_at: new Date().toISOString(),
    };

    if (data.user_id) {
      const existing = inMemoryFeedback.get(data.user_id) || [];
      existing.push(row);
      inMemoryFeedback.set(data.user_id, existing);
    }
    return row;
  },

  async getAdjustmentsByUserId(userId: string): Promise<FitAdjustmentRow[]> {
    if (isNeonConfigured()) {
      return await query<FitAdjustmentRow>(
        `SELECT * FROM public.fit_adjustments WHERE user_id = $1`,
        [userId]
      );
    }
    const userMap = inMemoryAdjustments.get(userId);
    return userMap ? Array.from(userMap.values()) : [];
  },

  async upsertAdjustment(
    userId: string,
    category: string,
    adjustments: Partial<FitAdjustmentRow>
  ): Promise<FitAdjustmentRow> {
    if (isNeonConfigured()) {
      const rows = await query<FitAdjustmentRow>(
        `INSERT INTO public.fit_adjustments 
         (user_id, category, chest_adjustment_cm, waist_adjustment_cm, hips_adjustment_cm, confidence, sample_size, updated_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, now())
         ON CONFLICT (user_id, category)
         DO UPDATE SET
           chest_adjustment_cm = EXCLUDED.chest_adjustment_cm,
           waist_adjustment_cm = EXCLUDED.waist_adjustment_cm,
           hips_adjustment_cm = EXCLUDED.hips_adjustment_cm,
           confidence = EXCLUDED.confidence,
           sample_size = EXCLUDED.sample_size,
           updated_at = now()
         RETURNING *`,
        [
          userId,
          category,
          adjustments.chest_adjustment_cm ?? 0,
          adjustments.waist_adjustment_cm ?? 0,
          adjustments.hips_adjustment_cm ?? 0,
          adjustments.confidence ?? "insufficient",
          adjustments.sample_size ?? 1,
        ]
      );
      return rows[0];
    }

    let userMap = inMemoryAdjustments.get(userId);
    if (!userMap) {
      userMap = new Map();
      inMemoryAdjustments.set(userId, userMap);
    }

    let adj = userMap.get(category);
    if (adj) {
      Object.assign(adj, adjustments, { updated_at: new Date().toISOString() });
    } else {
      adj = {
        id: `adj_${Math.random().toString(36).substring(2, 10)}`,
        user_id: userId,
        category,
        chest_adjustment_cm: adjustments.chest_adjustment_cm ?? 0,
        waist_adjustment_cm: adjustments.waist_adjustment_cm ?? 0,
        hips_adjustment_cm: adjustments.hips_adjustment_cm ?? 0,
        confidence: adjustments.confidence ?? "insufficient",
        sample_size: adjustments.sample_size ?? 1,
        updated_at: new Date().toISOString(),
      };
      userMap.set(category, adj);
    }
    return adj;
  },

  async anonymizeUserFeedback(userId: string): Promise<void> {
    if (isNeonConfigured()) {
      await query(
        `UPDATE public.fit_feedback 
         SET user_id = NULL, feedback_notes = '[DELETED_USER_FEEDBACK]' 
         WHERE user_id = $1`,
        [userId]
      );
      await query(`DELETE FROM public.fit_adjustments WHERE user_id = $1`, [userId]);
      await query(`DELETE FROM public.fit_learning_events WHERE user_id = $1`, [userId]);
      await query(`DELETE FROM public.customer_fit_profiles WHERE user_id = $1`, [userId]);
      return;
    }

    const items = inMemoryFeedback.get(userId);
    if (items) {
      for (const item of items) {
        item.user_id = null;
        item.feedback_notes = "[DELETED_USER_FEEDBACK]";
      }
    }
    inMemoryAdjustments.delete(userId);
  },

  clearMemory() {
    inMemoryFeedback.clear();
    inMemoryAdjustments.clear();
  },
};

