-- ==============================================================================
-- FITLY MIGRATION 004: FITLY AUTHENTICITY INTELLIGENCE
-- Stores official brand catalogues, authorized seller directories,
-- product authenticity investigations, physical verification uploads, and audit logs.
-- ==============================================================================

-- 1. Official Brand Product Catalogue Records
CREATE TABLE IF NOT EXISTS public.official_brand_products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name TEXT NOT NULL,
  product_name TEXT NOT NULL,
  category TEXT NOT NULL,
  product_domain TEXT NOT NULL DEFAULT 'clothing' CHECK (product_domain IN ('footwear', 'clothing', 'electronics', 'accessories')),
  model_number TEXT,
  article_number TEXT,
  manufacturer_sku TEXT,
  colourway TEXT,
  specifications JSONB NOT NULL DEFAULT '{}'::jsonb,
  official_url TEXT,
  official_image_url TEXT,
  verification_status TEXT NOT NULL DEFAULT 'verified' CHECK (verification_status IN ('verified', 'unverified', 'disputed')),
  source_name TEXT NOT NULL,
  last_verified_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_official_products_brand ON public.official_brand_products(LOWER(brand_name));
CREATE INDEX IF NOT EXISTS idx_official_products_article ON public.official_brand_products(LOWER(article_number));
CREATE INDEX IF NOT EXISTS idx_official_products_model ON public.official_brand_products(LOWER(model_number));

-- 2. Brand-Authorized Seller / Distributor Directory
CREATE TABLE IF NOT EXISTS public.authorized_sellers (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_name TEXT NOT NULL,
  seller_name TEXT NOT NULL,
  marketplace TEXT,
  gstin TEXT,
  authorization_source_url TEXT,
  verification_status TEXT NOT NULL DEFAULT 'verified' CHECK (verification_status IN ('verified', 'unverified', 'disputed')),
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_authorized_sellers_brand ON public.authorized_sellers(LOWER(brand_name));
CREATE INDEX IF NOT EXISTS idx_authorized_sellers_name ON public.authorized_sellers(LOWER(seller_name));

-- 3. Authenticity Investigations & Reports
CREATE TABLE IF NOT EXISTS public.authenticity_investigations (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  listing_url TEXT NOT NULL,
  marketplace TEXT NOT NULL,
  brand_name TEXT,
  product_title TEXT,
  seller_name TEXT,
  article_number TEXT,
  model_number TEXT,
  listing_data JSONB NOT NULL DEFAULT '{}'::jsonb,
  official_match JSONB,
  seller_verification JSONB NOT NULL DEFAULT '{}'::jsonb,
  evidence_items JSONB NOT NULL DEFAULT '[]'::jsonb,
  internal_evidence_score INTEGER NOT NULL DEFAULT 0,
  assessment_outcome TEXT NOT NULL CHECK (assessment_outcome IN (
    'STRONG_SUPPORTING_EVIDENCE',
    'PARTIAL_SUPPORTING_EVIDENCE',
    'INSUFFICIENT_EVIDENCE',
    'POTENTIAL_RISK_INDICATORS',
    'STRONG_COUNTERFEIT_INDICATORS'
  )),
  admin_review_status TEXT NOT NULL DEFAULT 'none' CHECK (admin_review_status IN ('none', 'pending_review', 'verified', 'disputed')),
  admin_review_notes TEXT,
  report_payload JSONB NOT NULL DEFAULT '{}'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_auth_investigations_user ON public.authenticity_investigations(user_id);
CREATE INDEX IF NOT EXISTS idx_auth_investigations_outcome ON public.authenticity_investigations(assessment_outcome);

-- 4. Second-Stage Physical Verification Uploads (Strictly User-Isolated)
CREATE TABLE IF NOT EXISTS public.physical_verification_uploads (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  investigation_id UUID NOT NULL REFERENCES public.authenticity_investigations(id) ON DELETE CASCADE,
  user_id UUID NOT NULL REFERENCES public.profiles(id) ON DELETE CASCADE,
  upload_type TEXT NOT NULL CHECK (upload_type IN (
    'product_photo',
    'shoe_box',
    'article_label',
    'size_label',
    'tag',
    'invoice',
    'warranty_card',
    'packaging'
  )),
  raw_ocr_text TEXT,
  corrected_ocr_text TEXT,
  extracted_article_number TEXT,
  extracted_model_number TEXT,
  mismatch_flags JSONB NOT NULL DEFAULT '[]'::jsonb,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_physical_uploads_user ON public.physical_verification_uploads(user_id);
CREATE INDEX IF NOT EXISTS idx_physical_uploads_inv ON public.physical_verification_uploads(investigation_id);

-- 5. Admin Authenticity Audit Logs
CREATE TABLE IF NOT EXISTS public.authenticity_audit_logs (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  target_type TEXT NOT NULL,
  target_id TEXT NOT NULL,
  actor_user_id UUID REFERENCES public.profiles(id) ON DELETE SET NULL,
  action TEXT NOT NULL,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);
