-- ==============================================================================
-- FITLY MIGRATION 002: AI BRAND SIZE INTELLIGENCE, MANUAL PROFILE & FIT WARDROBE
-- Revision: 3.0.0
-- Adds:
--   1. Profile age & per-category fit preferences (T-shirts, Shirts, Hoodies, etc.)
--   2. Body measurements torso_length_cm & optional notes
--   3. Product & size chart data quality states + fabric composition
--   4. Shopper My Fit Wardrobe table (wardrobe_items)
--   5. AI Size Chart Submissions & Review Queue (size_chart_submissions)
--   6. AI Analysis Logs (ai_analysis_logs)
-- ==============================================================================

-- 1. Profile enhancements
ALTER TABLE public.profiles
  ADD COLUMN IF NOT EXISTS age INTEGER CHECK (age IS NULL OR (age >= 13 AND age <= 120)),
  ADD COLUMN IF NOT EXISTS category_fit_preferences JSONB DEFAULT '{}'::jsonb;

-- 2. Body measurement enhancements (torso_length_cm & notes)
ALTER TABLE public.body_measurements
  ADD COLUMN IF NOT EXISTS torso_length_cm NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS notes TEXT;

ALTER TABLE public.body_measurement_history
  ADD COLUMN IF NOT EXISTS torso_length_cm NUMERIC(5,2),
  ADD COLUMN IF NOT EXISTS notes TEXT;

-- 3. Data quality & fabric metadata on products and size charts
ALTER TABLE public.products
  ADD COLUMN IF NOT EXISTS fabric_composition TEXT,
  ADD COLUMN IF NOT EXISTS stretch_level TEXT DEFAULT 'None' CHECK (stretch_level IN ('None', 'Low', 'Medium', 'High')),
  ADD COLUMN IF NOT EXISTS data_quality_status TEXT DEFAULT 'verified'
    CHECK (data_quality_status IN (
      'verified',
      'retailer_supplied',
      'admin_approved',
      'user_supplied',
      'ai_extracted_pending_review',
      'incomplete',
      'outdated'
    )),
  ADD COLUMN IF NOT EXISTS last_verified_at TIMESTAMPTZ;

-- 4. My Fit Wardrobe (Owned & Purchased Garments)
CREATE TABLE IF NOT EXISTS public.wardrobe_items (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  brand_name TEXT NOT NULL,
  product_name TEXT NOT NULL,
  category TEXT NOT NULL,
  size_purchased TEXT NOT NULL,
  fit_preference TEXT NOT NULL DEFAULT 'Regular' CHECK (fit_preference IN ('Slim', 'Regular', 'Relaxed', 'Oversized')),
  fit_feedback TEXT CHECK (fit_feedback IN ('perfect', 'slightly_tight', 'slightly_loose', 'too_tight', 'too_loose') OR fit_feedback IS NULL),
  purchase_date DATE,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_wardrobe_items_user ON public.wardrobe_items(user_id);
CREATE INDEX IF NOT EXISTS idx_wardrobe_items_brand ON public.wardrobe_items(brand_name);

CREATE OR REPLACE TRIGGER trg_wardrobe_items_updated_at
BEFORE UPDATE ON public.wardrobe_items
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 5. AI-Extracted Size Chart Submissions (Requires Admin / Brand Review)
CREATE TABLE IF NOT EXISTS public.size_chart_submissions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  submitted_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  brand_name TEXT NOT NULL,
  product_name TEXT NOT NULL,
  category TEXT NOT NULL,
  regional_system TEXT DEFAULT 'US/EU',
  measurement_type TEXT NOT NULL CHECK (measurement_type IN ('body_chart', 'garment_actual', 'garment_flat')),
  source_unit TEXT NOT NULL DEFAULT 'cm' CHECK (source_unit IN ('cm', 'in')),
  fabric_composition TEXT,
  stretch_level TEXT DEFAULT 'None' CHECK (stretch_level IN ('None', 'Low', 'Medium', 'High')),
  raw_input TEXT NOT NULL,
  extracted_entries JSONB NOT NULL DEFAULT '[]'::jsonb,
  quality_warnings JSONB NOT NULL DEFAULT '[]'::jsonb,
  status TEXT NOT NULL DEFAULT 'ai_extracted_pending_review'
    CHECK (status IN ('ai_extracted_pending_review', 'admin_approved', 'rejected', 'retailer_supplied')),
  reviewed_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  review_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_size_chart_submissions_status ON public.size_chart_submissions(status);

CREATE OR REPLACE TRIGGER trg_size_chart_submissions_updated_at
BEFORE UPDATE ON public.size_chart_submissions
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- 6. AI Analysis Logs (Server-side Audit & Observability — zero PII)
CREATE TABLE IF NOT EXISTS public.ai_analysis_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  analysis_type TEXT NOT NULL CHECK (analysis_type IN (
    'size_chart_extraction',
    'fit_explanation',
    'cross_brand_comparison',
    'smart_product_analysis',
    'fit_feedback_intelligence'
  )),
  provider TEXT NOT NULL,
  model TEXT NOT NULL,
  used_fallback BOOLEAN NOT NULL DEFAULT FALSE,
  status TEXT NOT NULL CHECK (status IN ('success', 'fallback', 'error')),
  latency_ms INTEGER,
  metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_ai_analysis_logs_type ON public.ai_analysis_logs(analysis_type);
CREATE INDEX IF NOT EXISTS idx_ai_analysis_logs_created ON public.ai_analysis_logs(created_at DESC);
