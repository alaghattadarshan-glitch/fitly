-- ====================================================================
-- STAGE 9: BRAND ANALYTICS & RETURNS REDUCTION INTELLIGENCE
-- Tables: brand_accounts, brand_members, brand_analytics_snapshots,
--         brand_product_fit_metrics, brand_category_fit_metrics
-- Secure B2B enterprise analytics layer providing aggregated,
-- privacy-preserving fit intelligence to fashion brands without
-- exposing individual customer body measurements or personal data.
-- ====================================================================

-- ====================================================================
-- 1. TABLE: brand_accounts
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.brand_accounts (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id            UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  account_name        TEXT NOT NULL,
  account_status      TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'pending', 'suspended', 'archived')),
  subscription_tier   TEXT NOT NULL DEFAULT 'enterprise' CHECK (subscription_tier IN ('starter', 'growth', 'enterprise')),
  settings            JSONB DEFAULT '{}'::jsonb NOT NULL,
  created_at          TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at          TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(brand_id)
);

CREATE INDEX IF NOT EXISTS idx_brand_accounts_brand_id ON public.brand_accounts(brand_id);
CREATE INDEX IF NOT EXISTS idx_brand_accounts_status ON public.brand_accounts(account_status);

ALTER TABLE public.brand_accounts ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- 2. TABLE: brand_members
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.brand_members (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_account_id    UUID NOT NULL REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  user_id             UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  member_role         TEXT NOT NULL CHECK (member_role IN ('owner', 'admin', 'analyst', 'viewer')),
  created_at          TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at          TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(brand_account_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_brand_members_account ON public.brand_members(brand_account_id);
CREATE INDEX IF NOT EXISTS idx_brand_members_user ON public.brand_members(user_id);
CREATE INDEX IF NOT EXISTS idx_brand_members_role ON public.brand_members(member_role);

ALTER TABLE public.brand_members ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- 3. HELPER SECURITY DEFINER FUNCTIONS
-- ====================================================================

-- Check if user is an authorized member of a brand
CREATE OR REPLACE FUNCTION public.is_brand_member(
  brand_uuid UUID,
  required_roles TEXT[] DEFAULT NULL,
  user_uuid UUID DEFAULT auth.uid()
)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 
    FROM public.brand_members bm
    JOIN public.brand_accounts ba ON ba.id = bm.brand_account_id
    WHERE ba.brand_id = brand_uuid
      AND bm.user_id = COALESCE(user_uuid, auth.uid())
      AND ba.account_status = 'active'
      AND (
        required_roles IS NULL 
        OR bm.member_role = ANY(required_roles)
      )
  ) OR public.is_admin(user_uuid);
$$;

-- RLS Policies for brand_accounts
CREATE POLICY "Brand members can view their own brand account"
  ON public.brand_accounts
  FOR SELECT
  USING (
    public.is_brand_member(brand_id)
  );

CREATE POLICY "Brand owners and admins can update their account"
  ON public.brand_accounts
  FOR UPDATE
  USING (
    public.is_brand_member(brand_id, ARRAY['owner', 'admin'])
  )
  WITH CHECK (
    public.is_brand_member(brand_id, ARRAY['owner', 'admin'])
  );

CREATE POLICY "System admins can manage brand accounts"
  ON public.brand_accounts
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());

-- RLS Policies for brand_members
CREATE POLICY "Brand members can view team roster"
  ON public.brand_members
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.brand_members bm2
      WHERE bm2.brand_account_id = public.brand_members.brand_account_id
        AND bm2.user_id = auth.uid()
    ) OR public.is_admin()
  );

CREATE POLICY "Brand owners and admins can invite or modify team members"
  ON public.brand_members
  FOR ALL
  USING (
    EXISTS (
      SELECT 1 FROM public.brand_members bm_auth
      WHERE bm_auth.brand_account_id = public.brand_members.brand_account_id
        AND bm_auth.user_id = auth.uid()
        AND bm_auth.member_role IN ('owner', 'admin')
    ) OR public.is_admin()
  );

-- ====================================================================
-- 4. TABLE: brand_analytics_snapshots
-- Aggregated periodic intelligence snapshots
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.brand_analytics_snapshots (
  id                            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id                      UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  period_start                  TIMESTAMPTZ NOT NULL,
  period_end                    TIMESTAMPTZ NOT NULL,
  
  -- Sizing Performance Volume
  total_recommendations         INTEGER DEFAULT 0 NOT NULL,
  total_feedback_submissions    INTEGER DEFAULT 0 NOT NULL,
  confirmed_purchases           INTEGER DEFAULT 0 NOT NULL,
  reported_returns              INTEGER DEFAULT 0 NOT NULL,
  reported_exchanges            INTEGER DEFAULT 0 NOT NULL,
  
  -- Rates & Metrics
  overall_satisfaction_rate     NUMERIC(5,2),
  observed_return_rate          NUMERIC(5,2),
  observed_exchange_rate        NUMERIC(5,2),
  
  -- Privacy & Significance
  distinct_shopper_cohort_size  INTEGER DEFAULT 0 NOT NULL,
  is_statistically_significant  BOOLEAN DEFAULT FALSE NOT NULL,
  privacy_suppressed            BOOLEAN DEFAULT FALSE NOT NULL,
  
  -- Aggregated Breakdown Payloads (No PII)
  dimensions_breakdown          JSONB DEFAULT '{}'::jsonb NOT NULL,
  return_reasons_breakdown      JSONB DEFAULT '{}'::jsonb NOT NULL,
  size_breakdown                JSONB DEFAULT '{}'::jsonb NOT NULL,
  
  created_at                    TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_brand_snapshots_brand_period 
  ON public.brand_analytics_snapshots(brand_id, period_start, period_end);

ALTER TABLE public.brand_analytics_snapshots ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Brand members can view their analytics snapshots"
  ON public.brand_analytics_snapshots
  FOR SELECT
  USING (
    public.is_brand_member(brand_id)
  );

CREATE POLICY "System admins can manage analytics snapshots"
  ON public.brand_analytics_snapshots
  FOR ALL
  USING (public.is_admin());

-- ====================================================================
-- 5. TABLE: brand_product_fit_metrics
-- Materialized product-level fit aggregations
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.brand_product_fit_metrics (
  id                            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id                      UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  product_id                    UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  period_start                  TIMESTAMPTZ NOT NULL,
  period_end                    TIMESTAMPTZ NOT NULL,
  
  recommendations_count         INTEGER DEFAULT 0 NOT NULL,
  feedback_count                INTEGER DEFAULT 0 NOT NULL,
  confirmed_purchases_count     INTEGER DEFAULT 0 NOT NULL,
  returns_count                 INTEGER DEFAULT 0 NOT NULL,
  exchanges_count               INTEGER DEFAULT 0 NOT NULL,
  
  satisfaction_rate             NUMERIC(5,2),
  return_rate                   NUMERIC(5,2),
  
  top_tight_dimension           TEXT,
  top_loose_dimension           TEXT,
  
  distinct_shopper_cohort_size  INTEGER DEFAULT 0 NOT NULL,
  privacy_suppressed            BOOLEAN DEFAULT FALSE NOT NULL,
  
  created_at                    TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(product_id, period_start, period_end)
);

CREATE INDEX IF NOT EXISTS idx_brand_prod_metrics_brand 
  ON public.brand_product_fit_metrics(brand_id, period_start);
CREATE INDEX IF NOT EXISTS idx_brand_prod_metrics_prod 
  ON public.brand_product_fit_metrics(product_id);

ALTER TABLE public.brand_product_fit_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Brand members can view their product fit metrics"
  ON public.brand_product_fit_metrics
  FOR SELECT
  USING (
    public.is_brand_member(brand_id)
  );

CREATE POLICY "System admins can manage product fit metrics"
  ON public.brand_product_fit_metrics
  FOR ALL
  USING (public.is_admin());

-- ====================================================================
-- 6. TABLE: brand_category_fit_metrics
-- Materialized category-level fit aggregations
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.brand_category_fit_metrics (
  id                            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id                      UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  category_id                   UUID NOT NULL REFERENCES public.clothing_categories(id) ON DELETE CASCADE,
  period_start                  TIMESTAMPTZ NOT NULL,
  period_end                    TIMESTAMPTZ NOT NULL,
  
  recommendations_count         INTEGER DEFAULT 0 NOT NULL,
  feedback_count                INTEGER DEFAULT 0 NOT NULL,
  confirmed_purchases_count     INTEGER DEFAULT 0 NOT NULL,
  returns_count                 INTEGER DEFAULT 0 NOT NULL,
  exchanges_count               INTEGER DEFAULT 0 NOT NULL,
  
  satisfaction_rate             NUMERIC(5,2),
  return_rate                   NUMERIC(5,2),
  
  distinct_shopper_cohort_size  INTEGER DEFAULT 0 NOT NULL,
  privacy_suppressed            BOOLEAN DEFAULT FALSE NOT NULL,
  
  created_at                    TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(brand_id, category_id, period_start, period_end)
);

CREATE INDEX IF NOT EXISTS idx_brand_cat_metrics_brand 
  ON public.brand_category_fit_metrics(brand_id, period_start);

ALTER TABLE public.brand_category_fit_metrics ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Brand members can view their category fit metrics"
  ON public.brand_category_fit_metrics
  FOR SELECT
  USING (
    public.is_brand_member(brand_id)
  );

CREATE POLICY "System admins can manage category fit metrics"
  ON public.brand_category_fit_metrics
  FOR ALL
  USING (public.is_admin());

