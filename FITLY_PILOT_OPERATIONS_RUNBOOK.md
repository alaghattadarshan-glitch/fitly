# FITLY — Stage 12 Pilot Operations & Support Runbook

**Document Version:** 1.0.0  
**Stage:** Stage 12 (Controlled Enterprise Pilot Launch)  
**Audience:** Operations Leads, Merchant Success Managers, Technical Support Specialists  
**Classification:** Day-2 Operational Runbook (Zero-Developer Intervention)  
**Platform Slogan:** *One body. Every brand. The right fit.*

---

## 1. Operational Overview

This runbook provides non-developer support personnel and operations managers with step-by-step procedures for managing pilot fashion merchants, supporting customer inquiries, responding to integration errors, and executing data compliance workflows.

---

## 2. Standard Operating Procedures (SOP)

### SOP-01: Merchant Onboarding & Account Provisioning
1. **Access Request:** Merchant signs pilot agreement. Operations creates an entry in `public.brands` and `public.brand_accounts`.
2. **Invitation:** Send merchant administrator an invitation link to `/brand-portal/onboarding`.
3. **Assisted Walkthrough:**
   - Verify brand profile and sizing unit preference (`cm` vs `in`).
   - Guide merchant through connecting their Shopify store (`/api/integrations/shopify/authorize`) or Adobe Commerce REST token.
   - Instruct merchant to issue a Partner API key in the onboarding wizard and save the key securely.
   - Run initial catalog sync. Confirm that all imported products are initialized as `unverified`.
   - Assist technical apparel staff in completing physical garment measurements for at least 5 core styles before activating pilot recommendations.
   - Execute a test recommendation in the onboard sandbox to verify sizing output.

### SOP-02: Customer Support & Sizing Guidance
1. **Shopper Inquiry:** Customer contacts `support@fitly.fashion` stating that a recommended size felt tighter or looser than expected.
2. **Review Profile (Without Viewing Raw Biometrics):**
   - Check if customer has verified manual measurements saved or is using estimated data.
   - Check the product's confidence tier (High, Moderate, Low).
   - If product is Low confidence or unverified, notify the merchant technical apparel team to update physical measurements.
3. **Feedback Submission:** Guide customer to `/dashboard/fit-feedback` to log the fit issue. Explain that the Personalization Engine will automatically adapt future sizing for their unique drape preference.

### SOP-03: Integration & Webhook Failure Triage
When an external webhook fails to deliver or throws an error:
1. **Locate Failed Event:** Open the Admin Console at `/admin/integrations/failures`.
2. **Inspect Error Log:** Review the `error_message`, `attempt_count`, and `payload`.
3. **Retry Procedure:**
   - For transient network timeouts (`ECONNRESET`, `504 Gateway Timeout`), click **Retry Event**. FITLY uses exponential backoff up to 5 attempts.
   - For invalid HMAC errors (`401 Unauthorized`), notify the merchant that their webhook secret in Shopify/Magento does not match their Brand Portal settings.
4. **Dead-Letter Queue:** Events failing after 5 attempts are marked `dead_lettered`. Operations can inspect and replay them manually once the retailer resolves their endpoint issue.

### SOP-04: Customer Right-to-Erasure (GDPR Art. 17 / CCPA)
1. **Self-Service Path (Preferred):** Instruct the customer to navigate to **Dashboard > Settings > Privacy & Data Rights**, type `"DELETE MY DATA"` and confirm. The system immediately executes `anonymize_and_delete_user_data()`:
   - Permanently deletes `body_measurements` and `body_measurement_history`.
   - Permanently deletes `user_fit_preferences` and `fit_prediction_adjustments`.
   - Permanently deletes `fit_recommendations` and `product_link_analyses`.
   - Disassociates `fit_feedback` by setting `user_id = NULL` and `feedback_notes = '[DELETED_USER_FEEDBACK]'`.
   - Deletes `profiles` record and revokes auth token.
2. **Manual Support Request:** If customer submits an email request, verified Operations personnel can trigger deletion via the administrative endpoint using the user's ID.

### SOP-05: Customer Consent Revocation
1. Customer can revoke access granted to specific partner stores from **Dashboard > Settings**.
2. Upon revocation, any partner API query referencing that customer token is immediately denied with HTTP 403 Forbidden.

---

## 3. Incident Escalation & Response Matrix

| Severity Level | Example Scenario | Immediate Action | Escalation Pathway | Target Resolution Time |
|---|---|---|---|---|
| **Severity 1 (P1)** | Platform down; `/api/health` returning 503; Database pool exhausted; Sizing engine throwing unhandled errors | 1. Check `/api/health`<br>2. Promote previous stable deployment in Vercel<br>3. Check Supabase cluster status | Phone call to On-Call SRE Engineer via PagerDuty; Post status update to `#incidents-p1` | **< 15 minutes** |
| **Severity 2 (P2)** | Webhook delivery queue delayed > 15 minutes; Rate limiter fail-closed triggering on valid traffic | 1. Check `/admin/integrations`<br>2. Inspect rate limiter logs<br>3. Trigger queue reprocessing | Slack alert to `#alerts-production`; Escalate to Integration Lead | **< 1 hour** |
| **Severity 3 (P3)** | Single merchant product sync failing; Missing dimensional attributes on imported style | 1. Contact merchant technical team<br>2. Mark affected product as `unverified` | Email ticket to Merchant Success Manager | **< 24 hours** |

---

## 4. Disaster Recovery & Zero-Downtime Rollback

### Instant Edge Rollback (Vercel)
1. Open the Vercel Dashboard for the FITLY project.
2. Navigate to **Deployments**.
3. Select the deployment prior to the regression.
4. Click **Promote to Production**. Rollback completes at the edge in seconds.

### Database Point-In-Time Recovery (PITR)
1. In Supabase Dashboard, navigate to **Database > Backups > Point in Time**.
2. Select timestamp 5 minutes prior to the incident.
3. Restore to staging target, verify data integrity via `FITLY_DATABASE_RECOVERY.md`, then repoint connection string.

