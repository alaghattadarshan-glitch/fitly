# FITLY Stage 12.7: Vercel Staging Deployment Report

**Component:** Application Hosting & Edge Routing  
**Target Provider:** Vercel (Edge & Serverless Node.js Runtime)  
**Current Status:** `BLOCKED` (Awaiting Vercel CLI authentication / GitHub CI linkage)  
**Application Framework:** Next.js 16.4.4 (Turbopack)  
**Build Health:** 90 routes compiled cleanly (0 errors, 3 legacy image warnings)

---

## 1. Executive Summary

FITLY is engineered for deployment on Vercel utilizing Next.js 16 serverless and edge functions, cache components, partial prerendering, and security middleware.

In the local environment, external deployment is classified as **`BLOCKED`** because the Vercel CLI is unauthenticated and no automated CI/CD token (`VERCEL_TOKEN`) has been configured. However, the local production build and compilation pipeline has been executed and validated:
- TypeScript check (`npx tsc --noEmit`): **0 errors**
- Next.js Turbopack build (`next build`): **90 / 90 routes compiled cleanly** in 1.3s
- Full automated test suite (`npm test`): **179 / 179 tests passing** across 16 test suites

---

## 2. Route & Runtime Inventory

The production build compiles 90 total routes across 3 execution categories:

| Execution Category | Route Count | Key Endpoints |
|---|---|---|
| **Static Pre-rendered (○)** | 59 | `/`, `/about`, `/features`, `/how-it-works`, `/pricing`, `/privacy`, `/terms`, `/login`, `/signup`, `/dashboard`, `/dashboard/body-profile`, `/brand-portal` |
| **Partial Prerendered (◐)** | 9 | `/dashboard/fit-feedback/new/[id]`, `/find-my-size/results/[id]`, `/recommend/[id]`, `/brand-portal/pilot-metrics`, `/brands/[slug]` |
| **Dynamic Server-Rendered (ƒ)** | 22 | `/api/health`, `/api/ready`, `/api/live`, `/api/v1/fit/recommend`, `/api/v1/events/*`, `/api/webhooks/*`, `/auth/callback` |

---

## 3. Production Health Probes & Readiness Endpoints

FITLY includes Kubernetes/cloud-native health probes:

### 3.1 `/api/health` (Liveness Probe)
- Verifies process uptime, node memory usage, and basic runtime availability.
- Returns `200 OK` with JSON payload `{ status: "ok", timestamp: "..." }`.

### 3.2 `/api/ready` (Readiness Probe)
- Verifies database connectivity and dependency readiness before routing live customer traffic.
- Checks Neon connection pool (or Supabase if dual-backend mode active) and Redis rate limiter responsiveness.
- Returns `200 OK` if dependencies are responsive, or `503 Service Unavailable` during cold maintenance.

---

## 4. Environment Variables Specification

The Vercel staging deployment requires the following environment variables configured under Project Settings $\to$ Environment Variables:

| Variable | Target Environment | Purpose |
|---|---|---|
| `DATABASE_URL` | Staging, Production | Neon pooled connection string (`postgres://...-pooler...`) |
| `NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY` | Staging, Production | Public Clerk API key (`pk_test_...` or `pk_live_...`) |
| `CLERK_SECRET_KEY` | Staging, Production | Private Clerk secret key (`sk_test_...` or `sk_live_...`) |
| `CLERK_WEBHOOK_SECRET` | Staging, Production | Svix webhook signing secret (`whsec_...`) |
| `UPSTASH_REDIS_REST_URL` | Staging, Production | Upstash Redis REST endpoint |
| `UPSTASH_REDIS_REST_TOKEN` | Staging, Production | Upstash Redis REST authorization token |
| `NEXT_PUBLIC_APP_URL` | Staging, Production | Canonical URL (e.g., `https://staging.fitly.fashion`) |
| `NODE_ENV` | Staging, Production | `production` |
| `USE_SUPABASE_BACKEND` | Optional | Set to `"true"` ONLY if emergency rollback to Supabase is triggered |

---

## 5. Deployment Runbook for Project Owner

To deploy FITLY to Vercel Staging:

### Option A: GitHub CI/CD Integration (Recommended)
1. Push repository commits to the main Git repository (e.g., `github.com/[org]/fitly`).
2. Log into [Vercel Dashboard](https://vercel.com).
3. Import the `fitly` repository.
4. Set Build Command: `next build` (Framework Preset: Next.js).
5. Configure the environment variables listed in Section 4.
6. Deploy the `staging` or `main` branch.

### Option B: Vercel CLI Manual Deployment
1. From terminal with network access:
   ```bash
   vercel login
   vercel link --project fitly
   vercel env pull .env.staging.local
   vercel --build-env NODE_ENV=production
   ```
2. Verify live deployment URL:
   ```bash
   curl -I https://[deployment-domain].vercel.app/api/health
   # Expected: HTTP/2 200 OK
   ```
