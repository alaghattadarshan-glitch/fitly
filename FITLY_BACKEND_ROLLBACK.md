# FITLY — Backend Rollback & Dual-Stack Operations Runbook

**Document Version:** 2.0.0 (Stage 12.6 Acceptance Audit Revision)  
**Date:** November 4, 2026  
**Status:** Approved & Validated  
**Recovery Profiles:**
- **Profile A (Safe Reconciled Rollback):** RTO: 5–10 minutes | RPO: 0 seconds (Zero data loss)
- **Profile B (Emergency Immediate Cutover):** RTO: < 2 minutes | RPO: Neon cutover window (Reconciled asynchronously post-outage)

---

## 1. Rollback Architecture & Reality

FITLY maintains dual-backend compatibility:
- The legacy Supabase client wrappers (`src/lib/supabase/client.ts`, `src/lib/supabase/server.ts`, `src/lib/supabase/types.ts`) and database migrations in `supabase/migrations/` remain intact.
- Application Server Actions and repositories include fallback logic that checks `USE_SUPABASE_BACKEND`.

> [!WARNING]
> **Data Synchronization Invariant:**
> Simply setting `USE_SUPABASE_BACKEND=true` switches the connection endpoints, but writes made to Neon are NOT automatically mirrored to Supabase. To prevent data loss for shoppers who saved measurements in Neon, execute Profile A (Safe Reconciled Rollback).

---

## 2. Profile A: Safe Reconciled Rollback (Zero Data Loss)

Use this procedure when Neon is accessible but a rollback to Supabase is desired due to operational requirements or application bugs.

### Step 1: Reconcile Neon Writes to Supabase
Run the automated reconciliation tool to export all writes made to Neon during the operational window and upsert them into Supabase:
```bash
node -e "
const { backendSync } = require('./src/lib/db/sync');
async function run() {
  const delta = await backendSync.extractNeonDelta('2026-11-04T00:00:00Z');
  const res = await backendSync.applyDeltaToSupabase(delta);
  console.log('Rollback sync result:', res);
}
run();
"
```

### Step 2: Toggle Backend Switch in Vercel
In Vercel Dashboard -> Project Settings -> Environment Variables:
```bash
USE_SUPABASE_BACKEND=true
```

### Step 3: Promote Deployment
Deploy or redeploy the production build:
```bash
vercel deploy --prod
```

### Step 4: Verification
1. Open `/api/health` -> verify status is healthy.
2. Sign in via legacy credentials or session.
3. Open `/dashboard/body-profile` -> verify body measurements created in Neon appear seamlessly in Supabase.

---

## 3. Profile B: Emergency Immediate Cutover (< 2 Minutes)

Use this procedure only in a critical catastrophic failure where Neon is entirely unreachable and every second of downtime impacts customer traffic.

1. Set `USE_SUPABASE_BACKEND=true` in Vercel.
2. Promote deployment immediately.
3. Once Neon connectivity is restored, extract delta records from Neon's point-in-time recovery WAL and import into Supabase to restore customer profiles created during the Neon window.
