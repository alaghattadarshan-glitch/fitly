/**
 * FITLY Enterprise Integrations Repository
 *
 * Stores partner API keys, webhook subscriptions, retailer connections, and sync events.
 */

import { query, isNeonConfigured } from "../client";
import {
  PartnerApiKeyRow,
  RetailerIntegrationRow,
  IntegrationEventRow,
  PrivacyAuditLedgerRow,
} from "../schema";

const inMemoryApiKeys = new Map<string, PartnerApiKeyRow>();
const inMemoryIntegrations = new Map<string, RetailerIntegrationRow>();
const inMemoryEvents = new Map<string, IntegrationEventRow>();
const inMemoryPrivacyLedger: PrivacyAuditLedgerRow[] = [];

export const integrationRepository = {
  async getPartnerApiKeyByPrefix(keyPrefix: string): Promise<PartnerApiKeyRow | null> {
    if (isNeonConfigured()) {
      const rows = await query<PartnerApiKeyRow>(
        `SELECT * FROM public.partner_api_keys WHERE key_prefix = $1 AND is_active = true LIMIT 1`,
        [keyPrefix]
      );
      return rows[0] || null;
    }
    return inMemoryApiKeys.get(keyPrefix) || null;
  },

  async savePartnerApiKey(
    data: Omit<PartnerApiKeyRow, "id" | "created_at" | "updated_at">
  ): Promise<PartnerApiKeyRow> {
    if (isNeonConfigured()) {
      const rows = await query<PartnerApiKeyRow>(
        `INSERT INTO public.partner_api_keys 
         (brand_account_id, name, key_prefix, key_hash, environment, scopes, is_active, rate_limit_rpm, expires_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
         RETURNING *`,
        [
          data.brand_account_id,
          data.name,
          data.key_prefix,
          data.key_hash,
          data.environment,
          data.scopes,
          data.is_active,
          data.rate_limit_rpm,
          data.expires_at,
        ]
      );
      return rows[0];
    }

    const row: PartnerApiKeyRow = {
      id: `key_${Math.random().toString(36).substring(2, 10)}`,
      ...data,
      created_at: new Date().toISOString(),
      updated_at: new Date().toISOString(),
    };
    inMemoryApiKeys.set(data.key_prefix, row);
    return row;
  },

  async recordIntegrationEvent(
    data: Omit<IntegrationEventRow, "id" | "created_at">
  ): Promise<IntegrationEventRow> {
    if (isNeonConfigured()) {
      const rows = await query<IntegrationEventRow>(
        `INSERT INTO public.integration_events 
         (integration_id, idempotency_key, event_type, payload, status, attempts, last_error, processed_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8)
         ON CONFLICT (idempotency_key) DO UPDATE SET attempts = public.integration_events.attempts + 1
         RETURNING *`,
        [
          data.integration_id,
          data.idempotency_key,
          data.event_type,
          JSON.stringify(data.payload),
          data.status,
          data.attempts,
          data.last_error,
          data.processed_at,
        ]
      );
      return rows[0];
    }

    const existing = inMemoryEvents.get(data.idempotency_key);
    if (existing) {
      existing.attempts += 1;
      return existing;
    }

    const row: IntegrationEventRow = {
      id: `evt_${Math.random().toString(36).substring(2, 10)}`,
      ...data,
      created_at: new Date().toISOString(),
    };
    inMemoryEvents.set(data.idempotency_key, row);
    return row;
  },

  async getRetailerIntegrationByDomain(shopDomain: string): Promise<RetailerIntegrationRow | null> {
    if (isNeonConfigured()) {
      const rows = await query<RetailerIntegrationRow>(
        `SELECT * FROM public.retailer_integrations WHERE shop_domain = $1 LIMIT 1`,
        [shopDomain]
      );
      return rows[0] || null;
    }
    return inMemoryIntegrations.get(shopDomain) || null;
  },

  async recordPrivacyAudit(
    userId: string | null,
    actionType: string,
    details: Record<string, unknown>
  ): Promise<PrivacyAuditLedgerRow> {
    if (isNeonConfigured()) {
      const rows = await query<PrivacyAuditLedgerRow>(
        `INSERT INTO public.privacy_audit_ledger (user_id, action_type, details)
         VALUES ($1, $2, $3)
         RETURNING *`,
        [userId, actionType, JSON.stringify(details)]
      );
      return rows[0];
    }

    const row: PrivacyAuditLedgerRow = {
      id: `pal_${Math.random().toString(36).substring(2, 10)}`,
      user_id: userId,
      action_type: actionType,
      details,
      created_at: new Date().toISOString(),
    };
    inMemoryPrivacyLedger.push(row);
    return row;
  },

  clearMemory() {
    inMemoryApiKeys.clear();
    inMemoryIntegrations.clear();
    inMemoryEvents.clear();
    inMemoryPrivacyLedger.length = 0;
  },
};
