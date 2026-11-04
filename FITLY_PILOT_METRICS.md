# FITLY — Pilot Telemetry & Metrics Specification

**Document Version:** 1.0.0  
**Stage:** Stage 12 (Controlled Enterprise Pilot Launch)  
**Classification:** Business Intelligence, Data Engineering & Analytics Specification  
**Implementation Source:** `src/lib/analytics/pilotMetrics.ts` & `src/app/actions/pilotMetricsActions.ts`  
**Platform Slogan:** *One body. Every brand. The right fit.*

---

## 1. Principles of Empirical Pilot Measurement

FITLY's Stage 12 Pilot metrics provide objective measurement of customer adoption, sizing recommendation reliability, and verified retail return reduction.

### Strict Analytics Rules
1. **Recommendations != Purchases:** A generated sizing recommendation is a shopper sizing query; it must **never** be counted as a completed checkout or sale.
2. **Outcome Verification:** Sizing accuracy is measured exclusively against confirmed, delivered orders where the customer kept the item without returning it due to fit issues.
3. **No Fabricated Return Reductions:** Claims of returns reduction are withheld until sufficient statistical purchase and return data exists.
4. **Differential Privacy Enforcement:** Granular return rate percentages and accuracy metrics are strictly suppressed if a brand's customer cohort has fewer than 20 distinct shoppers ($N < 20$).
5. **Zero Biometric Exposure:** Individual customer body measurements (cm/in) are strictly quarantined from brand analytics payloads.

---

## 2. The 11 Core Pilot Performance Indicators

```mermaid
graph TD
    subgraph "Funnel Telemetry"
        M1["1. Registered Pilot Customers"]
        M2["2. Completed Body Profiles"]
        M3["3. Product Sizing Searches"]
    end
    subgraph "Engine Telemetry"
        M4["4. Recommendations Generated"]
        M5["5. Recommendations by Confidence"]
    end
    subgraph "Delivery & Outcomes"
        M6["6. Confirmed Purchases"]
        M7["7. Delivered Purchases"]
        M8["8. Fit Feedback Received"]
        M9["9. Confirmed Returns"]
        M10["10. Return Reasons Taxonomy"]
        M11["11. Outcome Sizing Accuracy"]
    end
```

### 1. Registered Pilot Customers
- **Definition:** Total count of verified shopper accounts registered within the pilot environment.
- **Data Source:** `public.profiles` (`SELECT count(*) FROM profiles;`).
- **Purpose:** Measures top-of-funnel consumer adoption.

### 2. Completed Body Profiles
- **Definition:** Count of user profiles containing all core required dimensions (height, chest, waist, hips, shoulder width).
- **Data Source:** `public.body_measurements` (`SELECT count(*) FROM body_measurements WHERE chest_cm IS NOT NULL AND waist_cm IS NOT NULL;`).
- **Purpose:** Measures shopper onboarding completion and vault readiness.

### 3. Product Sizing Searches
- **Definition:** Count of distinct product URL lookups and Find My Size queries.
- **Data Source:** `public.product_link_analyses` (`SELECT count(*) FROM product_link_analyses WHERE brand_detected = :brand;`).
- **Purpose:** Tracks shopper interest and shopping intent on the merchant's catalog.

### 4. Recommendations Generated
- **Definition:** Total sizing compatibility evaluations calculated by the recommendation engine.
- **Data Source:** `public.fit_recommendations`.
- **Purpose:** Quantifies sizing intelligence query volume.
- **Strict Distinction:** Kept strictly separate from checkout events.

### 5. Recommendations by Confidence Tier
- **Definition:** Breakdown of recommendations across the 4 algorithmic confidence tiers:
  - **High:** All physical garment specifications verified by technical staff.
  - **Moderate:** Core specifications verified; minor linear tolerances estimated.
  - **Low:** Circumference ease approximated from standard grade rules.
  - **No Recommendation:** Garment measurements unverified or missing required dimensions.
- **Purpose:** Monitors catalog sizing data quality and identifies unverified products needing measurement review.

### 6. Confirmed Purchases
- **Definition:** Total checkout orders verified via retailer webhook (`orders/create`) or post-purchase receipt confirmation.
- **Data Source:** `public.integration_events` (`eventType = 'purchase'`).
- **Purpose:** Establishes the true denominator for ecommerce outcomes.

### 7. Delivered Purchases
- **Definition:** Orders confirmed as delivered by carrier webhook (`orders/fulfilled`) or confirmed by wearer upon submitting fit feedback.
- **Data Source:** `public.integration_events` (`eventType = 'fulfillment'`) and `public.fit_feedback` (`purchase_confirmed = true`).
- **Purpose:** Denominator for return rate and sizing accuracy calculations.

### 8. Fit Feedback Received
- **Definition:** Total post-delivery evaluations submitted by wearers regarding physical fit (Perfect, Slightly tight, Too tight, Slightly loose, Too loose).
- **Data Source:** `public.fit_feedback` (`count(*)`).
- **Purpose:** Drives the machine learning personalization loop.

### 9. Confirmed Returns
- **Definition:** Delivered garments returned by the customer, captured via return webhook (`refunds/create`) or feedback evaluation.
- **Data Source:** `public.fit_feedback` (`returned = true`) and `public.integration_events` (`eventType = 'return'`).
- **Purpose:** Numerator for returns reduction and sizing failure analysis.

### 10. Return Reasons Breakdown Taxonomy
- **Definition:** Categorical classification of returned items according to anatomical failure mode:
  - `TOO_TIGHT_CHEST`
  - `TOO_TIGHT_WAIST`
  - `TOO_TIGHT_HIPS`
  - `TOO_TIGHT_SHOULDERS`
  - `TOO_LOOSE_CHEST`
  - `TOO_LOOSE_WAIST`
  - `LENGTH_TOO_SHORT`
  - `LENGTH_TOO_LONG`
  - `NON_FIT_REASON` (style, fabric defect, buyer's remorse)
- **Data Source:** `public.fit_feedback.return_reason_taxonomy`.
- **Purpose:** Directs apparel design teams to precise pattern-making modifications.

### 11. Outcome-Based Sizing Accuracy Percentage
- **Mathematical Formula:**
  $$\text{Accuracy \%} = \left( \frac{\text{Delivered Purchases} - \text{Fit-Related Returns}}{\text{Delivered Purchases}} \right) \times 100$$
- **Preconditions for Disclosure:**
  1. $\text{Delivered Purchases} \ge 20$ (Statistical validity).
  2. $\text{Distinct Shoppers Cohort} \ge 20$ (Differential privacy threshold).
- **Suppression State:** If conditions are not met, the metric displays `Statistical Threshold Pending` and discloses current sample size without releasing speculative percentages.

