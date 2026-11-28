-- ==============================================================================
-- FITLY MIGRATION 005: PRICE INTELLIGENCE & GRANULAR EVIDENCE PROVENANCE
-- Adds official MRP/price fields to official_brand_products and
-- creates investigation_evidence_records for field-level provenance tracking.
-- ==============================================================================

ALTER TABLE public.official_brand_products
  ADD COLUMN IF NOT EXISTS official_mrp_inr NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS official_current_price_inr NUMERIC(10,2),
  ADD COLUMN IF NOT EXISTS official_promotional_price_inr NUMERIC(10,2);

CREATE TABLE IF NOT EXISTS public.investigation_evidence_records (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  investigation_id UUID NOT NULL REFERENCES public.authenticity_investigations(id) ON DELETE CASCADE,
  evidence_type TEXT NOT NULL,
  field_name TEXT NOT NULL,
  observed_value TEXT,
  source_type TEXT NOT NULL CHECK (source_type IN (
    'marketplace_provided',
    'official_brand',
    'authorized_retailer',
    'seller_provided',
    'user_entered',
    'fitly_derived',
    'admin_verified'
  )),
  source_url TEXT,
  provider TEXT NOT NULL,
  retrieval_timestamp TIMESTAMPTZ DEFAULT now() NOT NULL,
  verification_status TEXT NOT NULL DEFAULT 'unverified' CHECK (verification_status IN ('verified', 'unverified', 'disputed')),
  confidence TEXT NOT NULL DEFAULT 'moderate',
  reviewer_status TEXT NOT NULL DEFAULT 'none' CHECK (reviewer_status IN ('none', 'pending_review', 'verified', 'rejected')),
  freshness_note TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_inv_evidence_inv_id ON public.investigation_evidence_records(investigation_id);

