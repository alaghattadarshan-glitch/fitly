# FITLY — Privacy Governance, GDPR/CCPA Compliance & Data Retention Policy

**Document Version:** 1.0.0  
**Stage:** Stage 11 (Enterprise Deployment, Security Hardening & Production Readiness)  
**Classification:** Legal, Compliance & Data Governance Specification  
**Slogan:** *One body. Every brand. The right fit.*

---

## 1. Principles of Privacy by Design

FITLY's core mission is to provide accurate clothing size recommendations while treating customer body measurements as sensitive personal data.

### Core Tenets
1. **Manual Measurement Sovereignty:** Manual body measurement entry is the primary, canonical customer journey. The AI scanner is strictly optional.
2. **Zero Raw Measurement Exposure:** Raw customer measurements are never shared with fashion brands, retail partners, third-party advertisers, or external APIs.
3. **Transparent Aggregation:** B2B brand analytics display aggregate returns and fit complaints only. If an aggregate cohort has fewer than 20 customers, fit statistics are strictly suppressed to prevent fingerprinting.
4. **Instant Self-Service Portability & Erasure:** Users can export their full data archive or permanently delete their account with a single click from their dashboard settings.

---

## 2. Customer Privacy Rights & Self-Service Workflows

### 2.1 Right of Access & Data Portability (GDPR Art. 15 & 20)
- **Endpoint:** `GET /api/v1/user/export`
- **Server Action:** `exportUserDataAction()` in `src/app/actions/privacyActions.ts`.
- **Archive Contents:**
  - Account Profile (`id`, `email`, `unit_preference`, created timestamp).
  - Current Body Measurements (`chest_cm`, `waist_cm`, `hips_cm`, `inseam_cm`, etc.).
  - Historical Body Measurement Revisions.
  - Sizing Recommendation History & Computed Compatibility Scores.
  - Submitted Fit Feedback & Outcome Evaluations.
  - Partner Store Consent Tokens.
- **Delivery Format:** Machine-readable JSON download with timestamped filename (`fitly-data-export-[date].json`).

### 2.2 Right to Erasure / "Right to be Forgotten" (GDPR Art. 17)
- **UI Location:** User Dashboard $\to$ Settings $\to$ Privacy & Data Rights.
- **Safety Mechanism:** Requires the user to explicitly type the confirmation phrase `"DELETE MY DATA"` to prevent accidental loss.
- **Server Action:** `deleteUserAccountAction(confirmationText)` executing the hardened Security Definer routine:
  ```sql
  SELECT public.anonymize_and_delete_user_data(auth.uid());
  ```
- **Execution Cascade:**
  1. `body_measurements` records are permanently deleted.
  2. `body_measurement_history` records are permanently deleted.
  3. `fit_recommendations` records for the user are permanently deleted.
  4. `fit_feedback` records have their `user_id` set to `NULL` (anonymized) to preserve aggregate brand return metrics without any connection to the user.
  5. Audit entry is recorded in `privacy_audit_logs`.
  6. The `profiles` record is purged, and the user session is revoked.

### 2.3 Consent Withdrawal & Partner Token Revocation
- **Action:** `revokeCustomerConsentAction(consentTokenId)`.
- Users can revoke access granted to specific retail partner stores. Once revoked, partner API calls referencing that user token are immediately rejected with HTTP 403 Forbidden.

---

## 3. Data Retention & Lifecycle Schedules

| Data Classification | Storage Location | Retention Period | Deletion / Anonymization Trigger |
|---|---|---|---|
| **User Profile & Credentials** | `auth.users`, `public.profiles` | Duration of active account | Hard deleted upon user deletion request |
| **Current Body Measurements** | `public.body_measurements` | Duration of active account | Hard deleted upon user deletion request |
| **Measurement History Log** | `public.body_measurement_history` | 24 months rolling or until account deletion | Hard deleted upon account deletion |
| **Recommendation History** | `public.fit_recommendations` | 12 months rolling | Automatically purged or deleted with user |
| **Customer Fit Feedback** | `public.fit_feedback` | Indefinite (anonymized) | De-identified (`user_id = NULL`) upon deletion |
| **Temporary Scanner Photos** | Client browser memory only | Session only (ephemeral) | Discarded immediately after landmark inference; never uploaded to server |
| **System Privacy Audit Logs** | `public.privacy_audit_logs` | 36 months | Retained for regulatory compliance audits |
| **Webhook Delivery Event Logs**| `public.integration_events` | 90 days rolling | Automated rolling archival |

---

## 4. Biometric Data Handling Specifics

FITLY's optional AI camera measurement tool:
- **No Server Photo Storage:** Video frames captured via WebRTC/HTML5 Camera API are processed entirely in client-side WebAssembly/WebGL models.
- **Zero Facial Recognition:** The scanning model identifies non-biometric silhouette contour coordinates only.
- **Immediate Discard:** As soon as coordinate measurements (cm/inches) are derived, the raw image buffer is dereferenced and garbage collected by the browser.
- **Explicit Permission:** Camera access is protected by browser permission prompts and restricted by `Permissions-Policy: camera=(self), microphone=(), geolocation=()`.

