-- ============================================================================
-- Migration 006: Universal Product Intelligence Layer
-- Extends existing FITLY schema with reusable size-chart ingestion provenance
-- and admin evidence audit logs without duplicating existing tables.
-- ============================================================================

CREATE TABLE IF NOT EXISTS public.universal_size_chart_ingestions (
  id TEXT PRIMARY KEY,
  brand_name TEXT NOT NULL,
  category TEXT NOT NULL,
  product_domain TEXT NOT NULL CHECK (product_domain IN ('clothing', 'footwear', 'electronics', 'accessories')),
  measurement_type TEXT NOT NULL CHECK (
    measurement_type IN (
      'customer_body_measurements',
      'brand_size_chart_measurements',
      'actual_garment_measurements',
      'product_specific_garment_measurements'
    )
  ),
  units TEXT NOT NULL CHECK (units IN ('cm', 'in', 'uk', 'us', 'eu')),
  size_labels JSONB NOT NULL DEFAULT '[]'::jsonb,
  dimensions JSONB NOT NULL DEFAULT '{}'::jsonb,
  source_url TEXT,
  retrieved_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  chart_stage TEXT NOT NULL CHECK (
    chart_stage IN (
      'size_guide_url_discovered',
      'size_guide_retrieved',
      'size_guide_parsed',
      'size_chart_verified',
      'product_specific_garment_measurements_available',
      'unavailable'
    )
  ),
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (
    verification_status IN ('verified', 'unverified', 'disputed', 'rejected')
  ),
  provenance TEXT NOT NULL CHECK (
    provenance IN (
      'LIVE_MARKETPLACE_DATA',
      'OFFICIAL_BRAND_DATA',
      'AUTHORIZED_RETAILER_DATA',
      'SEEDED_DEVELOPMENT_DATA',
      'USER_PROVIDED_INFORMATION',
      'FITLY_DERIVED_CALCULATION',
      'UNAVAILABLE_INFORMATION'
    )
  ),
  approved_by TEXT,
  approved_at TIMESTAMPTZ,
  evidence_note TEXT,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW(),
  updated_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE UNIQUE INDEX IF NOT EXISTS idx_uni_chart_brand_cat_url
  ON public.universal_size_chart_ingestions (LOWER(brand_name), LOWER(category), COALESCE(source_url, ''));

CREATE INDEX IF NOT EXISTS idx_uni_chart_status
  ON public.universal_size_chart_ingestions (verification_status, chart_stage);

CREATE TABLE IF NOT EXISTS public.admin_evidence_audit_logs (
  id TEXT PRIMARY KEY,
  entity_type TEXT NOT NULL CHECK (entity_type IN ('investigation', 'official_product', 'size_chart', 'seller_auth')),
  entity_id TEXT NOT NULL,
  action TEXT NOT NULL CHECK (action IN ('approved', 'rejected', 'flagged_conflict', 'updated')),
  admin_user_id TEXT NOT NULL,
  evidence_summary TEXT NOT NULL,
  created_at TIMESTAMPTZ NOT NULL DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_admin_audit_entity
  ON public.admin_evidence_audit_logs (entity_type, entity_id, created_at DESC);
