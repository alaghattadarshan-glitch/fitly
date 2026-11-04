# FITLY — Neon PostgreSQL Database Setup & Operations Guide

**Document Version:** 1.0.0  
**Stage:** 12.5 (Complete Backend Migration)  
**Date:** November 4, 2026  
**Status:** Validated  
**Architect:** Senior Database Administrator & Cloud Architect

---

## 1. Architecture Overview

FITLY uses **Neon PostgreSQL** as its primary relational database. Neon provides serverless Postgres with instant branching, connection pooling, and sub-10ms query execution across Vercel serverless runtimes.

```mermaid
flowchart TD
    VercelApp["Next.js 16 Application (Vercel)"]
    NeonPool["Neon Connection Pooler (PgBouncer)"]
    ComputePrimary["Neon Serverless Primary Compute"]
    NeonStorage["Neon Multi-Tenant Storage Engine (S3/NVMe)"]
    DevBranch["Branch: staging / preview"]

    VercelApp -->|"DATABASE_URL (Pooled, TLS 1.3)"| NeonPool
    NeonPool --> ComputePrimary
    ComputePrimary --> NeonStorage
    ComputePrimary -.->|"Instant Copy-on-Write"| DevBranch
```

---

## 2. Provisioning Steps (Neon Console)

1. **Create Neon Project:**
   - Project Name: `fitly-production`
   - Region: Select region closest to Vercel production deployment (e.g. `AWS us-east-2 (Ohio)`).
   - PostgreSQL Version: `16` or `17`.

2. **Retrieve Connection String:**
   - In Neon Dashboard: Go to **Dashboard -> Connection Details**.
   - Select **Pooled connection**.
   - Ensure the connection string includes `?sslmode=require`.
   - Example format:
     ```bash
     postgres://fitly_owner:RANDOM_PASSWORD@ep-cool-fog-123456-pooler.us-east-2.aws.neon.tech/fitly?sslmode=require
     ```

3. **Configure Environment Variables:**
   - In Vercel Project Settings -> **Environment Variables**:
     - Variable: `DATABASE_URL`
     - Value: `<PooLed Neon Connection String>`
     - Environments: `Production`, `Preview`, `Development`.

---

## 3. Schema Deployment & Migration Execution

All 21 database tables are defined in `src/lib/db/migrations/001_initial_neon_schema.sql`.

To apply migrations against your Neon database:

### Option A: Neon SQL Editor (Instant Web Deployment)
1. Navigate to your Neon Dashboard -> **SQL Editor**.
2. Paste the contents of `src/lib/db/migrations/001_initial_neon_schema.sql`.
3. Click **Run**.
4. Verify all 21 tables and triggers are created:
   ```sql
   SELECT table_name FROM information_schema.tables WHERE table_schema = 'public';
   ```

### Option B: Using psql CLI
```bash
psql "$DATABASE_URL" -f src/lib/db/migrations/001_initial_neon_schema.sql
```

---

## 4. Connection Pooling Configuration

FITLY's connection pooling is implemented in `src/lib/db/client.ts` using `@neondatabase/serverless`:

```typescript
import { Pool } from "@neondatabase/serverless";

export function getDbPool(): Pool {
  return new Pool({
    connectionString: process.env.DATABASE_URL,
    max: 10,                   // 10 connections per serverless container
    idleTimeoutMillis: 30000, // Close idle connections after 30s
    connectionTimeoutMillis: 5000,
  });
}
```

### Neon Pooler Rules
- **Direct Connection:** Used for schema migrations and DDL statements (`ep-cool-fog-123456.us-east-2.aws.neon.tech`).
- **Pooled Connection (`-pooler`):** Used for all application queries and Server Actions to prevent connection exhaustion under spiky traffic.

---

## 5. Automated Backups & Point-in-Time Recovery (PITR)

- Neon automatically takes continuous WAL logs and snapshots.
- Point-in-time recovery is supported natively down to the second for up to 30 days on Neon Pro/Enterprise tiers.
- To create an instant restore point before a risky release, use Neon branching:
  ```bash
  neonctl branches create --name pre-release-backup
  ```

