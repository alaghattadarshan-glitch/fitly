/**
 * FITLY AI Analysis & Size Chart Submission Repository
 *
 * Persists AI-extracted size chart submissions awaiting admin review
 * and non-PII AI analysis logs.
 */

import { query, isNeonConfigured } from "../client";
import { logger } from "@/lib/observability/logger";

export interface SizeChartSubmissionRow {
  id: string;
  submitted_by: string | null;
  brand_name: string;
  product_name: string;
  category: string;
  regional_system: string;
  measurement_type: "body_chart" | "garment_actual" | "garment_flat";
  source_unit: "cm" | "in";
  fabric_composition: string | null;
  stretch_level: "None" | "Low" | "Medium" | "High";
  raw_input: string;
  extracted_entries: Array<Record<string, unknown>>;
  quality_warnings: string[];
  status: "ai_extracted_pending_review" | "admin_approved" | "rejected" | "retailer_supplied";
  reviewed_by: string | null;
  review_notes: string | null;
  created_at: string;
  updated_at: string;
}

export interface AIAnalysisLogInput {
  analysis_type:
    | "size_chart_extraction"
    | "fit_explanation"
    | "cross_brand_comparison"
    | "smart_product_analysis"
    | "fit_feedback_intelligence";
  provider: string;
  model: string;
  used_fallback: boolean;
  status: "success" | "fallback" | "error";
  latency_ms?: number;
  metadata?: Record<string, unknown>;
}

const inMemorySubmissions: SizeChartSubmissionRow[] = [];

export const aiRepository = {
  async logAnalysis(entry: AIAnalysisLogInput): Promise<void> {
    if (isNeonConfigured()) {
      try {
        await query(
          `INSERT INTO public.ai_analysis_logs
           (analysis_type, provider, model, used_fallback, status, latency_ms, metadata)
           VALUES ($1, $2, $3, $4, $5, $6, $7)`,
          [
            entry.analysis_type,
            entry.provider,
            entry.model,
            entry.used_fallback,
            entry.status,
            entry.latency_ms ?? null,
            JSON.stringify(entry.metadata ?? {}),
          ]
        );
      } catch (err) {
        logger.warn("Failed to write AI analysis log", { error: String(err) });
      }
    }
  },

  async createSizeChartSubmission(
    input: Omit<SizeChartSubmissionRow, "id" | "reviewed_by" | "review_notes" | "created_at" | "updated_at">
  ): Promise<SizeChartSubmissionRow> {
    if (isNeonConfigured()) {
      try {
        const rows = await query<SizeChartSubmissionRow>(
          `INSERT INTO public.size_chart_submissions
           (submitted_by, brand_name, product_name, category, regional_system, measurement_type, source_unit, fabric_composition, stretch_level, raw_input, extracted_entries, quality_warnings, status)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
           RETURNING *`,
          [
            input.submitted_by,
            input.brand_name,
            input.product_name,
            input.category,
            input.regional_system,
            input.measurement_type,
            input.source_unit,
            input.fabric_composition,
            input.stretch_level,
            input.raw_input,
            JSON.stringify(input.extracted_entries),
            JSON.stringify(input.quality_warnings),
            input.status,
          ]
        );
        return rows[0];
      } catch (err) {
        logger.warn("Size chart submission Neon insert fallback", { error: String(err) });
      }
    }

    const now = new Date().toISOString();
    const row: SizeChartSubmissionRow = {
      id: `scs_${Math.random().toString(36).substring(2, 10)}`,
      ...input,
      reviewed_by: null,
      review_notes: null,
      created_at: now,
      updated_at: now,
    };
    inMemorySubmissions.unshift(row);
    return row;
  },

  async listSizeChartSubmissions(statusFilter?: string): Promise<SizeChartSubmissionRow[]> {
    if (isNeonConfigured()) {
      try {
        if (statusFilter) {
          return await query<SizeChartSubmissionRow>(
            `SELECT * FROM public.size_chart_submissions WHERE status = $1 ORDER BY created_at DESC`,
            [statusFilter]
          );
        }
        return await query<SizeChartSubmissionRow>(
          `SELECT * FROM public.size_chart_submissions ORDER BY created_at DESC`
        );
      } catch (err) {
        logger.warn("Size chart submission Neon query fallback", { error: String(err) });
      }
    }
    return statusFilter
      ? inMemorySubmissions.filter((s) => s.status === statusFilter)
      : [...inMemorySubmissions];
  },

  async reviewSizeChartSubmission(params: {
    id: string;
    status: "admin_approved" | "rejected";
    reviewedBy: string;
    reviewNotes?: string;
  }): Promise<SizeChartSubmissionRow | null> {
    if (isNeonConfigured()) {
      try {
        const rows = await query<SizeChartSubmissionRow>(
          `UPDATE public.size_chart_submissions
           SET status = $1, reviewed_by = $2, review_notes = $3, updated_at = now()
           WHERE id = $4
           RETURNING *`,
          [params.status, params.reviewedBy, params.reviewNotes ?? null, params.id]
        );
        return rows[0] || null;
      } catch (err) {
        logger.warn("Size chart review Neon update fallback", { error: String(err) });
      }
    }
    const idx = inMemorySubmissions.findIndex((s) => s.id === params.id);
    if (idx === -1) return null;
    inMemorySubmissions[idx] = {
      ...inMemorySubmissions[idx],
      status: params.status,
      reviewed_by: params.reviewedBy,
      review_notes: params.reviewNotes ?? null,
      updated_at: new Date().toISOString(),
    };
    return inMemorySubmissions[idx];
  },
};
