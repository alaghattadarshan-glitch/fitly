# FITLY — External Integration & Retailer Validation Matrix

**Document Version:** 1.0.0  
**Stage:** Stage 11.1 (Production Acceptance Testing & Go-Live Validation)  
**Audit Date:** 2026-11-04  
**Audit Classification:** Strict Independent Verification  
**Evaluation Standard:** Zero-Fabrication Rule (Synthetic Fixtures != Live Sandbox)

---

## 1. Classification Definitions

Every external platform capability is classified according to the following strict criteria:
- **PASS**: Verified independently with reproducible tests against live or automated harnesses.
- **FAIL**: Verified failure or security vulnerability identified during execution.
- **BLOCKED**: Implementation complete and verified locally with synthetic fixtures, but live external sandbox or production verification cannot be completed without external credentials or tenant access from third-party platforms.
- **NOT TESTED**: No verification performed.

---

## 2. External Integration Validation Matrix

| Integration Domain | Specific Capability | Classification | Verification Evidence / Reproduction Steps | Blockers & Next Action |
|---|---|---|---|---|
| **Shopify** | Webhook HMAC-SHA256 Signature Verification | **PASS** | `tests/retailerIntegrations.test.ts` (Tests 13–17). Verified constant-time base64 HMAC verification and rejection of tampered payloads. | None. Locally complete and independently verified. |
| **Shopify** | Webhook 5-Minute Replay Window | **PASS** | `tests/retailerIntegrations.test.ts` (Tests 16–17). Timestamps > 300s old are rejected with HTTP 401. | None. Verified. |
| **Shopify** | Order & Fulfillment Payload Normalization | **PASS** | `ShopifyAdapter.normalizeOrder` verified in `tests/retailerIntegrations.test.ts` (Test 23). | None. Verified. |
| **Shopify** | Product Catalog Sync & Variant Mapping | **PASS** | `ShopifyAdapter.normalizeProduct` verified in `tests/retailerIntegrations.test.ts` (Test 22). | None. Verified. |
| **Shopify** | Live Partner App Sandbox Connection | **BLOCKED** | Tested environment: No `SHOPIFY_API_KEY`, `SHOPIFY_API_SECRET`, or development store URL (`*.myshopify.com`) configured in environment. | **Requires:** Shopify Partner Organization account creation, custom app generation, and sandbox store installation token. |
| **Shopify** | Live Webhook Ingestion from Shopify Servers | **BLOCKED** | Inbound route `POST /api/webhooks/shopify` is ready, but requires public ingress URL (e.g. ngrok or deployed Vercel domain) registered in Shopify Partner Webhook Subscriptions. | **Requires:** Public domain deployment and live webhook subscription creation in Shopify admin. |
| **Adobe Commerce (Magento 2)** | Inbound Webhook Bearer Token & HMAC Verification | **PASS** | `tests/retailerIntegrations.test.ts` (Tests 18–20). Verified Bearer authorization and signature verification. | None. Verified. |
| **Adobe Commerce (Magento 2)** | Configurable Product & Matrix Normalization | **PASS** | `MagentoAdapter.normalizeProduct` verified in `tests/retailerIntegrations.test.ts` (Tests 25–26). Excludes non-physical parent items. | None. Verified. |
| **Adobe Commerce (Magento 2)** | Live Adobe Commerce Cloud Sandbox Connection | **BLOCKED** | No `MAGENTO_BASE_URL` or OAuth 1.0a / Bearer Integration Access Token available in runtime configuration. | **Requires:** Adobe Commerce sandbox environment URL and integration credentials issued from Magento System > Extensions > Integrations. |
| **Supabase Cloud Managed Database** | Live Cloud PostgreSQL Cluster Connection | **BLOCKED** | Current development operates in local mode / synthetic fallbacks. `NEXT_PUBLIC_SUPABASE_URL` in `.env.example` points to placeholder `https://your-project-id.supabase.co`. | **Requires:** Supabase project provisioning, executing migrations 1–11 via `npx supabase db push`, and setting real production API keys. |
| **Vercel Edge / Serverless Ingress** | Live Domain Deployment & SSL Termination | **BLOCKED** | Application compiles locally via `npm run build` (85/85 static & dynamic routes), but live production URL (`https://fitly.fashion`) is not yet pointed via DNS. | **Requires:** DNS CNAME / ALIAS record pointing to Vercel and production domain SSL certificate generation. |
| **Upstash / Managed Redis** | Distributed Shared Rate Limiting Backend | **BLOCKED** | `DistributedRateLimiter` is implemented with atomic store interface and `SharedClusterStore`. Distributed PostgreSQL table `rate_limit_buckets` created in migration `20261104000001_security_hardening.sql`. Direct Redis connection requires `UPSTASH_REDIS_REST_URL`. | **Requires:** Upstash Redis or Supabase DB connection string for multi-region globally distributed token sync. |

---

## 3. Step-by-Step Resolution Runbook for Blocked Items

To transition each **BLOCKED** item to **PASS** prior to public launch, perform the following steps:

### 3.1 Unblocking Supabase Cloud Database
```bash
# 1. Create a Supabase project at https://database.new
# 2. Link local CLI to Supabase project
npx supabase link --project-ref <your-project-id>

# 3. Push all 11 sequential database migrations
npx supabase db push

# 4. Copy Production API keys to .env.local:
# NEXT_PUBLIC_SUPABASE_URL=https://<your-project-id>.supabase.co
# NEXT_PUBLIC_SUPABASE_ANON_KEY=<production-anon-key>
# SUPABASE_SERVICE_ROLE_KEY=<production-service-role-key>
```

### 3.2 Unblocking Shopify Live Sandbox Connection
```bash
# 1. Sign in to Shopify Partners Dashboard: https://partners.shopify.com
# 2. Create a Development Store (e.g. "fitly-staging.myshopify.com")
# 3. Create a Custom App named "FITLY Sizing Intelligence"
# 4. Configure Webhook Subscriptions:
#    - orders/create -> https://app.fitly.fashion/api/webhooks/shopify
#    - orders/fulfilled -> https://app.fitly.fashion/api/webhooks/shopify
#    - refunds/create -> https://app.fitly.fashion/api/webhooks/shopify
# 5. Populate Webhook Secret into Brand Portal Integration Settings:
#    Brand Portal > Integrations > Shopify > Webhook Signing Secret
```

### 3.3 Unblocking Adobe Commerce (Magento 2) Sandbox
```bash
# 1. In Magento Admin, navigate to System > Extensions > Integrations
# 2. Click "Add New Integration", name it "FITLY Platform"
# 3. Grant API Permissions: Sales, Catalog, Products
# 4. Click "Activate" to generate Consumer Key, Consumer Secret, Access Token, Token Secret
# 5. Enter Base URL and Access Token in Brand Portal > Integrations > Magento
```

