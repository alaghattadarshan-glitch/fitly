/**
 * FITLY Fit Recommendation Repository
 *
 * Persists and retrieves universal size recommendations and product link intelligence.
 */

import { query, isNeonConfigured } from "../client";
import { FitRecommendationRow, ProductLinkAnalysisRow } from "../schema";

const inMemoryRecs = new Map<string, FitRecommendationRow[]>();
const inMemoryLinks = new Map<string, ProductLinkAnalysisRow>();

export const recommendationRepository = {
  async createRecommendation(
    data: Omit<FitRecommendationRow, "id" | "created_at">
  ): Promise<FitRecommendationRow> {
    if (isNeonConfigured()) {
      const rows = await query<FitRecommendationRow>(
        `INSERT INTO public.fit_recommendations 
         (user_id, product_id, recommended_size, confidence_score, fit_type, dimension_breakdown, alternative_sizes, recommendation_metadata)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          data.user_id,
          data.product_id,
          data.recommended_size,
          data.confidence_score,
          data.fit_type,
          JSON.stringify(data.dimension_breakdown),
          JSON.stringify(data.alternative_sizes || []),
          JSON.stringify(data.recommendation_metadata || {}),
        ]
      );
      return rows[0];
    }

    const rec: FitRecommendationRow = {
      id: `rec_${Math.random().toString(36).substring(2, 10)}`,
      ...data,
      created_at: new Date().toISOString(),
    };

    if (data.user_id) {
      const existing = inMemoryRecs.get(data.user_id) || [];
      existing.unshift(rec);
      inMemoryRecs.set(data.user_id, existing);
    }
    return rec;
  },

  async getRecommendationsByUserId(
    userId: string,
    limit: number = 20
  ): Promise<FitRecommendationRow[]> {
    if (isNeonConfigured()) {
      return await query<FitRecommendationRow>(
        `SELECT * FROM public.fit_recommendations 
         WHERE user_id = $1 
         ORDER BY created_at DESC 
         LIMIT $2`,
        [userId, limit]
      );
    }
    return (inMemoryRecs.get(userId) || []).slice(0, limit);
  },

  async saveProductLinkAnalysis(
    data: Omit<ProductLinkAnalysisRow, "id" | "created_at">
  ): Promise<ProductLinkAnalysisRow> {
    if (isNeonConfigured()) {
      const rows = await query<ProductLinkAnalysisRow>(
        `INSERT INTO public.product_link_analyses 
         (user_id, url, url_hash, brand_name, product_name, status, extracted_data, error_message)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         RETURNING *`,
        [
          data.user_id,
          data.url,
          data.url_hash,
          data.brand_name,
          data.product_name,
          data.status,
          data.extracted_data ? JSON.stringify(data.extracted_data) : null,
          data.error_message,
        ]
      );
      return rows[0];
    }

    const row: ProductLinkAnalysisRow = {
      id: `pla_${Math.random().toString(36).substring(2, 10)}`,
      ...data,
      created_at: new Date().toISOString(),
    };
    inMemoryLinks.set(data.url_hash, row);
    return row;
  },

  async deleteRecommendationsByUserId(userId: string): Promise<boolean> {
    if (isNeonConfigured()) {
      await query(`DELETE FROM public.fit_recommendations WHERE user_id = $1`, [userId]);
      await query(`DELETE FROM public.product_link_analyses WHERE user_id = $1`, [userId]);
      return true;
    }
    inMemoryRecs.delete(userId);
    return true;
  },

  clearMemory() {
    inMemoryRecs.clear();
    inMemoryLinks.clear();
  },
};

