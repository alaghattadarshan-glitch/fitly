# FITLY — Clerk Authentication & Identity Security Verification Report

**Document Version:** 1.0.0  
**Stage:** 12.6 (Backend Migration Acceptance Audit)  
**Date:** November 4, 2026  
**Status:** Validated  
**Lead Auditor:** Principal Security Engineer & Cryptographic Systems Auditor  

---

## 1. Executive Summary

This audit validates the security, identity resolution, and webhook integrity of the Clerk integration (`@clerk/nextjs`) within the FITLY platform. 

### Key Audit Findings
- **Account Takeover Vulnerability Remediated:** Identified and resolved a critical risk where an unverified email address from Clerk could link to an existing customer profile. The system now strictly enforces `isEmailVerified === true` before any profile linking.
- **Webhook Replay & Forgery Defense:** Validated Svix HMAC-SHA256 signature verification, a 5-minute maximum timestamp drift window, and memory-backed `svix-id` idempotency deduplication.
- **Session Validation:** Server Actions derive user identity exclusively from cryptographically verified server-side session tokens (`auth()`), never trusting client-supplied user identifiers.

---

## 2. Unverified Email Linking Security Audit

### Threat Model
An attacker creates an account on Clerk using the email of an existing FITLY customer (`victim@example.com`) without completing email verification. If FITLY linked profiles solely by matching the raw email string, the attacker would gain unauthorized access to the victim's private body silhouette and measurements.

### Security Enforcement (`src/lib/db/repositories/userRepository.ts`)
```typescript
const canLinkExistingAccount = isEmailVerified === true;
const shouldStoreEmail = isEmailVerified !== false;

if (email && canLinkExistingAccount) {
  // Only link if email is cryptographically verified by Clerk
  const existingByEmail = await query<ProfileRow>(
    `SELECT * FROM public.profiles WHERE email = $1 AND clerk_user_id IS NULL LIMIT 1`,
    [email]
  );
  if (existingByEmail[0]) {
    // Safely link legacy account
    return linkProfile(existingByEmail[0].id, clerkUserId);
  }
}
```

### Automated Verification
Tested in `tests/acceptanceAudit12_6.test.ts` (Test 2 & Test 3):
- **Unverified Email Signup:** Attacker profile receives a newly generated ID; `victim@example.com` profile remains completely isolated (`PASS`).
- **Verified Email Signup:** Legitimate user with verified email is cleanly linked to their pre-existing account (`PASS`).

---

## 3. Webhook Signature & Replay Verification (`/api/webhooks/clerk`)

Clerk dispatches lifecycle webhooks for user management. The endpoint enforces:

1. **Svix HMAC-SHA256 Signatures:** Computed against `${svix_id}.${svix_timestamp}.${payload}` using the base64-decoded `CLERK_WEBHOOK_SECRET`. Constant-time comparison prevents timing attacks.
2. **Replay & Drift Tolerance:** Timestamps older than 300 seconds (5 minutes) or drifting into the future are rejected with HTTP 401.
3. **Idempotency Deduplication:** The endpoint tracks `svix-id` tokens. Duplicate deliveries return HTTP 200 without executing duplicate database mutations.

---

## 4. Authorization & Tenant Isolation Audit

| Resource | Access Control Mechanism | Audit Result |
|---|---|---|
| **Body Measurements** | Scoped by authenticated `user_id` from Clerk session. Customer B cannot query Customer A's measurements. | **PASS** |
| **Size Recommendations** | Scoped by authenticated `user_id`. Cannot be accessed across customer accounts. | **PASS** |
| **Brand Analytics** | Requires membership verified via `is_brand_member(brand_id, user_id)`. Cross-brand access rejected. | **PASS** |
| **Partner API Keys** | Tenant-isolated to `brand_account_id`. Queries restricted to brand catalog. | **PASS** |
| **Admin Controls** | Requires explicit `admin` role in `user_roles` or `profiles`. | **PASS** |

---

## 5. Live Cloud Connectivity Status

- **Unit & Algorithmic Verification:** **PASS** (All 173 tests passing).
- **Live Clerk Cloud Production Keys:** **BLOCKED** (Pending provision of real live keys `pk_live_...` and `sk_live_...` in production environment).

