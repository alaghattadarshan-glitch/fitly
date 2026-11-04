/**
 * FITLY Brand Analytics Repository
 *
 * Provides aggregated, privacy-preserving brand sizing metrics, alerts, and insights.
 */

import { query, isNeonConfigured } from "../client";

export const analyticsRepository = {
  async getBrandReturnMetrics(brandId: string, startDate?: string, endDate?: string) {
    if (isNeonConfigured()) {
      let sql = `SELECT * FROM public.brand_return_metrics WHERE brand_id = $1`;
      const params: unknown[] = [brandId];

      if (startDate) {
        params.push(startDate);
        sql += ` AND metric_date >= $${params.length}`;
      }
      if (endDate) {
        params.push(endDate);
        sql += ` AND metric_date <= $${params.length}`;
      }

      sql += ` ORDER BY metric_date ASC`;
      return await query(sql, params);
    }
    return [];
  },

  async getBrandFitAlerts(brandId: string) {
    if (isNeonConfigured()) {
      return await query(
        `SELECT * FROM public.brand_fit_alerts 
         WHERE brand_id = $1 AND is_active = true 
         ORDER BY created_at DESC`,
        [brandId]
      );
    }
    return [];
  },

  async getBrandSizingInsights(brandId: string) {
    if (isNeonConfigured()) {
      return await query(
        `SELECT * FROM public.brand_sizing_insights 
         WHERE brand_id = $1 
         ORDER BY created_at DESC`,
        [brandId]
      );
    }
    return [];
  },
};

