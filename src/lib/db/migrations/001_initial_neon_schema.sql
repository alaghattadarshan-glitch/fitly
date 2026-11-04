-- ==============================================================================
-- FITLY CONSOLIDATED NEON POSTGRESQL PRODUCTION SCHEMA MIGRATION
-- Migration: 001_initial_neon_schema.sql
-- Revision: 2.0.0 (Stage 12.6 Acceptance Audit & Canonical Reconciliation)
-- Full 27-table Supabase parity + Clerk Authentication + Compatibility Aliases
-- ==============================================================================

-- 1. Enable Cryptographic & UUID Extensions
CREATE EXTENSION IF NOT EXISTS "pgcrypto";
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 2. Timestamp Trigger Function
CREATE OR REPLACE FUNCTION public.handle_updated_at()
RETURNS TRIGGER AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$ LANGUAGE plpgsql;

-- ==============================================================================
-- 3. USER PROFILES & CLERK IDENTITY MAPPING (Table 1: profiles)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  clerk_user_id TEXT UNIQUE,
  email TEXT,
  full_name TEXT,
  avatar_url TEXT,
  role TEXT NOT NULL DEFAULT 'shopper' CHECK (role IN ('shopper', 'brand_member', 'admin')),
  gender_preference TEXT CHECK (gender_preference IN ('menswear', 'womenswear', 'unisex', 'all') OR gender_preference IS NULL),
  country TEXT,
  measurement_unit TEXT DEFAULT 'cm' CHECK (measurement_unit IN ('cm', 'in')),
  shopping_preferences TEXT[] DEFAULT '{}',
  fit_preferences TEXT[] DEFAULT '{}',
  onboarding_completed BOOLEAN DEFAULT FALSE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_profiles_clerk_id ON public.profiles (clerk_user_id);
CREATE INDEX IF NOT EXISTS idx_profiles_email ON public.profiles (email);
CREATE INDEX IF NOT EXISTS idx_profiles_role ON public.profiles (role);

CREATE OR REPLACE TRIGGER trg_profiles_updated_at
BEFORE UPDATE ON public.profiles
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

-- ==============================================================================
-- 4. USER ROLES & PERMISSIONS (Table 2: user_roles)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'editor', 'user')),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

-- Helper function: is_admin
CREATE OR REPLACE FUNCTION public.is_admin(user_uuid UUID)
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = user_uuid AND role = 'admin'
  ) OR EXISTS (
    SELECT 1 FROM public.profiles
    WHERE id = user_uuid AND role = 'admin'
  );
$$;

-- ==============================================================================
-- 5. BODY MEASUREMENTS & HISTORY (Tables 3 & 4: body_measurements, body_measurement_history)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.body_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  height_cm NUMERIC(5,2),
  chest_cm NUMERIC(5,2),
  waist_cm NUMERIC(5,2),
  hips_cm NUMERIC(5,2),
  shoulder_width_cm NUMERIC(5,2),
  neck_cm NUMERIC(5,2),
  upper_arm_cm NUMERIC(5,2),
  sleeve_length_cm NUMERIC(5,2),
  inseam_cm NUMERIC(5,2),
  thigh_cm NUMERIC(5,2),
  outseam_cm NUMERIC(5,2),
  weight_kg NUMERIC(5,2),
  measurement_unit TEXT NOT NULL DEFAULT 'cm' CHECK (measurement_unit IN ('cm', 'in')),
  measurement_method TEXT NOT NULL DEFAULT 'manual' CHECK (measurement_method IN ('manual', 'garment_ref', 'assisted')),
  measurement_confidence TEXT NOT NULL DEFAULT 'unrated' CHECK (measurement_confidence IN ('unrated', 'verified', 'provisional')),
  measurement_metadata JSONB DEFAULT '{}'::jsonb,
  scanner_version TEXT,
  last_scan_at TIMESTAMPTZ,
  measured_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_body_measurements_user ON public.body_measurements(user_id);

CREATE OR REPLACE TRIGGER trg_body_measurements_updated_at
BEFORE UPDATE ON public.body_measurements
FOR EACH ROW EXECUTE FUNCTION public.handle_updated_at();

CREATE TABLE IF NOT EXISTS public.body_measurement_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  height_cm NUMERIC(5,2),
  chest_cm NUMERIC(5,2),
  waist_cm NUMERIC(5,2),
  hips_cm NUMERIC(5,2),
  shoulder_width_cm NUMERIC(5,2),
  neck_cm NUMERIC(5,2),
  upper_arm_cm NUMERIC(5,2),
  sleeve_length_cm NUMERIC(5,2),
  inseam_cm NUMERIC(5,2),
  thigh_cm NUMERIC(5,2),
  outseam_cm NUMERIC(5,2),
  weight_kg NUMERIC(5,2),
  measurement_unit TEXT,
  measurement_method TEXT,
  measurement_confidence TEXT,
  measurement_metadata JSONB DEFAULT '{}'::jsonb,
  scanner_version TEXT,
  snapshot JSONB,
  change_reason TEXT,
  measured_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_measurement_history_user ON public.body_measurement_history(user_id);

-- Scanner measurements table (Supplementary client-side CV audit)
CREATE TABLE IF NOT EXISTS public.scanner_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  landmarks JSONB NOT NULL,
  quality_score NUMERIC(4,2),
  scanner_version TEXT NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_scanner_measurements_user ON public.scanner_measurements(user_id);

-- ==============================================================================
-- 6. BRANDS, CATEGORIES, DATA SOURCES & CATALOG (Tables 5, 6, 7, 8, 9, 10)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  logo_url TEXT,
  website_url TEXT,
  country_of_origin TEXT,
  description TEXT,
  sizing_system TEXT DEFAULT 'standard',
  sizing_notes TEXT,
  is_verified BOOLEAN DEFAULT true,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_brands_slug ON public.brands(slug);
CREATE INDEX IF NOT EXISTS idx_brands_active ON public.brands(is_active);

CREATE TABLE IF NOT EXISTS public.clothing_categories (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  parent_category_id UUID REFERENCES public.clothing_categories(id) ON DELETE SET NULL,
  description TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_categories_slug ON public.clothing_categories(slug);
CREATE INDEX IF NOT EXISTS idx_categories_parent ON public.clothing_categories(parent_category_id);

CREATE TABLE IF NOT EXISTS public.sizing_data_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE,
  source_type TEXT NOT NULL,
  source_url TEXT,
  source_name TEXT NOT NULL,
  notes TEXT,
  last_verified_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE RESTRICT,
  category_id UUID REFERENCES public.clothing_categories(id) ON DELETE RESTRICT,
  name TEXT,
  product_name TEXT,
  sku TEXT,
  product_code TEXT,
  slug TEXT,
  product_slug TEXT,
  category TEXT,
  gender TEXT,
  gender_category TEXT CHECK (gender_category IN ('menswear', 'womenswear', 'unisex') OR gender_category IS NULL),
  fit_type TEXT,
  fabric_composition JSONB DEFAULT '{}'::jsonb NOT NULL,
  stretch_level TEXT,
  product_description TEXT,
  sizing_notes TEXT,
  data_source TEXT,
  url TEXT,
  product_url TEXT,
  image_url TEXT,
  product_image_url TEXT,
  verification_status TEXT DEFAULT 'unverified' NOT NULL,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_category_id ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(is_active);

CREATE TABLE IF NOT EXISTS public.garment_sizes (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  size_label TEXT NOT NULL,
  size_system TEXT DEFAULT 'Standard',
  sort_order INTEGER DEFAULT 0 NOT NULL,
  is_available BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_garment_sizes_product ON public.garment_sizes(product_id);

CREATE TABLE IF NOT EXISTS public.garment_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  garment_size_id UUID REFERENCES public.garment_sizes(id) ON DELETE CASCADE,
  size_label TEXT,
  chest_cm NUMERIC(5,2),
  waist_cm NUMERIC(5,2),
  hip_cm NUMERIC(5,2),
  hips_cm NUMERIC(5,2),
  shoulder_width_cm NUMERIC(5,2),
  length_cm NUMERIC(5,2),
  garment_length_cm NUMERIC(5,2),
  sleeve_length_cm NUMERIC(5,2),
  inseam_cm NUMERIC(5,2),
  thigh_cm NUMERIC(5,2),
  rise_cm NUMERIC(5,2),
  neck_cm NUMERIC(5,2),
  measurement_type TEXT DEFAULT 'garment_circumference',
  measurement_notes TEXT,
  measurements JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_garment_measurements_product ON public.garment_measurements(product_id);
CREATE INDEX IF NOT EXISTS idx_garment_measurements_size ON public.garment_measurements(garment_size_id);

-- Legacy size_charts table for compatibility with Stage 5 flat charts
CREATE TABLE IF NOT EXISTS public.size_charts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  category TEXT NOT NULL,
  gender TEXT NOT NULL,
  size_label TEXT NOT NULL,
  min_chest NUMERIC(5,2),
  max_chest NUMERIC(5,2),
  min_waist NUMERIC(5,2),
  max_waist NUMERIC(5,2),
  min_hips NUMERIC(5,2),
  max_hips NUMERIC(5,2),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ==============================================================================
-- 7. FIT RECOMMENDATIONS & PRODUCT LINK INTELLIGENCE (Tables 11, 12)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.fit_recommendations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  recommended_size TEXT NOT NULL,
  confidence_score NUMERIC(5,2) NOT NULL,
  fit_type TEXT NOT NULL,
  dimension_breakdown JSONB NOT NULL,
  alternative_sizes JSONB DEFAULT '[]'::jsonb,
  recommendation_metadata JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_fit_recommendations_user ON public.fit_recommendations(user_id);
CREATE INDEX IF NOT EXISTS idx_fit_recommendations_product ON public.fit_recommendations(product_id);

-- RPC: create_fit_recommendation
CREATE OR REPLACE FUNCTION public.create_fit_recommendation(
  p_user_id UUID,
  p_product_id UUID,
  p_recommended_size TEXT,
  p_confidence_score NUMERIC,
  p_fit_type TEXT,
  p_dimension_breakdown JSONB,
  p_alternative_sizes JSONB DEFAULT '[]'::jsonb,
  p_recommendation_metadata JSONB DEFAULT '{}'::jsonb
)
RETURNS public.fit_recommendations
LANGUAGE plpgsql
AS $$
DECLARE
  v_result public.fit_recommendations;
BEGIN
  INSERT INTO public.fit_recommendations (
    user_id, product_id, recommended_size, confidence_score, fit_type,
    dimension_breakdown, alternative_sizes, recommendation_metadata
  ) VALUES (
    p_user_id, p_product_id, p_recommended_size, p_confidence_score, p_fit_type,
    p_dimension_breakdown, p_alternative_sizes, p_recommendation_metadata
  )
  RETURNING * INTO v_result;
  RETURN v_result;
END;
$$;

CREATE TABLE IF NOT EXISTS public.product_link_analyses (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  url TEXT NOT NULL,
  url_hash TEXT NOT NULL,
  brand_name TEXT,
  product_name TEXT,
  status TEXT NOT NULL CHECK (status IN ('success', 'partial', 'unsupported', 'error')),
  extracted_data JSONB,
  error_message TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_product_links_user ON public.product_link_analyses(user_id);
CREATE INDEX IF NOT EXISTS idx_product_links_hash ON public.product_link_analyses(url_hash);

-- RPC: create_product_link_analysis
CREATE OR REPLACE FUNCTION public.create_product_link_analysis(
  p_user_id UUID,
  p_url TEXT,
  p_url_hash TEXT,
  p_brand_name TEXT,
  p_product_name TEXT,
  p_status TEXT,
  p_extracted_data JSONB,
  p_error_message TEXT
)
RETURNS public.product_link_analyses
LANGUAGE plpgsql
AS $$
DECLARE
  v_res public.product_link_analyses;
BEGIN
  INSERT INTO public.product_link_analyses (
    user_id, url, url_hash, brand_name, product_name, status, extracted_data, error_message
  ) VALUES (
    p_user_id, p_url, p_url_hash, p_brand_name, p_product_name, p_status, p_extracted_data, p_error_message
  )
  RETURNING * INTO v_res;
  RETURN v_res;
END;
$$;

-- ==============================================================================
-- 8. FIT PERSONALIZATION, PREFERENCES & FEEDBACK (Tables 13, 14, 15)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.user_fit_preferences (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  preferred_fit TEXT DEFAULT 'standard',
  category_preferences JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.fit_feedback (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  recommendation_id UUID REFERENCES public.fit_recommendations(id) ON DELETE SET NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  purchased_size TEXT NOT NULL,
  fit_satisfaction TEXT NOT NULL CHECK (fit_satisfaction IN ('perfect', 'slightly_tight', 'slightly_loose', 'too_tight', 'too_loose')),
  overall_fit TEXT NOT NULL CHECK (overall_fit IN ('runs_small', 'true_to_size', 'runs_large')),
  dimension_feedback JSONB DEFAULT '{}'::jsonb,
  purchase_outcome TEXT DEFAULT 'kept' CHECK (purchase_outcome IN ('kept', 'returned', 'exchanged', 'gifted')),
  return_reason TEXT,
  feedback_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_fit_feedback_user ON public.fit_feedback(user_id);
CREATE INDEX IF NOT EXISTS idx_fit_feedback_product ON public.fit_feedback(product_id);

CREATE TABLE IF NOT EXISTS public.fit_prediction_adjustments (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  clothing_category_id UUID REFERENCES public.clothing_categories(id) ON DELETE CASCADE,
  category TEXT,
  chest_adjustment_cm NUMERIC(4,2) DEFAULT 0,
  waist_adjustment_cm NUMERIC(4,2) DEFAULT 0,
  hip_adjustment_cm NUMERIC(4,2) DEFAULT 0,
  hips_adjustment_cm NUMERIC(4,2) DEFAULT 0,
  confidence_level TEXT DEFAULT 'insufficient',
  confidence TEXT DEFAULT 'insufficient',
  sample_size INT DEFAULT 1,
  last_calculated_at TIMESTAMPTZ DEFAULT now(),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE (user_id, category)
);

CREATE INDEX IF NOT EXISTS idx_fit_adjustments_user ON public.fit_prediction_adjustments(user_id);

-- Backward-compatible alias for fit_prediction_adjustments
CREATE OR REPLACE VIEW public.fit_adjustments AS 
  SELECT * FROM public.fit_prediction_adjustments;

-- Supplementary learning and profile tables
CREATE TABLE IF NOT EXISTS public.fit_learning_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  feedback_id UUID REFERENCES public.fit_feedback(id) ON DELETE CASCADE,
  delta JSONB NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.customer_fit_profiles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE UNIQUE,
  overall_confidence TEXT NOT NULL DEFAULT 'insufficient',
  adjustments JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ==============================================================================
-- 9. BRAND ACCOUNTS & ANALYTICS (Tables 16, 17, 18, 19, 20)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.brand_accounts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE UNIQUE,
  account_name TEXT NOT NULL,
  account_status TEXT NOT NULL DEFAULT 'active' CHECK (account_status IN ('active', 'pending', 'suspended', 'archived')),
  subscription_tier TEXT NOT NULL DEFAULT 'enterprise' CHECK (subscription_tier IN ('starter', 'growth', 'enterprise')),
  settings JSONB DEFAULT '{}'::jsonb NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.brand_members (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_account_id UUID NOT NULL REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  member_role TEXT NOT NULL CHECK (member_role IN ('owner', 'admin', 'analyst', 'viewer')),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(brand_account_id, user_id)
);

CREATE INDEX IF NOT EXISTS idx_brand_members_account ON public.brand_members(brand_account_id);
CREATE INDEX IF NOT EXISTS idx_brand_members_user ON public.brand_members(user_id);

CREATE OR REPLACE FUNCTION public.is_brand_member(
  brand_uuid UUID,
  required_roles TEXT[] DEFAULT NULL,
  user_uuid UUID DEFAULT NULL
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
      AND bm.user_id = user_uuid
      AND ba.account_status = 'active'
      AND (
        required_roles IS NULL 
        OR bm.member_role = ANY(required_roles)
      )
  ) OR public.is_admin(user_uuid);
$$;

CREATE OR REPLACE FUNCTION public.is_brand_account_member(
  account_uuid UUID,
  required_roles TEXT[] DEFAULT NULL,
  user_uuid UUID DEFAULT NULL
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
    WHERE ba.id = account_uuid
      AND bm.user_id = user_uuid
      AND ba.account_status = 'active'
      AND (
        required_roles IS NULL 
        OR bm.member_role = ANY(required_roles)
      )
  ) OR public.is_admin(user_uuid);
$$;

CREATE TABLE IF NOT EXISTS public.brand_analytics_snapshots (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_account_id UUID NOT NULL REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  snapshot_date DATE NOT NULL,
  time_range TEXT NOT NULL CHECK (time_range IN ('7d', '30d', '90d', 'all')),
  total_recommendations INTEGER DEFAULT 0 NOT NULL,
  confirmed_purchases INTEGER DEFAULT 0 NOT NULL,
  fit_satisfaction_rate NUMERIC(5,2),
  return_rate NUMERIC(5,2),
  exchange_rate NUMERIC(5,2),
  fit_related_return_rate NUMERIC(5,2),
  returns_taxonomy_distribution JSONB DEFAULT '{}'::jsonb NOT NULL,
  fit_dimension_complaints JSONB DEFAULT '{}'::jsonb NOT NULL,
  metrics_payload JSONB DEFAULT '{}'::jsonb NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(brand_account_id, snapshot_date, time_range)
);

CREATE TABLE IF NOT EXISTS public.brand_product_fit_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_account_id UUID NOT NULL REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  product_id UUID NOT NULL REFERENCES public.products(id) ON DELETE CASCADE,
  time_range TEXT NOT NULL,
  recommendation_count INTEGER DEFAULT 0 NOT NULL,
  purchase_count INTEGER DEFAULT 0 NOT NULL,
  return_count INTEGER DEFAULT 0 NOT NULL,
  satisfaction_score NUMERIC(5,2),
  fit_signals JSONB DEFAULT '{}'::jsonb NOT NULL,
  calculated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(brand_account_id, product_id, time_range)
);

CREATE TABLE IF NOT EXISTS public.brand_category_fit_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_account_id UUID NOT NULL REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  category_id UUID NOT NULL REFERENCES public.clothing_categories(id) ON DELETE CASCADE,
  time_range TEXT NOT NULL,
  recommendation_count INTEGER DEFAULT 0 NOT NULL,
  purchase_count INTEGER DEFAULT 0 NOT NULL,
  return_count INTEGER DEFAULT 0 NOT NULL,
  satisfaction_score NUMERIC(5,2),
  fit_signals JSONB DEFAULT '{}'::jsonb NOT NULL,
  calculated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(brand_account_id, category_id, time_range)
);

-- Supplementary brand views/tables
CREATE TABLE IF NOT EXISTS public.brand_return_metrics (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  metric_date DATE NOT NULL,
  total_purchases INT DEFAULT 0,
  fit_returns INT DEFAULT 0,
  fit_exchanges INT DEFAULT 0,
  return_rate NUMERIC(5,2) DEFAULT 0,
  complaint_breakdown JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.brand_fit_alerts (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  alert_type TEXT NOT NULL,
  severity TEXT NOT NULL CHECK (severity IN ('low', 'medium', 'high', 'critical')),
  title TEXT NOT NULL,
  description TEXT NOT NULL,
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.brand_sizing_insights (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE CASCADE,
  insight_type TEXT NOT NULL,
  title TEXT NOT NULL,
  summary TEXT NOT NULL,
  actionable_recommendation TEXT NOT NULL,
  supporting_data JSONB DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ==============================================================================
-- 10. ENTERPRISE INTEGRATIONS & WEBHOOKS (Tables 21, 22, 23, 24, 25)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.partner_api_keys (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_account_id UUID NOT NULL REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  name TEXT NOT NULL,
  key_prefix TEXT UNIQUE NOT NULL,
  key_hash TEXT NOT NULL,
  environment TEXT NOT NULL DEFAULT 'production' CHECK (environment IN ('production', 'sandbox', 'test')),
  scopes TEXT[] NOT NULL DEFAULT ARRAY['recommend:read', 'catalog:read', 'events:write'],
  is_active BOOLEAN DEFAULT true,
  rate_limit_rpm INT DEFAULT 600,
  last_used_at TIMESTAMPTZ,
  expires_at TIMESTAMPTZ,
  created_by UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  revoked_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_partner_api_keys_account ON public.partner_api_keys(brand_account_id);
CREATE INDEX IF NOT EXISTS idx_partner_api_keys_lookup ON public.partner_api_keys(key_prefix, key_hash);

-- RPC: verify_partner_api_key
CREATE OR REPLACE FUNCTION public.verify_partner_api_key(
  lookup_prefix TEXT,
  computed_hash TEXT,
  required_scope TEXT DEFAULT NULL
)
RETURNS TABLE (
  key_id UUID,
  brand_account_id UUID,
  environment TEXT,
  scopes TEXT[],
  is_valid BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  SELECT 
    k.id,
    k.brand_account_id,
    k.environment,
    k.scopes,
    (
      k.is_active = true 
      AND (k.expires_at IS NULL OR k.expires_at > now())
      AND k.revoked_at IS NULL
      AND (required_scope IS NULL OR required_scope = ANY(k.scopes) OR '*' = ANY(k.scopes))
    ) AS is_valid
  FROM public.partner_api_keys k
  WHERE k.key_prefix = lookup_prefix 
    AND k.key_hash = computed_hash;
END;
$$;

CREATE TABLE IF NOT EXISTS public.integration_connections (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_account_id UUID REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE,
  platform TEXT NOT NULL CHECK (platform IN ('shopify', 'magento', 'custom')),
  shop_domain TEXT NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('active', 'pending', 'error', 'disconnected')),
  credentials_encrypted JSONB DEFAULT '{}'::jsonb,
  access_token_encrypted TEXT,
  webhook_secret_encrypted TEXT,
  settings JSONB DEFAULT '{}'::jsonb NOT NULL,
  metadata JSONB DEFAULT '{}'::jsonb,
  last_synced_at TIMESTAMPTZ,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(shop_domain)
);

CREATE INDEX IF NOT EXISTS idx_integration_connections_domain ON public.integration_connections(shop_domain);

-- Compatibility alias for retailer_integrations
CREATE OR REPLACE VIEW public.retailer_integrations AS
  SELECT * FROM public.integration_connections;

CREATE TABLE IF NOT EXISTS public.integration_events (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id UUID REFERENCES public.integration_connections(id) ON DELETE CASCADE,
  integration_id UUID REFERENCES public.integration_connections(id) ON DELETE CASCADE,
  idempotency_key TEXT UNIQUE NOT NULL,
  event_type TEXT NOT NULL,
  payload JSONB NOT NULL,
  status TEXT NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'processed', 'failed', 'dead_letter')),
  attempts INT DEFAULT 0,
  last_error TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  processed_at TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_integration_events_status ON public.integration_events(status);
CREATE INDEX IF NOT EXISTS idx_integration_events_idempotency ON public.integration_events(idempotency_key);

CREATE TABLE IF NOT EXISTS public.integration_sync_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id UUID NOT NULL REFERENCES public.integration_connections(id) ON DELETE CASCADE,
  sync_type TEXT NOT NULL CHECK (sync_type IN ('catalog', 'inventory', 'orders', 'returns')),
  status TEXT NOT NULL CHECK (status IN ('running', 'completed', 'failed', 'partial')),
  items_processed INTEGER DEFAULT 0 NOT NULL,
  items_failed INTEGER DEFAULT 0 NOT NULL,
  details JSONB DEFAULT '{}'::jsonb NOT NULL,
  started_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  completed_at TIMESTAMPTZ
);

CREATE TABLE IF NOT EXISTS public.integration_event_failures (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id UUID NOT NULL REFERENCES public.integration_events(id) ON DELETE CASCADE,
  error_message TEXT NOT NULL,
  stack_trace TEXT,
  attempt_number INTEGER NOT NULL,
  failed_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS public.webhook_subscriptions (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID REFERENCES public.brands(id) ON DELETE CASCADE,
  target_url TEXT NOT NULL,
  secret TEXT NOT NULL,
  events TEXT[] NOT NULL,
  is_active BOOLEAN DEFAULT true,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- ==============================================================================
-- 11. PRIVACY, AUDIT & GDPR DELETION (Tables 26, 27)
-- ==============================================================================
CREATE TABLE IF NOT EXISTS public.privacy_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action_type TEXT NOT NULL,
  details JSONB DEFAULT '{}'::jsonb,
  ip_address TEXT,
  user_agent TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_privacy_logs_user ON public.privacy_audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_privacy_logs_created ON public.privacy_audit_logs(created_at);

-- Compatibility alias for privacy_audit_ledger
CREATE OR REPLACE VIEW public.privacy_audit_ledger AS
  SELECT * FROM public.privacy_audit_logs;

CREATE TABLE IF NOT EXISTS public.customer_deletion_requests (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  confirmation_text TEXT NOT NULL,
  status TEXT DEFAULT 'completed' NOT NULL,
  requested_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  completed_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

-- RPC: anonymize_and_delete_user_data (GDPR Right-to-be-Forgotten)
CREATE OR REPLACE FUNCTION public.anonymize_and_delete_user_data(target_user_id UUID)
RETURNS JSONB
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_feedback_count INT;
  v_measurements_count INT;
BEGIN
  -- 1. Count records being processed
  SELECT COUNT(*) INTO v_measurements_count FROM public.body_measurements WHERE user_id = target_user_id;
  SELECT COUNT(*) INTO v_feedback_count FROM public.fit_feedback WHERE user_id = target_user_id;

  -- 2. Delete private biometric silhouettes and measurement revisions
  DELETE FROM public.body_measurement_history WHERE user_id = target_user_id;
  DELETE FROM public.body_measurements WHERE user_id = target_user_id;
  DELETE FROM public.scanner_measurements WHERE user_id = target_user_id;

  -- 3. Delete personal sizing preferences and ease calibrations
  DELETE FROM public.user_fit_preferences WHERE user_id = target_user_id;
  DELETE FROM public.fit_prediction_adjustments WHERE user_id = target_user_id;
  DELETE FROM public.fit_learning_events WHERE user_id = target_user_id;
  DELETE FROM public.customer_fit_profiles WHERE user_id = target_user_id;
  DELETE FROM public.fit_recommendations WHERE user_id = target_user_id;
  DELETE FROM public.product_link_analyses WHERE user_id = target_user_id;

  -- 4. De-identify fit feedback (preserve aggregate return metrics without personal identity)
  UPDATE public.fit_feedback 
  SET user_id = NULL, feedback_notes = '[DELETED_USER_FEEDBACK]'
  WHERE user_id = target_user_id;

  -- 5. Delete profile record
  DELETE FROM public.profiles WHERE id = target_user_id;

  -- 6. Log immutable privacy ledger entry
  INSERT INTO public.privacy_audit_logs (user_id, action_type, details)
  VALUES (
    NULL,
    'account_erasure',
    jsonb_build_object(
      'target_user_id', target_user_id,
      'measurements_purged', v_measurements_count,
      'feedback_anonymized', v_feedback_count,
      'purged_at', now()
    )
  );

  RETURN jsonb_build_object(
    'success', true,
    'user_id', target_user_id,
    'measurements_purged', v_measurements_count,
    'feedback_anonymized', v_feedback_count
  );
END;
$$;
