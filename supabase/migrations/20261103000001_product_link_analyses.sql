-- ====================================================================
-- STAGE 7: PRODUCT LINK INTELLIGENCE & UNIVERSAL PRODUCT IMPORT
-- Table: product_link_analyses
-- Tracks submitted shopping URLs, extraction results, and recommendation linkage
-- ====================================================================

CREATE TABLE IF NOT EXISTS public.product_link_analyses (
  id                      UUID PRIMARY KEY DEFAULT gen_random_uuid(),

  -- Shopper who submitted the link
  user_id                 UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,

  -- URL inputs
  submitted_url           TEXT NOT NULL,
  normalized_url          TEXT NOT NULL,
  retailer_domain         TEXT NOT NULL,

  -- Linked product & recommendation (if matched)
  product_id              UUID REFERENCES public.products(id) ON DELETE SET NULL,
  recommendation_id       UUID REFERENCES public.fit_recommendations(id) ON DELETE SET NULL,

  -- Identification pipeline status
  identification_status   TEXT NOT NULL CHECK (
    identification_status IN ('identified', 'partial', 'not_found', 'blocked', 'invalid_url', 'unsupported_retailer')
  ),

  -- Database matching result
  matching_status         TEXT NOT NULL CHECK (
    matching_status IN ('exact_match', 'strong_match', 'possible_match', 'no_match', 'manual_entry')
  ),
  matching_score          NUMERIC(5,2) CHECK (matching_score >= 0 AND matching_score <= 100),

  -- Extracted data snapshot for provenance & auditing (title, brand, SKU, images, metadata)
  extracted_metadata      JSONB NOT NULL DEFAULT '{}'::jsonb,

  -- Failure reason / error diagnostics (if any)
  error_code              TEXT,

  created_at              TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at              TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- Performance Indexes
CREATE INDEX IF NOT EXISTS idx_pla_user_id        ON public.product_link_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_pla_normalized_url ON public.product_link_analyses(normalized_url);
CREATE INDEX IF NOT EXISTS idx_pla_created_at     ON public.product_link_analyses(created_at DESC);
CREATE INDEX IF NOT EXISTS idx_pla_product_id     ON public.product_link_analyses(product_id);

-- Auto-update updated_at timestamp trigger
CREATE OR REPLACE TRIGGER update_product_link_analyses_updated_at
  BEFORE UPDATE ON public.product_link_analyses
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

-- ====================================================================
-- ROW LEVEL SECURITY (RLS)
-- ====================================================================
ALTER TABLE public.product_link_analyses ENABLE ROW LEVEL SECURITY;

-- Users can only read their own link analyses
CREATE POLICY "Users can read own link analyses"
  ON public.product_link_analyses
  FOR SELECT
  USING (auth.uid() = user_id);

-- Direct client inserts blocked; writes are processed via Server Actions
CREATE POLICY "No direct client inserts on link analyses"
  ON public.product_link_analyses
  FOR INSERT
  WITH CHECK (FALSE);

CREATE POLICY "No direct client updates on link analyses"
  ON public.product_link_analyses
  FOR UPDATE
  WITH CHECK (FALSE);

CREATE POLICY "No direct client deletes on link analyses"
  ON public.product_link_analyses
  FOR DELETE
  USING (FALSE);

-- Admin override
CREATE POLICY "Admins can manage all link analyses"
  ON public.product_link_analyses
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- ====================================================================
-- SECURITY DEFINER RPC: create_product_link_analysis
-- Safely inserts an analysis record server-side with user authentication
-- ====================================================================
CREATE OR REPLACE FUNCTION public.create_product_link_analysis(
  p_user_id                 UUID,
  p_submitted_url           TEXT,
  p_normalized_url          TEXT,
  p_retailer_domain         TEXT,
  p_product_id              UUID,
  p_recommendation_id       UUID,
  p_identification_status   TEXT,
  p_matching_status         TEXT,
  p_matching_score          NUMERIC,
  p_extracted_metadata      JSONB,
  p_error_code              TEXT
)
RETURNS UUID
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_id UUID;
BEGIN
  -- Validate caller matches user or is admin
  IF auth.uid() != p_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Permission denied: cannot create product link analysis for another user';
  END IF;

  INSERT INTO public.product_link_analyses (
    user_id,
    submitted_url,
    normalized_url,
    retailer_domain,
    product_id,
    recommendation_id,
    identification_status,
    matching_status,
    matching_score,
    extracted_metadata,
    error_code
  ) VALUES (
    p_user_id,
    p_submitted_url,
    p_normalized_url,
    p_retailer_domain,
    p_product_id,
    p_recommendation_id,
    p_identification_status,
    p_matching_status,
    p_matching_score,
    p_extracted_metadata,
    p_error_code
  )
  RETURNING id INTO v_id;

  RETURN v_id;
END;
$$;

