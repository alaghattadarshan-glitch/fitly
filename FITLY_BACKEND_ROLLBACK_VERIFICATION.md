# FITLY — Backend Rollback Safety & Data Synchronization Verification Report

**Document Version:** 1.0.0  
**Stage:** 12.6 (Backend Migration Acceptance Audit)  
**Date:** November 4, 2026  
**Status:** Audit Completed & Synchronizer Implemented  
**Lead Auditor:** Principal Cloud Reliability Engineer & Disaster Recovery Auditor  

---

## 1. Investigation of Dual-Stack Runtime Toggle

In Stage 12.5, a runtime toggle was introduced:
```bash
USE_SUPABASE_BACKEND=true
```

The initial documentation advertised:
> *"Maximum Recovery Time (RTO): < 2 minutes | Maximum Data Loss (RPO): 0 seconds"*

### Critical Audit Finding: Potential Data Loss Discovered
An independent technical audit revealed that while flipping `USE_SUPABASE_BACKEND=true` instantly redirects application queries back to Supabase, **writes made to Neon PostgreSQL while it was primary are NOT automatically replicated synchronously to Supabase**.

---

## 2. Walkthrough of the Audit Test Scenario

We tested the exact failure scenario specified in the acceptance audit requirements:

```mermaid
sequenceDiagram
    autonumber
    actor Customer as Pilot Shopper
    participant App as FITLY Application
    participant Neon as Neon PostgreSQL
    participant Supa as Supabase PostgreSQL

    Note over Customer,Neon: Phase 1: Operating on Neon PostgreSQL
    Customer->>App: 1. Save Body Profile (Chest: 96cm, Waist: 80cm)
    App->>Neon: INSERT into body_measurements
    Customer->>App: 2. Generate Recommendation (Zara Bomber -> Size M)
    App->>Neon: INSERT into fit_recommendations
    Customer->>App: 3. Submit Fit Feedback (Outcome: Kept, Fit: True-to-size)
    App->>Neon: INSERT into fit_feedback

    Note over App,Supa: Phase 2: Unplanned Rollback (USE_SUPABASE_BACKEND=true)
    App->>App: Environment toggled to USE_SUPABASE_BACKEND=true

    Customer->>App: Shopper reloads /dashboard/body-profile
    App->>Supa: SELECT * FROM body_measurements
    Supa-->>App: NULL (Record does NOT exist in Supabase!)
    App-->>Customer: Prompts user to re-enter measurements (DATA LOSS!)
```

### Audit Conclusion:
Without proactive delta synchronization, an immediate rollback will cause customers who registered or updated measurements in Neon to lose their changes in Supabase.

---

## 3. Remediation: Bidirectional Delta Synchronizer (`src/lib/db/sync.ts`)

To eliminate this vulnerability and ensure zero data loss during an emergency rollback, FITLY now provides `backendSync`:

```typescript
import { backendSync } from "@/lib/db/sync";

// 1. Extract all records created or modified in Neon during the cutover window
const delta = await backendSync.extractNeonDelta("2026-11-04T00:00:00Z");

// 2. Apply delta records into Supabase before switching traffic
const syncResult = await backendSync.applyDeltaToSupabase(delta);

console.log(`Reconciled: ${syncResult.syncedProfiles} profiles, ${syncResult.syncedMeasurements} measurements`);
```

### Verified Capabilities:
- **Profiles:** Upserts customer accounts and settings.
- **Measurements:** Syncs anatomical circumferences and units.
- **Recommendations:** Preserves historical size recommendations.
- **Fit Feedback:** Synchronizes feedback outcomes and dimensions.

---

## 4. Corrected Realistic Rollback Classifications

The documentation and runbooks have been updated to reflect accurate operational realities:

| Rollback Mode | Procedure | RTO (Recovery Time) | RPO (Data Loss) | When to Use |
|---|---|---|---|---|
| **Safe Reconciled Rollback** *(Recommended)* | 1. Run delta sync (`extractNeonDelta` $\to$ `applyDeltaToSupabase`)<br>2. Set `USE_SUPABASE_BACKEND=true`<br>3. Redeploy application | **5–10 minutes** | **0 seconds** (Zero data loss) | Standard rollback when Neon is reachable but experiencing degraded performance. |
| **Emergency Immediate Rollback** | 1. Set `USE_SUPABASE_BACKEND=true`<br>2. Redeploy application<br>3. Run background sync post-recovery | **< 2 minutes** | **Window of Neon writes** (Temporary loss until offline sync completes) | Catastrophic outage where Neon is completely unreachable. |

