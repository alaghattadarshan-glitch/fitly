-- ====================================================================
-- STAGE 8: FIT PREDICTION & PERSONALIZATION ENGINE
-- Tables: fit_feedback, user_fit_preferences, fit_prediction_adjustments
-- Learns bounded, privacy-preserving fit preference signals from
-- verified post-purchase outcomes and wearer feedback.
-- ====================================================================

-- ====================================================================
-- 1. TABLE: fit_feedback
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.fit_feedback (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Shopper submitting feedback
  user_id                 UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- Recommendation and Product references (optional if user reviews unlinked item)
  recommendation_id       UUID REFERENCES public.fit_recommendations(id) ON DELETE SET NULL,
  product_id              UUID REFERENCES public.products(id) ON DELETE SET NULL,

  -- Purchase details
  purchased_size          TEXT NOT NULL,
  purchase_confirmed      BOOLEAN DEFAULT FALSE NOT NULL,
  returned                BOOLEAN DEFAULT FALSE NOT NULL,
  exchanged               BOOLEAN DEFAULT FALSE NOT NULL,

  -- Overall Fit Assessment
  overall_fit             TEXT NOT NULL CHECK (
    overall_fit IN ('Perfect', 'Slightly tight', 'Too tight', 'Slightly loose', 'Too loose', 'Unsure')
  ),

  -- Dimension-Specific Fit Assessments
  chest_fit               TEXT CHECK (chest_fit IN ('Perfect', 'Slightly tight', 'Too tight', 'Slightly loose', 'Too loose', 'Not applicable', 'Unsure')),
  waist_fit               TEXT CHECK (waist_fit IN ('Perfect', 'Slightly tight', 'Too tight', 'Slightly loose', 'Too loose', 'Not applicable', 'Unsure')),
  hip_fit                 TEXT CHECK (hip_fit IN ('Perfect', 'Slightly tight', 'Too tight', 'Slightly loose', 'Too loose', 'Not applicable', 'Unsure')),
  shoulder_fit            TEXT CHECK (shoulder_fit IN ('Perfect', 'Slightly tight', 'Too tight', 'Slightly loose', 'Too loose', 'Not applicable', 'Unsure')),
  sleeve_fit              TEXT CHECK (sleeve_fit IN ('Perfect', 'Slightly tight', 'Too tight', 'Slightly loose', 'Too loose', 'Not applicable', 'Unsure')),
  length_fit              TEXT CHECK (length_fit IN ('Perfect', 'Slightly tight', 'Too tight', 'Slightly loose', 'Too loose', 'Not applicable', 'Unsure')),
  inseam_fit              TEXT CHECK (inseam_fit IN ('Perfect', 'Slightly tight', 'Too tight', 'Slightly loose', 'Too loose', 'Not applicable', 'Unsure')),

  -- Comfort & Subjective Notes
  fabric_comfort          TEXT,
  feedback_notes          TEXT,

  -- Provenance & Metadata
  feedback_source         TEXT DEFAULT 'web_dashboard' NOT NULL,

  created_at              TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at              TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Indexes for fit_feedback
CREATE INDEX IF NOT EXISTS idx_fit_feedback_user ON public.fit_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_fit_feedback_product ON public.fit_feedback(product_id);
CREATE INDEX IF NOT EXISTS idx_fit_feedback_rec ON public.fit_feedback(recommendation_id);
CREATE INDEX IF NOT EXISTS idx_fit_feedback_created ON public.fit_feedback(created_at DESC);

-- Trigger for updated_at
CREATE OR REPLACE TRIGGER update_fit_feedback_updated_at
  BEFORE UPDATE ON public.fit_feedback
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- RLS for fit_feedback
ALTER TABLE public.fit_feedback ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own fit feedback"
  ON public.fit_feedback
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own fit feedback"
  ON public.fit_feedback
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own fit feedback"
  ON public.fit_feedback
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own fit feedback"
  ON public.fit_feedback
  FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all fit feedback"
  ON public.fit_feedback
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ====================================================================
-- 2. TABLE: user_fit_preferences
-- Category-specific calibrated fit preferences
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.user_fit_preferences (
  id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id                 UUID REFERENCES public.clothing_categories(id) ON DELETE CASCADE,

  -- Calibrated preference (e.g. Slim, Regular, Relaxed, Oversized)
  preferred_fit               TEXT NOT NULL CHECK (
    preferred_fit IN ('Slim', 'Regular', 'Relaxed', 'Oversized')
  ),

  -- Bounded ease adjustment offset in cm (e.g., +1.0cm for slightly looser preference)
  preferred_ease_adjustment   NUMERIC(4,2) DEFAULT 0.0 NOT NULL,

  -- Confidence in this preference
  preference_confidence       TEXT NOT NULL CHECK (
    preference_confidence IN ('insufficient', 'low', 'moderate', 'high')
  ),

  feedback_count              INTEGER DEFAULT 0 NOT NULL,
  updated_at                  TIMESTAMPTZ DEFAULT now() NOT NULL,

  -- Unique constraint per user per category
  CONSTRAINT uq_user_category_pref UNIQUE (user_id, category_id)
);

CREATE INDEX IF NOT EXISTS idx_ufp_user ON public.user_fit_preferences(user_id);
CREATE INDEX IF NOT EXISTS idx_ufp_category ON public.user_fit_preferences(category_id);

ALTER TABLE public.user_fit_preferences ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own category fit preferences"
  ON public.user_fit_preferences
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own category fit preferences"
  ON public.user_fit_preferences
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own category fit preferences"
  ON public.user_fit_preferences
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own category fit preferences"
  ON public.user_fit_preferences
  FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all category fit preferences"
  ON public.user_fit_preferences
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ====================================================================
-- 3. TABLE: fit_prediction_adjustments
-- Dimension-level bounded personalization signals
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.fit_prediction_adjustments (
  id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id                     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  category_id                 UUID REFERENCES public.clothing_categories(id) ON DELETE CASCADE,

  -- Target dimension (chest, waist, hips, shoulder, sleeve, inseam, length, thigh)
  dimension                   TEXT NOT NULL,

  -- Bounded delta adjustment in cm (positive = user prefers more ease; negative = user prefers snugger)
  -- Strictly bounded between -3.0 cm and +3.0 cm to preserve anatomical integrity
  adjustment_cm               NUMERIC(4,2) NOT NULL CHECK (adjustment_cm >= -3.00 AND adjustment_cm <= 3.00),

  supporting_feedback_count   INTEGER DEFAULT 0 NOT NULL,
  confidence_level            TEXT NOT NULL CHECK (
    confidence_level IN ('insufficient', 'low', 'moderate', 'high')
  ),

  algorithm_version           TEXT DEFAULT '1.0.0' NOT NULL,

  created_at                  TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at                  TIMESTAMPTZ DEFAULT now() NOT NULL,

  CONSTRAINT uq_user_cat_dim UNIQUE (user_id, category_id, dimension)
);

CREATE INDEX IF NOT EXISTS idx_fpa_user ON public.fit_prediction_adjustments(user_id);
CREATE INDEX IF NOT EXISTS idx_fpa_cat_dim ON public.fit_prediction_adjustments(category_id, dimension);

ALTER TABLE public.fit_prediction_adjustments ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can read own fit adjustments"
  ON public.fit_prediction_adjustments
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own fit adjustments"
  ON public.fit_prediction_adjustments
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own fit adjustments"
  ON public.fit_prediction_adjustments
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own fit adjustments"
  ON public.fit_prediction_adjustments
  FOR DELETE
  USING (auth.uid() = user_id);

CREATE POLICY "Admins can manage all fit adjustments"
  ON public.fit_prediction_adjustments
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

