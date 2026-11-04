# FITLY — Stage 12 Controlled Enterprise Pilot Launch Plan

**Document Version:** 1.0.0  
**Stage:** Stage 12 (Controlled Enterprise Pilot Launch)  
**Date:** 2026-11-04  
**Classification:** Strategic Launch & Operations Specification  
**Platform Slogan:** *One body. Every brand. The right fit.*

---

## 1. Executive Pilot Mission & Objectives

The primary objective of the Stage 12 Controlled Enterprise Pilot is to validate FITLY's universal sizing recommendations, multi-tenant merchant onboarding, and return reduction telemetry in a restricted, controlled real-world environment with pilot fashion retailers and shoppers.

### Pilot Ground Rules
1. **Manual Measurement Sovereignty:** Manual body measurement entry is the canonical customer journey. The AI scanner is strictly optional and never mandatory.
2. **Zero-PII Exposure to Merchants:** Fashion brands receive aggregated sizing complaints and returns telemetry only. Individual customer body measurements are strictly quarantined and never visible to merchants.
3. **Data Provenance Safeguard:** Imported catalog items default to `unverified` status until garment dimensional specifications are reviewed by technical apparel staff.
4. **Honest Attribution:** Sizing recommendations are tracked separately from purchases. Returns reduction is never claimed until verified delivery and outcome data is collected.

---

## 2. Staged Pilot Phasing & Gates

```mermaid
graph LR
    Phase1["Phase 1: Alpha Staging (Current)"] --> Phase2["Phase 2: Private Merchant Beta"]
    Phase2 --> Phase3["Phase 3: Expanded Pilot Cohort"]
    Phase3 --> Phase4["Phase 4: General Availability (Public Launch)"]
```

### Phase 1: Alpha Sandbox & Local Staging (Current Status)
- **Scope:** Automated verification of sizing algorithms, distributed rate limiters, GDPR erasure routines, and OAuth handshake flows using synthetic fixtures.
- **Participants:** Internal QA and technical apparel directors.
- **Exit Gate:** 100% test pass rate across 157 automated tests, 0 TypeScript errors, 0 ESLint errors, clean Next.js 16 build. **(COMPLETED & PASSED)**.

### Phase 2: Private Merchant Beta (Target: Weeks 1–4)
- **Scope:** 2–3 pilot fashion brands (e.g., direct-to-consumer apparel merchants running Shopify or Magento).
- **Target Shoppers:** 200–500 invite-only shoppers.
- **Key Validation:** Real-world webhook delivery (`orders/create`, `refunds/create`), catalog synchronization, and merchant onboarding wizard.
- **Exit Gate:** Minimum 50 confirmed delivered purchases evaluated by shoppers; zero security incidents or cross-tenant leaks.

### Phase 3: Expanded Pilot Cohort (Target: Weeks 5–8)
- **Scope:** 5–10 apparel brands across multiple product categories (T-shirts, Shirts, Denim, Outerwear).
- **Target Shoppers:** 1,000–2,500 active shoppers.
- **Key Validation:** Statistical confidence in sizing accuracy, return reduction trend analysis, and automated webhook retry resilience.
- **Exit Gate:** Sizing recommendation accuracy $\ge 90\%$ on confirmed delivered items; differential privacy verified ($N \ge 20$ shoppers per brand category).

### Phase 4: General Availability (GA Public Launch)
- **Scope:** Open public merchant registration and consumer app rollout.
- **Prerequisites:** Full SOC 2 Type II readiness, multi-region CDN, and public Shopify App Store listing.

---

## 3. Merchant & Shopper Success Criteria

| Dimension | Pilot Metric | Minimum Success Threshold | Measurement Source |
|---|---|---|---|
| **Sizing Accuracy** | Delivered garments kept without sizing return | $\ge 90.0\%$ | Customer post-delivery feedback & return webhooks |
| **Recommendation Coverage** | Product queries returning High or Moderate confidence | $\ge 80.0\%$ | Sizing recommendation engine telemetry |
| **Shopper Completion** | Registered pilot users completing core measurements | $\ge 75.0\%$ | User profile database records |
| **Merchant Integration** | Successful webhook delivery & deduplication | $\ge 99.5\%$ | `integration_events` deduplication log |
| **Platform Reliability** | API availability & probe success | $\ge 99.9\%$ | `/api/health`, `/api/ready`, `/api/live` uptime monitors |
| **Customer Privacy** | Biometric measurements leaked to brands or logs | **0.00% (Zero)** | Automated PII scrubber & RLS policies |

---

## 4. Staging Deployment Checklist & Environment Validation

To initiate Phase 2 with external merchants, the staging environment must be configured as follows:

```bash
# 1. Cloud Database Connection
NEXT_PUBLIC_SUPABASE_URL=https://<staging-project>.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=<staging-anon-key>
SUPABASE_SERVICE_ROLE_KEY=<staging-service-role-key>

# 2. Canonical Application URL
NEXT_PUBLIC_APP_URL=https://pilot.fitly.fashion
NODE_ENV=production

# 3. Shopify Development Store Credentials
SHOPIFY_API_KEY=<pilot-shopify-client-id>
SHOPIFY_API_SECRET=<pilot-shopify-client-secret>
SHOPIFY_WEBHOOK_SECRET=<pilot-shopify-webhook-secret>

# 4. Security & Abuse Defenses
ENCRYPTION_SECRET=<32-character-hex-encryption-secret>
RATE_LIMIT_MAX_REQUESTS=600
```

