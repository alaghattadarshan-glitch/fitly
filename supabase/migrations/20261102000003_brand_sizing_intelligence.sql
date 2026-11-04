-- ====================================================================
-- STAGE 5: BRAND SIZING INTELLIGENCE DATABASE
-- Tables: user_roles, brands, clothing_categories, products,
--         garment_sizes, garment_measurements, sizing_data_sources
-- ====================================================================

-- 1. SECURE ROLE-BASED ACCESS CONTROL (user_roles)
CREATE TABLE IF NOT EXISTS public.user_roles (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID NOT NULL REFERENCES auth.users(id) ON DELETE CASCADE,
  role TEXT NOT NULL CHECK (role IN ('admin', 'editor', 'user')),
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE (user_id, role)
);

CREATE INDEX IF NOT EXISTS idx_user_roles_user_id ON public.user_roles(user_id);
CREATE INDEX IF NOT EXISTS idx_user_roles_role ON public.user_roles(role);

ALTER TABLE public.user_roles ENABLE ROW LEVEL SECURITY;

-- Security definer function to check if the active user has admin privileges
CREATE OR REPLACE FUNCTION public.is_admin(user_uuid UUID DEFAULT auth.uid())
RETURNS BOOLEAN
LANGUAGE sql
SECURITY DEFINER
SET search_path = public
STABLE
AS $$
  SELECT EXISTS (
    SELECT 1 FROM public.user_roles
    WHERE user_id = COALESCE(user_uuid, auth.uid())
      AND role = 'admin'
  );
$$;

-- RLS for user_roles
CREATE POLICY "Users can read their own roles"
  ON public.user_roles
  FOR SELECT
  USING (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "Only admins can insert or modify roles"
  ON public.user_roles
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());


-- 2. BRANDS TABLE
CREATE TABLE IF NOT EXISTS public.brands (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  name TEXT NOT NULL,
  slug TEXT UNIQUE NOT NULL,
  website_url TEXT,
  logo_url TEXT,
  country_of_origin TEXT,
  description TEXT,
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_brands_slug ON public.brands(slug);
CREATE INDEX IF NOT EXISTS idx_brands_active ON public.brands(is_active);

ALTER TABLE public.brands ENABLE ROW LEVEL SECURITY;

-- Public can view active brands
CREATE POLICY "Public can view active brands"
  ON public.brands
  FOR SELECT
  USING (is_active = TRUE OR public.is_admin());

-- Admins have full access to brands
CREATE POLICY "Admins can manage brands"
  ON public.brands
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());


-- 3. CLOTHING CATEGORIES TABLE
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

ALTER TABLE public.clothing_categories ENABLE ROW LEVEL SECURITY;

-- Public can view all clothing categories
CREATE POLICY "Public can view clothing categories"
  ON public.clothing_categories
  FOR SELECT
  USING (TRUE);

-- Admins can manage clothing categories
CREATE POLICY "Admins can manage clothing categories"
  ON public.clothing_categories
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());


-- 4. PRODUCTS TABLE
CREATE TABLE IF NOT EXISTS public.products (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_id UUID NOT NULL REFERENCES public.brands(id) ON DELETE RESTRICT,
  category_id UUID NOT NULL REFERENCES public.clothing_categories(id) ON DELETE RESTRICT,
  product_name TEXT NOT NULL,
  product_slug TEXT,
  product_url TEXT,
  product_image_url TEXT,
  product_code TEXT,
  gender_category TEXT CHECK (gender_category IN ('menswear', 'womenswear', 'unisex')),
  fit_type TEXT CHECK (fit_type IN ('Slim', 'Regular', 'Relaxed', 'Oversized', 'Athletic', 'Tailored')),
  fabric_composition JSONB DEFAULT '{}'::jsonb NOT NULL,
  stretch_level TEXT CHECK (stretch_level IN ('None', 'Low', 'Medium', 'High')),
  product_description TEXT,
  data_source TEXT,
  verification_status TEXT DEFAULT 'unverified' NOT NULL
    CHECK (verification_status IN ('verified', 'unverified', 'pending_review', 'rejected')),
  is_active BOOLEAN DEFAULT TRUE NOT NULL,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_products_brand ON public.products(brand_id);
CREATE INDEX IF NOT EXISTS idx_products_category ON public.products(category_id);
CREATE INDEX IF NOT EXISTS idx_products_verification ON public.products(verification_status);
CREATE INDEX IF NOT EXISTS idx_products_active ON public.products(is_active);

ALTER TABLE public.products ENABLE ROW LEVEL SECURITY;

-- Public can only view active verified products (or unverified in admin preview)
CREATE POLICY "Public can view verified active products"
  ON public.products
  FOR SELECT
  USING ((is_active = TRUE AND verification_status = 'verified') OR public.is_admin());

-- Admins can manage products
CREATE POLICY "Admins can manage products"
  ON public.products
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());


-- 5. GARMENT SIZES TABLE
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

ALTER TABLE public.garment_sizes ENABLE ROW LEVEL SECURITY;

-- Public can view sizes for visible products
CREATE POLICY "Public can view sizes for visible products"
  ON public.garment_sizes
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.products p
      WHERE p.id = garment_sizes.product_id
        AND ((p.is_active = TRUE AND p.verification_status = 'verified') OR public.is_admin())
    )
  );

-- Admins can manage sizes
CREATE POLICY "Admins can manage garment sizes"
  ON public.garment_sizes
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());


-- 6. GARMENT MEASUREMENTS TABLE
CREATE TABLE IF NOT EXISTS public.garment_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  garment_size_id UUID NOT NULL REFERENCES public.garment_sizes(id) ON DELETE CASCADE,
  chest_cm NUMERIC CHECK (chest_cm IS NULL OR chest_cm > 0),
  waist_cm NUMERIC CHECK (waist_cm IS NULL OR waist_cm > 0),
  hip_cm NUMERIC CHECK (hip_cm IS NULL OR hip_cm > 0),
  shoulder_width_cm NUMERIC CHECK (shoulder_width_cm IS NULL OR shoulder_width_cm > 0),
  garment_length_cm NUMERIC CHECK (garment_length_cm IS NULL OR garment_length_cm > 0),
  sleeve_length_cm NUMERIC CHECK (sleeve_length_cm IS NULL OR sleeve_length_cm > 0),
  inseam_cm NUMERIC CHECK (inseam_cm IS NULL OR inseam_cm > 0),
  thigh_cm NUMERIC CHECK (thigh_cm IS NULL OR thigh_cm > 0),
  rise_cm NUMERIC CHECK (rise_cm IS NULL OR rise_cm > 0),
  neck_cm NUMERIC CHECK (neck_cm IS NULL OR neck_cm > 0),
  measurement_type TEXT NOT NULL DEFAULT 'garment_circumference'
    CHECK (measurement_type IN ('garment_circumference', 'garment_flat_width', 'body_measurements', 'recommended_body_measurements')),
  measurement_notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_garment_measurements_size ON public.garment_measurements(garment_size_id);
CREATE INDEX IF NOT EXISTS idx_garment_measurements_type ON public.garment_measurements(measurement_type);

ALTER TABLE public.garment_measurements ENABLE ROW LEVEL SECURITY;

-- Public can view measurements for visible verified products
CREATE POLICY "Public can view measurements for verified products"
  ON public.garment_measurements
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.garment_sizes gs
      JOIN public.products p ON p.id = gs.product_id
      WHERE gs.id = garment_measurements.garment_size_id
        AND ((p.is_active = TRUE AND p.verification_status = 'verified') OR public.is_admin())
    )
  );

-- Admins can manage garment measurements
CREATE POLICY "Admins can manage garment measurements"
  ON public.garment_measurements
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());


-- 7. SIZING DATA SOURCES TABLE
CREATE TABLE IF NOT EXISTS public.sizing_data_sources (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  product_id UUID REFERENCES public.products(id) ON DELETE CASCADE,
  source_name TEXT NOT NULL,
  source_url TEXT,
  source_type TEXT NOT NULL
    CHECK (source_type IN (
      'Official brand size chart',
      'Official product specification',
      'Manufacturer data',
      'Manually measured garment',
      'User submitted',
      'Imported catalog'
    )),
  verification_status TEXT DEFAULT 'unverified' NOT NULL
    CHECK (verification_status IN ('verified', 'unverified', 'pending_review', 'rejected')),
  collected_at TIMESTAMPTZ DEFAULT now() NOT NULL,
  last_verified_at TIMESTAMPTZ,
  notes TEXT,
  created_at TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_data_sources_product ON public.sizing_data_sources(product_id);
CREATE INDEX IF NOT EXISTS idx_data_sources_status ON public.sizing_data_sources(verification_status);

ALTER TABLE public.sizing_data_sources ENABLE ROW LEVEL SECURITY;

-- Public can view verified data sources
CREATE POLICY "Public can view verified data sources"
  ON public.sizing_data_sources
  FOR SELECT
  USING (verification_status = 'verified' OR public.is_admin());

-- Admins can manage data sources
CREATE POLICY "Admins can manage data sources"
  ON public.sizing_data_sources
  FOR ALL
  USING (public.is_admin())
  WITH CHECK (public.is_admin());


-- 8. AUTO-UPDATE TRIGGERS
CREATE OR REPLACE TRIGGER update_brands_updated_at
  BEFORE UPDATE ON public.brands
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER update_products_updated_at
  BEFORE UPDATE ON public.products
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();

CREATE OR REPLACE TRIGGER update_garment_measurements_updated_at
  BEFORE UPDATE ON public.garment_measurements
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_updated_at();


-- ====================================================================
-- 9. SEED DATA: CLOTHING CATEGORIES
-- ====================================================================
INSERT INTO public.clothing_categories (name, slug, description)
VALUES
  ('T-shirts', 't-shirts', 'Crew neck, V-neck, and graphic knit tops'),
  ('Shirts', 'shirts', 'Button-down, dress, and casual woven collared shirts'),
  ('Polos', 'polos', 'Collared knit shirts with placket buttons'),
  ('Hoodies', 'hoodies', 'Pullover and zip-up hooded fleece garments'),
  ('Sweatshirts', 'sweatshirts', 'Crewneck knit and fleece tops'),
  ('Jackets', 'jackets', 'Outerwear, blazers, coats, and utility overlayers'),
  ('Trousers', 'trousers', 'Tailored trousers, chinos, and formal slacks'),
  ('Jeans', 'jeans', 'Denim pants across multiple rises and leg cuts'),
  ('Shorts', 'shorts', 'Casual, tailored, and athletic above-knee bottoms'),
  ('Dresses', 'dresses', 'One-piece garments across mini, midi, and maxi silhouettes'),
  ('Skirts', 'skirts', 'Waist-hung garments from pencil to pleated profiles'),
  ('Activewear', 'activewear', 'Performance athletic tops, leggings, and compression wear')
ON CONFLICT (slug) DO NOTHING;


-- ====================================================================
-- 10. SEED DATA: CURATED BRAND DIRECTORY (Deduplicated)
-- ====================================================================
INSERT INTO public.brands (name, slug, website_url, country_of_origin, description)
VALUES
  ('Zara', 'zara', 'https://www.zara.com', 'Spain', 'Contemporary European fast fashion with directional tailoring and dynamic drape sizing.'),
  ('H&M', 'hm', 'https://www.hm.com', 'Sweden', 'Global everyday essentials offering standard European and international size grading.'),
  ('Nike', 'nike', 'https://www.nike.com', 'United States', 'Performance athletic sportswear and footwear engineered around athletic silhouettes.'),
  ('Adidas', 'adidas', 'https://www.adidas.com', 'Germany', 'Iconic sport and street apparel with structured athletic ease allowances.'),
  ('Uniqlo', 'uniqlo', 'https://www.uniqlo.com', 'Japan', 'Precision LifeWear engineered with clean Japanese sizing specifications and functional textiles.'),
  ('Levi''s', 'levis', 'https://www.levi.com', 'United States', 'Heritage denim authority utilizing definitive waist-and-inseam dimension matrix standards.'),
  ('COS', 'cos', 'https://www.cos.com', 'United Kingdom', 'Modern, functional, considered design with architectural relaxed cuts and tailored proportions.'),
  ('Mango', 'mango', 'https://www.mango.com', 'Spain', 'Mediterranean-inspired contemporary apparel with sleek European tailoring profiles.'),
  ('ASOS', 'asos', 'https://www.asos.com', 'United Kingdom', 'Multi-category digital fashion hub spanning standard, petite, tall, and plus size systems.'),
  ('Gap', 'gap', 'https://www.gap.com', 'United States', 'Classic American casual wear grounded in relaxed comfort ease and standardized sizing.'),
  ('Puma', 'puma', 'https://www.puma.com', 'Germany', 'High-performance sportstyle apparel built for ergonomic movement and active fit.')
ON CONFLICT (slug) DO NOTHING;
