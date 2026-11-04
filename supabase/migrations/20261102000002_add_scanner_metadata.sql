-- ==============================================================================
-- FITLY DATABASE MIGRATION: Scanner Provenance Metadata & Vision Tracking
-- Migration ID: 20261102000002_add_scanner_metadata
-- ==============================================================================

ALTER TABLE public.body_measurements
  ADD COLUMN IF NOT EXISTS measurement_metadata JSONB DEFAULT '{}'::jsonb,
  ADD COLUMN IF NOT EXISTS scanner_version TEXT DEFAULT 'fitly-cv-1.0',
  ADD COLUMN IF NOT EXISTS last_scan_at TIMESTAMPTZ;

-- Update Trigger Function to preserve scanner provenance in history snapshots
CREATE OR REPLACE FUNCTION public.handle_measurement_update()
RETURNS TRIGGER
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  -- Only snapshot if actual numeric measurements, units, or scanner metadata have changed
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
    OLD.weight_kg IS DISTINCT FROM NEW.weight_kg OR
    OLD.measurement_method IS DISTINCT FROM NEW.measurement_method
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
        'measurement_method', OLD.measurement_method,
        'measurement_confidence', OLD.measurement_confidence,
        'scanner_version', OLD.scanner_version,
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
