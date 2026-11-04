# FITLY — Database Migration & Data Cutover Runbook

**Document Version:** 1.0.0  
**Stage:** 12.5 (Complete Backend Migration)  
**Date:** November 4, 2026  
**Status:** Approved  
**Target Window:** Controlled Maintenance Window (Estimated Duration: 15 minutes)

---

## 1. Migration Overview

This runbook guides DevOps engineers through executing the live database migration from Supabase to Neon PostgreSQL without data loss or user downtime.

---

## 2. Pre-Migration Checklist (T-24 Hours)

- [ ] Verify Neon project `fitly-production` is provisioned and healthy.
- [ ] Verify `DATABASE_URL` is populated in Vercel preview environments.
- [ ] Run dry-run migration against staging Neon branch:
  ```bash
  psql "$STAGING_DATABASE_URL" -f src/lib/db/migrations/001_initial_neon_schema.sql
  ```
- [ ] Run automated migration test suite:
  ```bash
  npm test tests/backendMigration.test.ts
  ```
- [ ] Take final manual snapshot backup of Supabase PostgreSQL database.

---

## 3. Step-by-Step Cutover Procedure

### Step 1: Set Maintenance Mode Banner (T-00:00)
Notify users of a brief 5-minute scheduled read-only window.

### Step 2: Extract Historical Data from Supabase (T+00:02)
Dump table contents in dependency order (excluding Supabase internal auth schemas):
```bash
pg_dump "$SUPABASE_DB_URL" \
  --schema=public \
  --data-only \
  --no-owner \
  --no-privileges \
  -t brands \
  -t size_charts \
  -t products \
  -t garment_measurements \
  -t profiles \
  -t body_measurements \
  -t body_measurement_history \
  -t fit_recommendations \
  -t fit_feedback \
  -t brand_accounts \
  -t brand_members \
  -t retailer_integrations \
  -f /tmp/fitly_supabase_data.sql
```

### Step 3: Apply Schema to Neon PostgreSQL (T+00:05)
```bash
psql "$DATABASE_URL" -f src/lib/db/migrations/001_initial_neon_schema.sql
```

### Step 4: Import Data into Neon (T+00:07)
```bash
psql "$DATABASE_URL" -f /tmp/fitly_supabase_data.sql
```

### Step 5: Verify Row Counts & Referential Integrity (T+00:10)
Execute sanity query:
```sql
SELECT 'profiles' as tbl, count(*) FROM public.profiles
UNION ALL
SELECT 'brands', count(*) FROM public.brands
UNION ALL
SELECT 'products', count(*) FROM public.products
UNION ALL
SELECT 'body_measurements', count(*) FROM public.body_measurements
UNION ALL
SELECT 'fit_recommendations', count(*) FROM public.fit_recommendations;
```
Ensure row counts match between Supabase and Neon.

### Step 6: Deploy Application with Neon Active (T+00:12)
Set environment variable in Vercel:
```bash
USE_SUPABASE_BACKEND=false
```
Promote deployment to production.

### Step 7: Post-Migration Health Check (T+00:14)
1. Query `/api/health` -> verify status is healthy.
2. Query `/api/ready` -> verify database readiness check returns 200 OK.
3. Test manual body measurement save on `/dashboard/body-profile`.
4. Test size recommendation on `/recommend/prod-zara-tshirt`.
5. Remove maintenance banner. Cutover complete.

