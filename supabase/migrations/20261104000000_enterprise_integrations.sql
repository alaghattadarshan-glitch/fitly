-- ====================================================================
-- STAGE 10: ENTERPRISE B2B RETAILER INTEGRATIONS & WEBHOOK INFRASTRUCTURE
-- Tables: partner_api_keys, integration_connections, integration_events,
--         integration_sync_logs, integration_event_failures
-- Functions: verify_partner_api_key, log_integration_event,
--            is_brand_account_member
-- ====================================================================

-- ====================================================================
-- 1. HELPER: is_brand_account_member
-- ====================================================================
CREATE OR REPLACE FUNCTION public.is_brand_account_member(
  account_uuid UUID,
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
    WHERE ba.id = account_uuid
      AND bm.user_id = COALESCE(user_uuid, auth.uid())
      AND ba.account_status = 'active'
      AND (
        required_roles IS NULL 
        OR bm.member_role = ANY(required_roles)
      )
  ) OR public.is_admin(user_uuid);
$$;

-- ====================================================================
-- 2. TABLE: partner_api_keys
-- Secure API keys with cryptographic hash storage and scoped permissions
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.partner_api_keys (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_account_id    UUID NOT NULL REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  name                TEXT NOT NULL,
  key_prefix          TEXT NOT NULL,
  key_hash            TEXT NOT NULL,
  environment         TEXT NOT NULL DEFAULT 'production' CHECK (environment IN ('production', 'sandbox', 'test')),
  scopes              TEXT[] NOT NULL DEFAULT ARRAY['recommend:read', 'catalog:read', 'events:write'],
  is_active           BOOLEAN NOT NULL DEFAULT true,
  rate_limit_rpm      INT NOT NULL DEFAULT 600,
  last_used_at        TIMESTAMPTZ,
  expires_at          TIMESTAMPTZ,
  created_by          UUID REFERENCES auth.users(id) ON DELETE SET NULL,
  created_at          TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at          TIMESTAMPTZ DEFAULT now() NOT NULL,
  revoked_at          TIMESTAMPTZ,
  UNIQUE(key_prefix)
);

CREATE INDEX IF NOT EXISTS idx_partner_api_keys_account ON public.partner_api_keys(brand_account_id);
CREATE INDEX IF NOT EXISTS idx_partner_api_keys_hash ON public.partner_api_keys(key_hash);
CREATE INDEX IF NOT EXISTS idx_partner_api_keys_active ON public.partner_api_keys(is_active);

ALTER TABLE public.partner_api_keys ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- 3. TABLE: integration_connections
-- Retailer connections (Shopify, Magento, Custom, etc.)
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.integration_connections (
  id                    UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  brand_account_id      UUID NOT NULL REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  provider              TEXT NOT NULL CHECK (provider IN ('shopify', 'magento', 'custom', 'salesforce', 'bigcommerce')),
  connection_status     TEXT NOT NULL DEFAULT 'disconnected' CHECK (connection_status IN ('connected', 'disconnected', 'degraded', 'error')),
  shop_domain           TEXT,
  api_endpoint          TEXT,
  credentials_encrypted JSONB DEFAULT '{}'::jsonb NOT NULL,
  webhook_secret        TEXT,
  settings              JSONB DEFAULT '{}'::jsonb NOT NULL,
  last_synced_at        TIMESTAMPTZ,
  last_health_check_at  TIMESTAMPTZ,
  error_message         TEXT,
  created_at            TIMESTAMPTZ DEFAULT now() NOT NULL,
  updated_at            TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(brand_account_id, provider)
);

CREATE INDEX IF NOT EXISTS idx_integration_connections_account ON public.integration_connections(brand_account_id);
CREATE INDEX IF NOT EXISTS idx_integration_connections_provider ON public.integration_connections(provider);
CREATE INDEX IF NOT EXISTS idx_integration_connections_status ON public.integration_connections(connection_status);

ALTER TABLE public.integration_connections ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- 4. TABLE: integration_events
-- Ingested webhook/API events with idempotency & deduplication
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.integration_events (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id       UUID REFERENCES public.integration_connections(id) ON DELETE SET NULL,
  brand_account_id    UUID NOT NULL REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  provider            TEXT NOT NULL,
  event_type          TEXT NOT NULL CHECK (event_type IN ('purchase', 'fulfillment', 'return', 'exchange', 'product_created', 'product_updated', 'inventory_updated')),
  external_event_id   TEXT NOT NULL,
  idempotency_key     TEXT NOT NULL,
  payload             JSONB NOT NULL DEFAULT '{}'::jsonb,
  processed_status    TEXT NOT NULL DEFAULT 'pending' CHECK (processed_status IN ('pending', 'processed', 'failed', 'ignored')),
  error_reason        TEXT,
  retry_count         INT NOT NULL DEFAULT 0,
  processed_at        TIMESTAMPTZ,
  created_at          TIMESTAMPTZ DEFAULT now() NOT NULL,
  UNIQUE(provider, external_event_id),
  UNIQUE(brand_account_id, idempotency_key)
);

CREATE INDEX IF NOT EXISTS idx_integration_events_account ON public.integration_events(brand_account_id);
CREATE INDEX IF NOT EXISTS idx_integration_events_provider ON public.integration_events(provider);
CREATE INDEX IF NOT EXISTS idx_integration_events_type ON public.integration_events(event_type);
CREATE INDEX IF NOT EXISTS idx_integration_events_status ON public.integration_events(processed_status);
CREATE INDEX IF NOT EXISTS idx_integration_events_created ON public.integration_events(created_at DESC);

ALTER TABLE public.integration_events ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- 5. TABLE: integration_sync_logs
-- Log batches of catalog syncs or historical orders
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.integration_sync_logs (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  connection_id       UUID REFERENCES public.integration_connections(id) ON DELETE CASCADE,
  sync_type           TEXT NOT NULL CHECK (sync_type IN ('catalog_import', 'webhook_batch', 'historical_orders', 'health_check')),
  status              TEXT NOT NULL DEFAULT 'in_progress' CHECK (status IN ('in_progress', 'completed', 'partial', 'failed')),
  records_processed   INT NOT NULL DEFAULT 0,
  records_failed      INT NOT NULL DEFAULT 0,
  details             JSONB DEFAULT '{}'::jsonb NOT NULL,
  started_at          TIMESTAMPTZ DEFAULT now() NOT NULL,
  completed_at        TIMESTAMPTZ
);

CREATE INDEX IF NOT EXISTS idx_integration_sync_logs_conn ON public.integration_sync_logs(connection_id);
CREATE INDEX IF NOT EXISTS idx_integration_sync_logs_started ON public.integration_sync_logs(started_at DESC);

ALTER TABLE public.integration_sync_logs ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- 6. TABLE: integration_event_failures
-- Dead-letter queue and retry tracking
-- ====================================================================
CREATE TABLE IF NOT EXISTS public.integration_event_failures (
  id                  UUID PRIMARY KEY DEFAULT gen_random_uuid(),
  event_id            UUID REFERENCES public.integration_events(id) ON DELETE CASCADE,
  brand_account_id    UUID NOT NULL REFERENCES public.brand_accounts(id) ON DELETE CASCADE,
  attempt_number      INT NOT NULL,
  error_code          TEXT,
  error_message       TEXT NOT NULL,
  stack_trace         TEXT,
  next_retry_at       TIMESTAMPTZ,
  dead_lettered       BOOLEAN NOT NULL DEFAULT false,
  created_at          TIMESTAMPTZ DEFAULT now() NOT NULL
);

CREATE INDEX IF NOT EXISTS idx_event_failures_event ON public.integration_event_failures(event_id);
CREATE INDEX IF NOT EXISTS idx_event_failures_dead_letter ON public.integration_event_failures(dead_lettered);
CREATE INDEX IF NOT EXISTS idx_event_failures_retry ON public.integration_event_failures(next_retry_at);

ALTER TABLE public.integration_event_failures ENABLE ROW LEVEL SECURITY;

-- ====================================================================
-- 7. ROW LEVEL SECURITY POLICIES
-- ====================================================================

-- partner_api_keys
CREATE POLICY "Brand members can view partner API keys"
  ON public.partner_api_keys
  FOR SELECT
  USING (
    public.is_brand_account_member(brand_account_id)
  );

CREATE POLICY "Brand owners and admins can manage partner API keys"
  ON public.partner_api_keys
  FOR ALL
  USING (
    public.is_brand_account_member(brand_account_id, ARRAY['owner', 'admin'])
  );

CREATE POLICY "System admins can manage all partner API keys"
  ON public.partner_api_keys
  FOR ALL
  USING (public.is_admin());

-- integration_connections
CREATE POLICY "Brand members can view integration connections"
  ON public.integration_connections
  FOR SELECT
  USING (
    public.is_brand_account_member(brand_account_id)
  );

CREATE POLICY "Brand owners and admins can manage integration connections"
  ON public.integration_connections
  FOR ALL
  USING (
    public.is_brand_account_member(brand_account_id, ARRAY['owner', 'admin'])
  );

CREATE POLICY "System admins can manage all integration connections"
  ON public.integration_connections
  FOR ALL
  USING (public.is_admin());

-- integration_events
CREATE POLICY "Brand members can view integration events"
  ON public.integration_events
  FOR SELECT
  USING (
    public.is_brand_account_member(brand_account_id)
  );

CREATE POLICY "Brand owners and admins can manage integration events"
  ON public.integration_events
  FOR ALL
  USING (
    public.is_brand_account_member(brand_account_id, ARRAY['owner', 'admin'])
  );

CREATE POLICY "System admins can manage all integration events"
  ON public.integration_events
  FOR ALL
  USING (public.is_admin());

-- integration_sync_logs
CREATE POLICY "Brand members can view sync logs"
  ON public.integration_sync_logs
  FOR SELECT
  USING (
    EXISTS (
      SELECT 1 FROM public.integration_connections ic
      WHERE ic.id = connection_id
        AND public.is_brand_account_member(ic.brand_account_id)
    )
  );

CREATE POLICY "System admins can manage all sync logs"
  ON public.integration_sync_logs
  FOR ALL
  USING (public.is_admin());

-- integration_event_failures
CREATE POLICY "Brand members can view integration failures"
  ON public.integration_event_failures
  FOR SELECT
  USING (
    public.is_brand_account_member(brand_account_id)
  );

CREATE POLICY "Brand owners and admins can manage integration failures"
  ON public.integration_event_failures
  FOR ALL
  USING (
    public.is_brand_account_member(brand_account_id, ARRAY['owner', 'admin'])
  );

CREATE POLICY "System admins can manage all integration failures"
  ON public.integration_event_failures
  FOR ALL
  USING (public.is_admin());

-- ====================================================================
-- 8. SECURITY DEFINER FUNCTIONS
-- ====================================================================

-- Function: verify_partner_api_key
-- Safely looks up an active partner API key by its SHA-256 hash,
-- verifies expiration and revocation, and touches last_used_at.
CREATE OR REPLACE FUNCTION public.verify_partner_api_key(
  p_key_hash TEXT
)
RETURNS TABLE (
  key_id UUID,
  brand_account_id UUID,
  brand_id UUID,
  account_name TEXT,
  environment TEXT,
  scopes TEXT[],
  rate_limit_rpm INT
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
BEGIN
  RETURN QUERY
  UPDATE public.partner_api_keys k
  SET last_used_at = now(),
      updated_at = now()
  FROM public.brand_accounts ba
  WHERE k.brand_account_id = ba.id
    AND k.key_hash = p_key_hash
    AND k.is_active = true
    AND (k.expires_at IS NULL OR k.expires_at > now())
    AND k.revoked_at IS NULL
    AND ba.account_status = 'active'
  RETURNING 
    k.id AS key_id,
    k.brand_account_id,
    ba.brand_id,
    ba.account_name,
    k.environment,
    k.scopes,
    k.rate_limit_rpm;
END;
$$;

-- Function: log_integration_event
-- Idempotently logs an integration event and returns the record ID
CREATE OR REPLACE FUNCTION public.log_integration_event(
  p_brand_account_id UUID,
  p_connection_id UUID,
  p_provider TEXT,
  p_event_type TEXT,
  p_external_event_id TEXT,
  p_idempotency_key TEXT,
  p_payload JSONB DEFAULT '{}'::jsonb
)
RETURNS TABLE (
  event_id UUID,
  is_duplicate BOOLEAN
)
LANGUAGE plpgsql
SECURITY DEFINER
SET search_path = public
AS $$
DECLARE
  v_event_id UUID;
  v_is_dup BOOLEAN := false;
BEGIN
  -- Check for existing event by provider & external_id or idempotency_key
  SELECT id INTO v_event_id
  FROM public.integration_events
  WHERE (provider = p_provider AND external_event_id = p_external_event_id)
     OR (brand_account_id = p_brand_account_id AND idempotency_key = p_idempotency_key)
  LIMIT 1;

  IF v_event_id IS NOT NULL THEN
    v_is_dup := true;
    RETURN QUERY SELECT v_event_id, v_is_dup;
    RETURN;
  END IF;

  INSERT INTO public.integration_events (
    brand_account_id,
    connection_id,
    provider,
    event_type,
    external_event_id,
    idempotency_key,
    payload,
    processed_status
  )
  VALUES (
    p_brand_account_id,
    p_connection_id,
    p_provider,
    p_event_type,
    p_external_event_id,
    p_idempotency_key,
    p_payload,
    'pending'
  )
  RETURNING id INTO v_event_id;

  RETURN QUERY SELECT v_event_id, v_is_dup;
END;
$$;

