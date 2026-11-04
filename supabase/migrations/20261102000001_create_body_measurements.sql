-- ==============================================================================
-- FITLY DATABASE MIGRATION: Universal Body Measurements & Version History
-- Migration ID: 20261102000001_create_body_measurements
-- ==============================================================================

-- 1. Create Body Measurements Table
CREATE TABLE IF NOT EXISTS public.body_measurements (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE UNIQUE NOT NULL,
  
  -- Core Required Dimensions (Stored canonical in Centimeters)
  height_cm NUMERIC CHECK (height_cm IS NULL OR (height_cm >= 50 AND height_cm <= 260)),
  chest_cm NUMERIC CHECK (chest_cm IS NULL OR (chest_cm >= 40 AND chest_cm <= 220)),
  waist_cm NUMERIC CHECK (waist_cm IS NULL OR (waist_cm >= 40 AND waist_cm <= 220)),
  hips_cm NUMERIC CHECK (hips_cm IS NULL OR (hips_cm >= 40 AND hips_cm <= 240)),
  shoulder_width_cm NUMERIC CHECK (shoulder_width_cm IS NULL OR (shoulder_width_cm >= 20 AND shoulder_width_cm <= 90)),
  
  -- Additional Anatomical Dimensions (Stored canonical in Centimeters)
  neck_cm NUMERIC CHECK (neck_cm IS NULL OR (neck_cm >= 20 AND neck_cm <= 70)),
  upper_arm_cm NUMERIC CHECK (upper_arm_cm IS NULL OR (upper_arm_cm >= 15 AND upper_arm_cm <= 75)),
  sleeve_length_cm NUMERIC CHECK (sleeve_length_cm IS NULL OR (sleeve_length_cm >= 25 AND sleeve_length_cm <= 120)),
  inseam_cm NUMERIC CHECK (inseam_cm IS NULL OR (inseam_cm >= 25 AND inseam_cm <= 130)),
  thigh_cm NUMERIC CHECK (thigh_cm IS NULL OR (thigh_cm >= 25 AND thigh_cm <= 120)),
  outseam_cm NUMERIC CHECK (outseam_cm IS NULL OR (outseam_cm >= 35 AND outseam_cm <= 170)),
  
  -- Optional Biometrics (Stored canonical in Kilograms)
  weight_kg NUMERIC CHECK (weight_kg IS NULL OR (weight_kg >= 20 AND weight_kg <= 400)),
  
  -- Metadata
  measurement_unit TEXT DEFAULT 'cm' CHECK (measurement_unit IN ('cm', 'in')),
  measurement_method TEXT DEFAULT 'manual' CHECK (measurement_method IN ('manual', 'garment_ref', 'assisted')),
  measurement_confidence TEXT DEFAULT 'unrated' CHECK (measurement_confidence IN ('unrated', 'verified', 'provisional')),
  measured_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()),
  created_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL,
  updated_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

-- Indexes for Fast Lookup
CREATE INDEX IF NOT EXISTS idx_body_measurements_user ON public.body_measurements (user_id);

-- 2. Create Body Measurement History Table
CREATE TABLE IF NOT EXISTS public.body_measurement_history (
  id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id UUID REFERENCES auth.users(id) ON DELETE CASCADE NOT NULL,
  snapshot JSONB NOT NULL,
  changed_at TIMESTAMPTZ DEFAULT timezone('utc'::text, now()) NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_measurement_history_user_date 
  ON public.body_measurement_history (user_id, changed_at DESC);

-- 3. Row Level Security
ALTER TABLE public.body_measurements ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.body_measurement_history ENABLE ROW LEVEL SECURITY;

-- Policies for body_measurements
CREATE POLICY "Users can read own measurements"
  ON public.body_measurements
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can insert own measurements"
  ON public.body_measurements
  FOR INSERT
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can update own measurements"
  ON public.body_measurements
  FOR UPDATE
  USING (auth.uid() = user_id)
  WITH CHECK (auth.uid() = user_id);

CREATE POLICY "Users can delete own measurements"
  ON public.body_measurements
  FOR DELETE
  USING (auth.uid() = user_id);

-- Policies for body_measurement_history (Read & delete own, no direct modification)
CREATE POLICY "Users can read own measurement history"
  ON public.body_measurement_history
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Users can delete own measurement history"
  ON public.body_measurement_history
  FOR DELETE
  USING (auth.uid() = user_id);

-- 4. Trigger Function: Snapshot History on Measurement Update
CREATE OR REPLACE FUNCTION public.handle_measurement_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only snapshot if actual numeric measurements or units have changed
  IF (
    OLD.height_cm IS DISTINCT FROM NEW.height_cm OR
    OLD.chest_cm IS DISTINCT FROM NEW.chest_cm OR
    OLD.waist_cm IS DISTINCT FROM NEW.waist_cm OR
    OLD.hips_cm IS DISTINCT FROM NEW.hips_cm OR
    OLD.shoulder_width_cm IS DISTINCT FROM NEW.shoulder_width_cm OR
    OLD.neck_cm IS DISTINCT FROM NEW.neck_cm OR
    OLD.upper_arm_cm IS DISTINCT FROM NEW.upper_arm_cm OR
    OLD.sleeve_length_cm IS DISTINCT FROM NEW.sleeve_length_cm OR
    OLD.inseam_cm IS DISTINCT FROM NEW.inseam_cm OR
    OLD.thigh_cm IS DISTINCT FROM NEW.thigh_cm OR
    OLD.outseam_cm IS DISTINCT FROM NEW.outseam_cm OR
    OLD.weight_kg IS DISTINCT FROM NEW.weight_kg
  ) THEN
    INSERT INTO public.body_measurement_history (
      user_id,
      snapshot,
      changed_at
    )
    VALUES (
      OLD.user_id,
      jsonb_build_object(
        'height_cm', OLD.height_cm,
        'chest_cm', OLD.chest_cm,
        'waist_cm', OLD.waist_cm,
        'hips_cm', OLD.hips_cm,
        'shoulder_width_cm', OLD.shoulder_width_cm,
        'neck_cm', OLD.neck_cm,
        'upper_arm_cm', OLD.upper_arm_cm,
        'sleeve_length_cm', OLD.sleeve_length_cm,
        'inseam_cm', OLD.inseam_cm,
        'thigh_cm', OLD.thigh_cm,
        'outseam_cm', OLD.outseam_cm,
        'weight_kg', OLD.weight_kg,
        'measurement_unit', OLD.measurement_unit,
        'measured_at', OLD.measured_at,
        'snapshot_at', timezone('utc'::text, now())
      ),
      timezone('utc'::text, now())
    );
  END IF;

  NEW.updated_at = timezone('utc'::text, now());
  RETURN NEW;
END;
$$;

DROP TRIGGER IF EXISTS trigger_measurement_history_snapshot ON public.body_measurements;
CREATE TRIGGER trigger_measurement_history_snapshot
  BEFORE UPDATE ON public.body_measurements
  FOR EACH ROW
  EXECUTE FUNCTION public.handle_measurement_update();
