-- ====================================================================
-- STAGE 6: UNIVERSAL SIZE RECOMMENDATION ENGINE
-- Table: fit_recommendations (product-level recommendations)
-- Replaces/extends the older brand-level fit_recommendations stub
-- ====================================================================

-- Drop the old stub table if it exists (it was created in Stage 1 without
-- product_id and with a different schema).  We drop and recreate cleanly.
DROP TABLE IF EXISTS public.fit_recommendations CASCADE;

-- ====================================================================
-- 1. FIT RECOMMENDATIONS TABLE
-- ====================================================================
CREATE TABLE public.fit_recommendations (
  id                          UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Who made the recommendation
  user_id                     UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- What was recommended (product + winning size)
  product_id                  UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  garment_size_id             UUID REFERENCES public.garment_sizes(id) ON DELETE SET NULL,

  -- Recommendation outputs
  recommended_size            TEXT NOT NULL,
  alternative_size            TEXT,
  compatibility_score         NUMERIC(5,2) CHECK (compatibility_score >= 0 AND compatibility_score <= 100),
  confidence_level            TEXT NOT NULL CHECK (confidence_level IN ('high', 'moderate', 'low', 'no_recommendation')),
  fit_preference              TEXT NOT NULL CHECK (fit_preference IN ('Slim', 'Regular', 'Relaxed', 'Oversized')),

  -- Full JSON breakdown for audit / display (measurement comparisons, scores, explanations)
  recommendation_details      JSONB NOT NULL DEFAULT '{}'::jsonb,

  -- Traceability
  algorithm_version           TEXT NOT NULL DEFAULT '1.0.0',

  -- Body profile timestamp used when generating (lets us detect stale recs)
  body_measurement_snapshot_id UUID,          -- references body_measurements.id at time of recommendation
  body_measurement_updated_at TIMESTAMPTZ,    -- copied from body_measurements.updated_at at time of rec

  created_at                  TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at                  TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Indexes
CREATE INDEX idx_fit_recs_user     ON public.fit_recommendations(user_id);
CREATE INDEX idx_fit_recs_product  ON public.fit_recommendations(product_id);
CREATE INDEX idx_fit_recs_created  ON public.fit_recommendations(created_at DESC);

-- Auto-update trigger
CREATE OR REPLACE TRIGGER update_fit_recommendations_updated_at
  BEFORE UPDATE ON public.fit_recommendations
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ====================================================================
-- 2. ROW LEVEL SECURITY
-- ====================================================================
ALTER TABLE public.fit_recommendations ENABLE ROW LEVEL SECURITY;

-- Users can only read their own recommendations
CREATE POLICY "Users can read own recommendations"
  ON public.fit_recommendations
  FOR SELECT
  USING (auth.uid() = user_id);

-- Users CANNOT write directly — recommendations are inserted server-side
-- via a SECURITY DEFINER function only
CREATE POLICY "No direct user insert"
  ON public.fit_recommendations
  FOR INSERT
  WITH CHECK (FALSE);

CREATE POLICY "No direct user update"
  ON public.fit_recommendations
  FOR UPDATE
  WITH CHECK (FALSE);

CREATE POLICY "No direct user delete"
  ON public.fit_recommendations
  FOR DELETE
  USING (FALSE);

-- Admins have full access
CREATE POLICY "Admins can manage recommendations"
  ON public.fit_recommendations
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ====================================================================
-- 3. SECURITY DEFINER FUNCTION: create_fit_recommendation
--    Called from server-side actions only — bypasses RLS safely
-- ====================================================================
CREATE OR REPLACE FUNCTION public.create_fit_recommendation(
  p_user_id                     UUID,
  p_product_id                  UUID,
  p_garment_size_id             UUID,
  p_recommended_size            TEXT,
  p_alternative_size            TEXT,
  p_compatibility_score         NUMERIC,
  p_confidence_level            TEXT,
  p_fit_preference              TEXT,
  p_recommendation_details      JSONB,
  p_algorithm_version           TEXT,
  p_body_measurement_snapshot_id UUID,
  p_body_measurement_updated_at TIMESTAMPTZ
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
BEGIN
  -- Validate the calling user matches p_user_id OR caller is an admin
  IF auth.uid() != p_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Permission denied: cannot create recommendation for another user';
  END IF;

  INSERT INTO public.fit_recommendations (
    user_id, product_id, garment_size_id,
    recommended_size, alternative_size,
    compatibility_score, confidence_level, fit_preference,
    recommendation_details, algorithm_version,
    body_measurement_snapshot_id, body_measurement_updated_at
  ) VALUES (
    p_user_id, p_product_id, p_garment_size_id,
    p_recommended_size, p_alternative_size,
    p_compatibility_score, p_confidence_level, p_fit_preference,
    p_recommendation_details, p_algorithm_version,
    p_body_measurement_snapshot_id, p_body_measurement_updated_at
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

