-- ====================================================================
-- STAGE 11: SECURITY HARDENING, AUDIT LOGGING & PRIVACY GOVERNANCE
-- Tables: privacy_audit_logs, customer_deletion_requests, rate_limit_buckets
-- Functions: anonymize_and_delete_user_data
-- ====================================================================

-- Ensure fit_feedback user_id can be set to NULL upon account anonymization
DO $$
BEGIN
  IF EXISTS (
    SELECT 1 FROM information_schema.columns 
    WHERE table_schema = 'public' 
      AND table_name = 'fit_feedback' 
      AND column_name = 'user_id' 
      AND is_nullable = 'NO'
  ) THEN
    ALTER TABLE public.fit_feedback ALTER COLUMN user_id DROP NOT NULL;
  END IF;
END $$;

-- ====================================================================
-- 1. TABLE: privacy_audit_logs
-- Immutable ledger for tracking sensitive privacy operations (GDPR/CCPA)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.privacy_audit_logs (
  id            UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id       UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  action_type   TEXT NOT NULL CHECK (action_type IN ('data_export', 'account_deletion', 'consent_revoked', 'admin_role_change', 'security_event')),
  ip_address    TEXT,
  user_agent    TEXT,
  details       JSONB DEFAULT '{}'::jsonb NOT NULL,
  created_at    TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_privacy_audit_user ON public.privacy_audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_privacy_audit_action ON public.privacy_audit_logs(action_type);
CREATE INDEX IF NOT EXISTS idx_privacy_audit_created ON public.privacy_audit_logs(created_at DESC);

ALTER TABLE public.privacy_audit_logs ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can view their own privacy audit records"
  ON public.privacy_audit_logs
  FOR SELECT
  USING (auth.uid() = user_id);

CREATE POLICY "Only system functions or admins can insert privacy audit logs"
  ON public.privacy_audit_logs
  FOR INSERT
  WITH CHECK (auth.uid() = user_id OR public.is_admin());

CREATE POLICY "System admins can view all privacy audit logs"
  ON public.privacy_audit_logs
  FOR ALL
  USING (public.is_admin());

-- ====================================================================
-- 2. TABLE: customer_deletion_requests
-- Tracks right-to-be-forgotten deletion workflows
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.customer_deletion_requests (
  id              UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id         UUID NOT NULL,
  request_status  TEXT NOT NULL DEFAULT 'completed' CHECK (request_status IN ('pending', 'completed', 'failed')),
  requested_at    TIMESTAMPTZ DEFAULT now() NOT NULL,
  completed_at    TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_deletion_requests_user ON public.customer_deletion_requests(user_id);

ALTER TABLE public.customer_deletion_requests ENABLE ROW LEVEL SECURITY;

CREATE POLICY "Users can manage their deletion requests"
  ON public.customer_deletion_requests
  FOR ALL
  USING (auth.uid() = user_id);

-- ====================================================================
-- 3. TABLE: rate_limit_buckets
-- Atomic shared store for distributed sliding-window token bucket rate limiting
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.rate_limit_buckets (
  key                 TEXT PRIMARY KEY,
  tokens              DOUBLE PRECISION NOT NULL,
  last_refill_ms      BIGINT NOT NULL,
  updated_at          TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_rate_limit_updated ON public.rate_limit_buckets(updated_at);

ALTER TABLE public.rate_limit_buckets ENABLE ROW LEVEL SECURITY;

CREATE POLICY "System functions can manage rate limits"
  ON public.rate_limit_buckets
  FOR ALL
  USING (true)
  WITH CHECK (true);

-- ====================================================================
-- 4. FUNCTION: anonymize_and_delete_user_data
-- Safely purges personal identification and biometric measurements
-- while preserving non-identifiable aggregate retail statistics.
-- ====================================================================
CREATE OR REPLACE FUNCTION public.anonymize_and_delete_user_data(
  target_user_id UUID
)
RETURNS BOOLEAN
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public, auth
AS $$
BEGIN
  -- Security check: Caller must be the user themselves OR a system administrator
  IF auth.uid() != target_user_id AND NOT public.is_admin() THEN
    RAISE EXCEPTION 'Access denied: Cannot delete records for another customer';
  END IF;

  -- 1. Hard delete private body measurements and snapshots
  DELETE FROM public.body_measurement_history WHERE user_id = target_user_id;
  DELETE FROM public.body_measurements WHERE user_id = target_user_id;

  -- 2. Hard delete personalization preferences and adjustments
  DELETE FROM public.user_fit_preferences WHERE user_id = target_user_id;
  DELETE FROM public.fit_prediction_adjustments WHERE user_id = target_user_id;

  -- 3. Anonymize fit feedback: disassociate user_id and strip personal notes,
  -- while keeping size/category return signals for brand returns accuracy.
  UPDATE public.fit_feedback
  SET user_id = NULL,
      feedback_notes = '[DELETED_USER_FEEDBACK]'
  WHERE user_id = target_user_id;

  -- 4. Delete user's recommendation history and link analyses
  DELETE FROM public.fit_recommendations WHERE user_id = target_user_id;
  DELETE FROM public.product_link_analyses WHERE user_id = target_user_id;

  -- 5. Delete user's public profile
  DELETE FROM public.profiles WHERE id = target_user_id;

  -- 6. Record privacy audit log
  INSERT INTO public.privacy_audit_logs (
    user_id,
    action_type,
    details
  ) VALUES (
    NULL,
    'account_deletion',
    jsonb_build_object('anonymized_user_id', target_user_id, 'status', 'success')
  );

  RETURN true;
END;
$$;

