# FITLY — Production Deployment Architecture & Operational Runbook

**Document Version:** 1.0.0  
**Stage:** Stage 11 (Enterprise Deployment, Security Hardening & Production Readiness)  
**Classification:** Operational Runbook & Production Guide  
**Platform Slogan:** *One body. Every brand. The right fit.*

---

## 1. Executive Overview & Deployment Architecture

FITLY is a hybrid edge/serverless Next.js 16 application running with App Router, Turbopack, and TypeScript 5+, backed by a managed Supabase PostgreSQL cluster with Row-Level Security (RLS) and Security Definer routines.

```mermaid
graph TD
    Client["User Browser / Mobile Device / Partner Webhook"] --> Cloudflare["Cloudflare Edge CDN / WAF / SSL Termination"]
    Cloudflare --> NextServer["Next.js 16 App Router (Node.js 20+ / Vercel Edge/Serverless)"]
    NextServer --> Middleware["Next.js Middleware (Security Headers, Rate Limiting)"]
    Middleware --> RouteHandlers["API Routes & Webhook Receivers (/api/*)"]
    Middleware --> SSR_RSC["React Server Components & Server Actions"]
    RouteHandlers --> SupabaseDB["Supabase Managed PostgreSQL (RLS, Indexes, RPC Functions)"]
    SSR_RSC --> SupabaseDB
    NextServer --> Observability["Observability (Structured JSON Logger, Sentry / DataDog)"]
```

### Hosting Platform Support

1. **Vercel Enterprise / Pro (Primary):**
   - Zero-config integration with Next.js 16.
   - Built-in edge routing, preview deployments, automatic branch aliasing.
   - Environment variables injected via Vercel Project Settings with distinct Production, Preview, and Development scopes.
2. **Containerized Linux / Docker / Kubernetes (Self-Hosted Fallback):**
   - Multi-stage Docker build utilizing Node.js 20 Alpine.
   - Standalone output configured via Next.js `output: 'standalone'`.
   - Health, readiness, and liveness endpoints at `/api/health`, `/api/ready`, and `/api/live`.

---

## 2. Environment Variables & Secret Configuration

FITLY strictly validates all configuration at process startup via `src/lib/env.ts` using type-safe parsing and default fallback fallthroughs. Server-only secrets are guarded by `assertServerSecret()` and are prohibited from client-side bundles.

| Variable Name | Required | Default / Format | Scope | Purpose |
|---|---|---|---|---|
| `NODE_ENV` | Yes | `development` / `production` / `test` | Server / Client | Runtime environment selector |
| `NEXT_PUBLIC_APP_URL` | Yes | `http://localhost:3000` | Server / Client | Canonical application base URL for OAuth callbacks, CORS, and email links |
| `NEXT_PUBLIC_SUPABASE_URL` | Yes | `https://*.supabase.co` | Server / Client | Supabase PostgreSQL REST & Auth Gateway URL |
| `NEXT_PUBLIC_SUPABASE_ANON_KEY` | Yes | JWT (Anon key) | Server / Client | Public anonymous API key guarded by RLS policies |
| `SUPABASE_SERVICE_ROLE_KEY` | Conditional | JWT (Service Role) | Server Only | High-privilege key for background migrations and system jobs. Never exposed to browser |
| `ENCRYPTION_SECRET` | Recommended | 32+ char hex / base64 | Server Only | Salt for cryptographic hashing and integration credentials |
| `RATE_LIMIT_MAX_REQUESTS` | No | `300` | Server Only | Base sliding-window rate limit per IP per minute |
| `LOG_LEVEL` | No | `info` (`debug` in dev) | Server Only | Minimum severity log filter |

---

## 3. Pre-Deployment Verification Checklist

Before triggering a production deployment, ensure the following commands pass with zero failures:

```bash
# 1. Static Type Checking
npx tsc --noEmit

# 2. Linting and Code Quality (ESLint)
npm run lint

# 3. Automated Test Suite (131 tests across 6 suites)
npm test

# 4. Performance & Latency Benchmarks
npx tsx tests/performance.bench.ts

# 5. Production Build & Static Prerendering (85 routes)
npm run build
```

---

## 4. Deployment Runbooks

### Option A: Deployment via Vercel (Recommended)

1. **Connect Repository:**
   Connect the GitHub repository to Vercel via the Vercel Dashboard.
2. **Configure Environment Variables:**
   Add `NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_ANON_KEY`, `SUPABASE_SERVICE_ROLE_KEY`, and `NEXT_PUBLIC_APP_URL` in **Settings > Environment Variables**.
3. **Build & Output Settings:**
   - Framework Preset: `Next.js`
   - Build Command: `npm run build`
   - Output Directory: `.next`
   - Install Command: `npm install`
4. **Trigger Deployment:**
   - Push to `main` branch or use the Vercel CLI:
     ```bash
     vercel --prod
     ```

### Option B: Deployment via Docker / Container

1. **Build Container Image:**
   ```bash
   docker build -t fitly-web:v1.0.0 .
   ```
2. **Execute Container with Environment Variables:**
   ```bash
   docker run -d \
     -p 3000:3000 \
     -e NODE_ENV=production \
     -e NEXT_PUBLIC_APP_URL="https://app.fitly.com" \
     -e NEXT_PUBLIC_SUPABASE_URL="https://your-project.supabase.co" \
     -e NEXT_PUBLIC_SUPABASE_ANON_KEY="your-anon-key" \
     -e SUPABASE_SERVICE_ROLE_KEY="your-service-role-key" \
     --name fitly-production \
     fitly-web:v1.0.0
   ```
3. **Probe Liveness & Readiness:**
   ```bash
   curl -f http://localhost:3000/api/live
   curl -f http://localhost:3000/api/ready
   curl -f http://localhost:3000/api/health
   ```

---

## 5. Zero-Downtime Rollback Procedure

In the event of an unanticipated regression or incident in production:

1. **Instant Vercel Instant Rollback:**
   - Navigate to **Deployments** in the Vercel Dashboard.
   - Select the previous stable deployment (e.g., previous git commit SHA).
   - Click **Promote to Production**. Rollback takes effect at the edge within seconds.
2. **Containerized Rollback:**
   - Repoint Kubernetes Deployment image tag or container load balancer to the previous stable release tag:
     ```bash
     kubectl set image deployment/fitly-web fitly-web=fitly-web:v0.10.0
     kubectl rollout status deployment/fitly-web
     ```
3. **Database Rollback Compatibility:**
   - Database migrations in FITLY are strictly **additive and backwards-compatible**.
   - No columns are dropped in the same release cycle that modifies business logic.
   - If a rollback is initiated, the previous version of the codebase will continue to function normally against the current database schema.

