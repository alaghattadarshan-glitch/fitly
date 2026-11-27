/**
 * FITLY Wardrobe Repository
 *
 * Manages user's "My Fit Wardrobe" owned & purchased garments.
 * Uses Neon PostgreSQL when configured, with clean in-memory fallback for local/offline dev.
 */

import { query, isNeonConfigured } from "../client";
import { logger } from "@/lib/observability/logger";

export interface WardrobeItemRow {
  id: string;
  user_id: string;
  brand_name: string;
  product_name: string;
  category: string;
  size_purchased: string;
  fit_preference: "Slim" | "Regular" | "Relaxed" | "Oversized";
  fit_feedback: "perfect" | "slightly_tight" | "slightly_loose" | "too_tight" | "too_loose" | null;
  purchase_date: string | null;
  notes: string | null;
  created_at: string;
  updated_at: string;
}

const inMemoryWardrobe = new Map<string, WardrobeItemRow[]>();

export const wardrobeRepository = {
  async listByUserId(userId: string): Promise<WardrobeItemRow[]> {
    if (isNeonConfigured()) {
      try {
        return await query<WardrobeItemRow>(
          `SELECT * FROM public.wardrobe_items WHERE user_id = $1 ORDER BY created_at DESC`,
          [userId]
        );
      } catch (err) {
        logger.warn("Wardrobe Neon query fallback", { error: String(err) });
      }
    }
    return inMemoryWardrobe.get(userId) || [];
  },

  async createItem(
    userId: string,
    item: Omit<WardrobeItemRow, "id" | "user_id" | "created_at" | "updated_at">
  ): Promise<WardrobeItemRow> {
    if (isNeonConfigured()) {
      try {
        const rows = await query<WardrobeItemRow>(
          `INSERT INTO public.wardrobe_items
           (user_id, brand_name, product_name, category, size_purchased, fit_preference, fit_feedback, purchase_date, notes)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
           RETURNING *`,
          [
            userId,
            item.brand_name,
            item.product_name,
            item.category,
            item.size_purchased,
            item.fit_preference,
            item.fit_feedback,
            item.purchase_date,
            item.notes,
          ]
        );
        return rows[0];
      } catch (err) {
        logger.warn("Wardrobe Neon insert fallback", { error: String(err) });
      }
    }

    const now = new Date().toISOString();
    const row: WardrobeItemRow = {
      id: `wrd_${Math.random().toString(36).substring(2, 10)}`,
      user_id: userId,
      ...item,
      created_at: now,
      updated_at: now,
    };
    const existing = inMemoryWardrobe.get(userId) || [];
    inMemoryWardrobe.set(userId, [row, ...existing]);
    return row;
  },

  async deleteItem(userId: string, itemId: string): Promise<boolean> {
    if (isNeonConfigured()) {
      try {
        await query(
          `DELETE FROM public.wardrobe_items WHERE id = $1 AND user_id = $2`,
          [itemId, userId]
        );
        return true;
      } catch (err) {
        logger.warn("Wardrobe Neon delete fallback", { error: String(err) });
      }
    }
    const existing = inMemoryWardrobe.get(userId) || [];
    inMemoryWardrobe.set(
      userId,
      existing.filter((item) => item.id !== itemId)
    );
    return true;
  },
};
