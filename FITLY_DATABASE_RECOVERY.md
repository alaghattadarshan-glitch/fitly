# FITLY — Database Backup, Recovery & Disaster Management Plan

**Document Version:** 1.0.0  
**Stage:** Stage 11 (Enterprise Deployment, Security Hardening & Production Readiness)  
**Database Engine:** PostgreSQL 15+ (Supabase Managed Cluster)  
**Classification:** Disaster Recovery & Database Administration Runbook

---

## 1. Backup Strategy & Objectives

FITLY stores user anthropometric measurements, brand sizing specifications, garment ease matrices, and retailer integration sync events. The database backup strategy is designed to achieve enterprise-grade durability and business continuity.

### Service Level Objectives
- **Recovery Point Objective (RPO):** < 5 minutes (Point-in-Time Recovery via Write-Ahead Logs).
- **Recovery Time Objective (RTO):** < 30 minutes for full cluster restoration.
- **Backup Retention:** 30 days for daily logical backups; 7 days for continuous WAL streaming.

---

## 2. Backup Architecture

```mermaid
graph TD
    PrimaryDB["Supabase Managed PostgreSQL Cluster"] --> WAL["Continuous Write-Ahead Log (WAL) Archiving"]
    WAL --> S3_WAL["Secure Cloud Storage (S3 / GCS - Retained 7 Days)"]
    PrimaryDB --> DailyDump["Daily pg_dump Logical Snapshots (02:00 UTC)"]
    DailyDump --> S3_Dump["Encrypted Storage (AES-256 - Retained 30 Days)"]
    PrimaryDB --> Standby["Multi-AZ Read Standby (High Availability)"]
```

### Automated Backup Mechanisms
1. **Continuous WAL Archiving (PITR):**
   - Every transaction committed to PostgreSQL is continuously archived to encrypted object storage.
   - Allows restoring the database to any millisecond within the retention window.
2. **Daily Logical Snapshots (`pg_dump`):**
   - Scheduled daily at 02:00 UTC during off-peak traffic.
   - Generates schema and data snapshots in custom compressed format (`.dump`).
3. **Pre-Migration Safety Snapshots:**
   - Mandatory manual snapshot created immediately before applying any new migration script.

---

## 3. Migration Management & Version Control

All database schema modifications are managed exclusively through versioned SQL scripts in `supabase/migrations/`.

### Migration Inventory (Stages 1–11)
1. `20261102000000_create_profiles.sql` — User profiles and authentication triggers.
2. `20261102000001_create_body_measurements.sql` — User body measurements, measurement history, and unit preferences.
3. `20261102000002_create_brands_and_sizing.sql` — Brands, product categories, and size charts.
4. `20261103000000_create_garment_measurements.sql` — Verified garment dimensional specifications and ease standards.
5. `20261103000001_create_fit_recommendations.sql` — Fit recommendation logs, scores, and sizing rule RPC functions.
6. `20261103000002_create_product_links.sql` — Retailer URL cache, product imports, and link metadata.
7. `20261103000003_create_fit_feedback.sql` — Customer post-purchase fit outcomes and calibration feedback.
8. `20261103000004_create_brand_analytics.sql` — B2B brand portal memberships, return rate analytics, and category rollups.
9. `20261104000000_enterprise_integrations.sql` — Retailer partner API keys, webhook logs, sync status, and event queues.
10. `20261104000001_security_hardening.sql` — Privacy audit logging, customer deletion requests, and `anonymize_and_delete_user_data()` RPC.

### Migration Application Procedure
```bash
# Apply pending migrations locally or in staging:
npx supabase db push

# Generate migration diff:
npx supabase db diff -f migration_name

# Verify migration status:
npx supabase migration list
```

---

## 4. Disaster Recovery & Restoration Procedures

### 4.1 Point-in-Time Recovery (PITR) via Supabase Dashboard
1. Open the Supabase Project Dashboard and navigate to **Database > Backups > Point in Time**.
2. Select the desired restore timestamp (e.g., 5 minutes prior to incident occurrence).
3. Confirm destination project (recommend restoring to a separate staging instance first for verification).
4. Initiate restoration. Monitor restoration progress via the dashboard.

### 4.2 Manual Command-Line Restore via `pg_restore`
```bash
# 1. Terminate active application connections (prevent conflicting transactions)
psql "$DATABASE_URL" -c "
  SELECT pg_terminate_backend(pid) 
  FROM pg_stat_activity 
  WHERE datname = current_database() AND pid <> pg_backend_pid();"

# 2. Restore schema and data from encrypted dump file
pg_restore \
  --clean \
  --if-exists \
  --no-owner \
  --no-privileges \
  --dbname="$DATABASE_URL" \
  fitly_backup_latest.dump
```

---

## 5. Post-Restore Data Integrity Verification

Immediately following a database restoration or major migration, execute the following SQL verification script:

```sql
-- 1. Verify table row count sanity
SELECT 
  'profiles' AS table_name, count(*) AS count FROM profiles
UNION ALL
SELECT 'body_measurements', count(*) FROM body_measurements
UNION ALL
SELECT 'brands', count(*) FROM brands
UNION ALL
SELECT 'products', count(*) FROM products
UNION ALL
SELECT 'garment_measurements', count(*) FROM garment_measurements
UNION ALL
SELECT 'partner_api_keys', count(*) FROM partner_api_keys;

-- 2. Verify all RLS policies are enabled and active
SELECT relname AS table_name, relrowsecurity AS rls_enabled
FROM pg_class
WHERE relnamespace = 'public'::regnamespace AND relkind = 'r'
ORDER BY table_name;

-- 3. Verify security definer functions have search_path configured
SELECT proname, prosecdef, proconfig 
FROM pg_proc 
WHERE pronamespace = 'public'::regnamespace AND prosecdef = true;
```

