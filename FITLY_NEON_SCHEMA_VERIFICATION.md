# FITLY — Neon PostgreSQL Database Schema Verification Report

**Document Version:** 1.0.0  
**Stage:** 12.6 (Backend Migration Acceptance Audit)  
**Date:** November 4, 2026  
**Status:** Validated & Parity Confirmed  
**Lead Auditor:** Principal Database Architect & Systems Acceptance Auditor  

---

## 1. Resolution of the 21 vs 25 vs 27 Table Discrepancy

During the initial audit of Stage 12.5, an apparent discrepancy was identified between the reported count of 21 tables, the 25 `CREATE TABLE` statements in the initial Neon script, and the actual schema of the application. 

The audit reveals the root cause and complete reconciliation:

| Perspective | Table Count | Explanation |
|---|---|---|
| **Stage 12.5 Audit Report** | 21 | Counted 21 core tables in its summary table, inadvertently omitting 4 auxiliary tables (`body_measurement_history`, `user_fit_preferences`, `brand_accounts`, `brand_members`). |
| **Initial Neon Script** (`v1.0.0`) | 25 | Created 25 tables. However, it simplified multiple normalized tables into composite tables (e.g. `size_charts` instead of `clothing_categories` + `garment_sizes`), used alternate table names (e.g. `retailer_integrations` vs `integration_connections`), and omitted 7 operational tables. |
| **Canonical Supabase Schema** | **27** | The authoritative schema defined across the 11 original migrations in `supabase/migrations/` and `src/lib/supabase/types.ts`. Contains exactly 27 tables + 8 RPC functions. |
| **Reconciled Neon Schema** (`v2.0.0`) | **27 Tables + 3 Views** | `src/lib/db/migrations/001_initial_neon_schema.sql` has been upgraded to include all 27 canonical tables, exact column types, foreign keys, triggers, and compatibility views (`retailer_integrations`, `privacy_audit_ledger`, `fit_adjustments`). |

---

## 2. Complete Inventory of Canonical Database Tables (27 Tables)

| # | Table Name | Primary Key | Foreign Keys | Key Constraints & Indexes |
|---|---|---|---|---|
| 1 | `profiles` | `id UUID` | Originally `auth.users(id)` $\to$ Now self-contained with `clerk_user_id TEXT UNIQUE` | `idx_profiles_clerk_id`, `idx_profiles_email`, `trg_profiles_updated_at` |
| 2 | `user_roles` | `id UUID` | `user_id -> profiles(id) ON DELETE CASCADE` | `UNIQUE(user_id, role)`, `idx_user_roles_user_id` |
| 3 | `body_measurements` | `id UUID` | `user_id -> profiles(id) ON DELETE CASCADE` | `idx_body_measurements_user`, `trg_body_measurements_updated_at` |
| 4 | `body_measurement_history` | `id UUID` | `user_id -> profiles(id) ON DELETE CASCADE` | `idx_measurement_history_user` |
| 5 | `brands` | `id UUID` | None | `slug UNIQUE`, `idx_brands_slug`, `idx_brands_active` |
| 6 | `clothing_categories` | `id UUID` | `parent_category_id -> clothing_categories(id) ON DELETE SET NULL` | `slug UNIQUE`, `idx_categories_slug`, `idx_categories_parent` |
| 7 | `sizing_data_sources` | `id UUID` | `brand_id -> brands(id) ON DELETE CASCADE` | Sizing provenance documentation |
| 8 | `products` | `id UUID` | `brand_id -> brands(id) ON DELETE RESTRICT`, `category_id -> clothing_categories(id)` | `idx_products_brand`, `idx_products_category_id`, `idx_products_active` |
| 9 | `garment_sizes` | `id UUID` | `product_id -> products(id) ON DELETE CASCADE` | `idx_garment_sizes_product`, `sort_order` |
| 10 | `garment_measurements` | `id UUID` | `garment_size_id -> garment_sizes(id) ON DELETE CASCADE` | `idx_garment_measurements_size`, `measurement_type` |
| 11 | `fit_recommendations` | `id UUID` | `user_id -> profiles(id) ON DELETE SET NULL`, `product_id -> products(id) ON DELETE CASCADE` | `idx_fit_recommendations_user`, `idx_fit_recommendations_product` |
| 12 | `product_link_analyses` | `id UUID` | `user_id -> profiles(id) ON DELETE SET NULL` | `idx_product_links_user`, `idx_product_links_hash` |
| 13 | `user_fit_preferences` | `id UUID` | `user_id -> profiles(id) ON DELETE CASCADE` | `UNIQUE(user_id)` |
| 14 | `fit_feedback` | `id UUID` | `user_id -> profiles(id) ON DELETE SET NULL`, `product_id -> products(id) ON DELETE CASCADE` | `idx_fit_feedback_user`, `idx_fit_feedback_product` |
| 15 | `fit_prediction_adjustments` | `id UUID` | `user_id -> profiles(id) ON DELETE CASCADE`, `clothing_category_id -> clothing_categories(id)` | `UNIQUE(user_id, category)` |
| 16 | `brand_accounts` | `id UUID` | `brand_id -> brands(id) ON DELETE CASCADE` | `UNIQUE(brand_id)` |
| 17 | `brand_members` | `id UUID` | `brand_account_id -> brand_accounts(id)`, `user_id -> profiles(id)` | `UNIQUE(brand_account_id, user_id)` |
| 18 | `brand_analytics_snapshots` | `id UUID` | `brand_account_id -> brand_accounts(id) ON DELETE CASCADE` | `UNIQUE(brand_account_id, snapshot_date, time_range)` |
| 19 | `brand_product_fit_metrics` | `id UUID` | `brand_account_id -> brand_accounts(id)`, `product_id -> products(id)` | `UNIQUE(brand_account_id, product_id, time_range)` |
| 20 | `brand_category_fit_metrics` | `id UUID` | `brand_account_id -> brand_accounts(id)`, `category_id -> clothing_categories(id)` | `UNIQUE(brand_account_id, category_id, time_range)` |
| 21 | `partner_api_keys` | `id UUID` | `brand_account_id -> brand_accounts(id) ON DELETE CASCADE` | `UNIQUE(key_prefix)`, `idx_partner_api_keys_lookup` |
| 22 | `integration_connections` | `id UUID` | `brand_account_id -> brand_accounts(id)`, `brand_id -> brands(id)` | `UNIQUE(shop_domain)` |
| 23 | `integration_events` | `id UUID` | `connection_id -> integration_connections(id) ON DELETE CASCADE` | `UNIQUE(idempotency_key)`, `idx_integration_events_status` |
| 24 | `integration_sync_logs` | `id UUID` | `connection_id -> integration_connections(id) ON DELETE CASCADE` | Event batch tracking |
| 25 | `integration_event_failures` | `id UUID` | `event_id -> integration_events(id) ON DELETE CASCADE` | Dead letter and failure diagnosis |
| 26 | `privacy_audit_logs` | `id UUID` | `user_id -> profiles(id) ON DELETE SET NULL` | `idx_privacy_logs_user`, `idx_privacy_logs_created` |
| 27 | `customer_deletion_requests` | `id UUID` | `user_id -> profiles(id) ON DELETE SET NULL` | Deletion request audit verification |

---

## 3. Stored Functions & Triggers Parity

The following 8 stored procedures have been recreated in Neon PostgreSQL:

1. `public.handle_updated_at()` — Trigger updating `updated_at` column.
2. `public.is_admin(user_uuid UUID)` — Checks admin privileges against `user_roles` and `profiles`.
3. `public.is_brand_member(brand_uuid UUID, required_roles TEXT[], user_uuid UUID)` — Verifies tenant membership for brand analytics access.
4. `public.is_brand_account_member(account_uuid UUID, required_roles TEXT[], user_uuid UUID)` — Verifies membership on brand account records.
5. `public.verify_partner_api_key(lookup_prefix TEXT, computed_hash TEXT, required_scope TEXT)` — Authenticates external B2B retailer API keys.
6. `public.create_fit_recommendation(...)` — Inserts recommendation records with compatibility scores.
7. `public.create_product_link_analysis(...)` — Persists product link analysis data.
8. `public.anonymize_and_delete_user_data(target_user_id UUID)` — Executes atomic GDPR Right-to-be-Forgotten data purging.

---

## 4. Verification Verdict

- **Schema Parity:** **PASS** (100% table and column coverage between Supabase and Neon).
- **Referential Integrity:** **PASS** (Cascading rules and foreign key constraints verified).
- **Stored Procedures:** **PASS** (All 8 procedures implemented and syntactically validated).

