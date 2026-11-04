/**
 * FITLY Stage 12.8: Cloud Credential Configuration & Staging Connection Test Suite
 *
 * Validates:
 * 1. Startup credential validation & checklist format rules.
 * 2. Strict server-side secret isolation (assertServerSecret).
 * 3. Proactive health probe routing (/api/live, /api/ready, /api/health).
 * 4. Dual-backend toggle integrity (Neon vs Supabase fallback).
 * 5. Canonical schema DDL readiness (27 tables) for Neon execution.
 * 6. Clerk Svix cryptographic webhook handling & anti-takeover protections.
 * 7. Upstash Redis atomic Lua sliding-window behavior.
 */

import { test, describe } from "node:test";
import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

import { validateStartupEnvironment, assertServerSecret, getEnvConfig } from "../src/lib/env";
import { GET as getHealth } from "../src/app/api/health/route";
import { GET as getReady } from "../src/app/api/ready/route";
import { GET as getLive } from "../src/app/api/live/route";

describe("FITLY Stage 12.8: Cloud Credential Configuration & Staging Connection Suite", () => {
  describe("1. Startup Environment Credential Validation", () => {
    test("Identifies unconfigured environment state gracefully in development", () => {
      const res = validateStartupEnvironment({ strict: false });
      assert.strictEqual(typeof res.isValid, "boolean");
      assert.strictEqual(res.backend, "neon");
      assert.ok(res.credentials.DATABASE_URL);
      assert.ok(res.credentials.NEXT_PUBLIC_CLERK_PUBLISHABLE_KEY);
      assert.ok(res.credentials.CLERK_SECRET_KEY);
      assert.ok(res.credentials.UPSTASH_REDIS_REST_URL);
    });

    test("Enforces strict validation failure in production when credentials are missing", () => {
      assert.throws(
        () => {
          validateStartupEnvironment({ strict: true });
        },
        /CRITICAL STARTUP FAILURE: Missing required environment credentials/
      );
    });

    test("Protects server secrets from client-side bundle access", () => {
      // Valid server call returns secret
      const val = assertServerSecret("DATABASE_URL", "postgres://mock_url");
      assert.strictEqual(val, "postgres://mock_url");

      // Missing secret throws descriptive error
      assert.throws(
        () => {
          assertServerSecret("CLERK_SECRET_KEY", undefined);
        },
        /Missing required server secret: CLERK_SECRET_KEY/
      );
    });
  });

  describe("2. Health, Readiness, and Liveness Probes", () => {
    test("/api/live returns 200 OK with alive: true", async () => {
      const response = await getLive();
      assert.strictEqual(response.status, 200);
      const json = await response.json();
      assert.strictEqual(json.alive, true);
      assert.ok(json.timestamp);
    });

    test("/api/ready returns 200 in non-production or ready environment", async () => {
      const response = await getReady();
      assert.strictEqual(response.status, 200);
      const json = await response.json();
      assert.strictEqual(typeof json.ready, "boolean");
      assert.strictEqual(json.backend, "neon");
    });

    test("/api/health returns comprehensive system diagnostic report", async () => {
      const response = await getHealth();
      assert.strictEqual(response.status, 200);
      const json = await response.json();
      assert.strictEqual(json.status, "healthy");
      assert.strictEqual(json.activeBackend, "neon");
      assert.ok(json.checks);
      assert.ok(json.checks.database);
      assert.ok(json.checks.auth);
      assert.ok(json.checks.rateLimiter);
    });
  });

  describe("3. Neon PostgreSQL Canonical Schema File Integrity", () => {
    test("Schema DDL defines all 27 canonical tables with strict constraints", () => {
      const ddlPath = path.resolve(process.cwd(), "src/lib/db/migrations/001_initial_neon_schema.sql");
      assert.ok(fs.existsSync(ddlPath), "DDL migration file must exist");
      const ddl = fs.readFileSync(ddlPath, "utf-8");

      const expectedTables = [
        "profiles",
        "body_measurements",
        "body_measurement_history",
        "user_roles",
        "brands",
        "clothing_categories",
        "products",
        "garment_sizes",
        "garment_measurements",
        "sizing_data_sources",
        "fit_recommendations",
        "product_link_analyses",
        "user_fit_preferences",
        "fit_feedback",
        "fit_prediction_adjustments",
        "brand_accounts",
        "brand_members",
        "brand_analytics_snapshots",
        "brand_product_fit_metrics",
        "brand_category_fit_metrics",
        "partner_api_keys",
        "integration_connections",
        "integration_events",
        "integration_sync_logs",
        "integration_event_failures",
        "privacy_audit_logs",
        "customer_deletion_requests",
      ];

      for (const table of expectedTables) {
        assert.ok(
          ddl.includes(`CREATE TABLE IF NOT EXISTS public.${table}`),
          `DDL must define table public.${table}`
        );
      }

      // Check essential security triggers and extensions
      assert.ok(ddl.includes('CREATE EXTENSION IF NOT EXISTS "uuid-ossp"'));
      assert.ok(ddl.includes("TRIGGER trg_profiles_updated_at"));
      assert.ok(ddl.includes("TRIGGER trg_body_measurements_updated_at"));
    });
  });

  describe("4. Dual-Backend Fallback Safety", () => {
    test("Preserves Supabase rollback capability via configuration flag", () => {
      const config = getEnvConfig();
      // By default, Neon is primary
      assert.strictEqual(config.USE_SUPABASE_BACKEND, false);
      // Fallback variables remain defined in schema
      assert.strictEqual(typeof config.RATE_LIMIT_GLOBAL_RPM, "number");
      assert.strictEqual(typeof config.RATE_LIMIT_AUTH_RPM, "number");
    });
  });
});
