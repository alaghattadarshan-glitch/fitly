# FITLY — Backend Security & Data Protection Architecture

**Document Version:** 1.0.0  
**Stage:** 12.5 (Complete Backend Migration)  
**Date:** November 4, 2026  
**Status:** Validated  
**Architect:** Principal Application Security Engineer

---

## 1. Security Architecture & Threat Model

With the migration from Supabase to Neon PostgreSQL + Clerk + Upstash Redis, the security posture is organized as follows:

| Threat Vector | Mitigation Strategy | Implementation Location |
|---|---|---|
| **SQL Injection** | 100% Parameterized queries across all repositories. No raw string concatenation in SQL. | `src/lib/db/client.ts` & `src/lib/db/repositories/*.ts` |
| **Credential Stuffing** | Sliding-window atomic rate limiting via Upstash Redis (`authRateLimiter`, 60 req/min). | `src/lib/security/rateLimiter.ts` |
| **Fail-Closed Policy** | Invariant: Auth endpoints and credential verification FAIL CLOSED if rate limiter backend is down. | `src/lib/security/rateLimiter.ts:checkDistributed` |
| **Webhook Forgery** | Svix-compliant HMAC-SHA256 signature verification with 5-minute timestamp tolerance check. | `src/lib/auth/clerk.ts:verifyClerkWebhookSignature` |
| **Data Breach / Biometrics** | Strict customer privacy: Camera frames analyzed 100% locally in-browser via WebAssembly; no photos stored on servers. | `src/lib/vision/poseAnalysis.ts` |
| **GDPR Deletion** | True cascade purging of profile and biometric measurements + anonymization of aggregate returns feedback. | `src/app/actions/privacyActions.ts` |
| **Tenant Isolation** | Brand portal queries require authenticated brand account membership; cross-tenant access blocked. | `src/lib/db/repositories/analyticsRepository.ts` |

---

## 2. Parameterized Query Guarantee

All Neon PostgreSQL queries execute through parameterized inputs (`$1, $2, ...`):

```typescript
// SECURE PATTERN ENFORCED
export async function query<T>(sqlText: string, params: unknown[] = []): Promise<T[]> {
  const pool = getDbPool();
  const res = await pool.query(sqlText, params);
  return res.rows as T[];
}
```

Dynamic field names in update queries are checked against strict schema whitelists and mapped directly to numbered placeholders.

---

## 3. Distributed Rate Limiting (Upstash Redis)

- Distributed rate limiting prevents brute force and denial of service across distributed Vercel serverless edges.
- Atomic sliding-window implementation uses Redis sorted sets (`ZADD`, `ZREMRANGEBYSCORE`, `ZCARD`, `EXPIRE`).
- If an attacker tampers with or floods the Redis instance, sensitive endpoints (such as `/login`, `/signup`, and `/api/v1/fit/recommend`) **FAIL CLOSED** (`isAllowed: false`), preventing unauthorized brute force.

---

## 4. Encryption Standards

- **In-Transit:** TLS 1.3 enforced for all database connections (`?sslmode=require`), Upstash Redis calls (HTTPS REST), and Clerk identity sessions (HTTPS).
- **At-Rest:** Neon uses AES-256 encrypted NVMe storage. Sensitive integration secrets (Shopify access tokens, Magento bearer secrets) are encrypted before storage.

