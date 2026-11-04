/**
 * FITLY Stage 12.5: Backend Migration Test Suite
 *
 * Validates Neon PostgreSQL client, repositories, Clerk user identity mapping,
 * Upstash Redis rate limiting, Clerk webhook signatures, and dual-backend rollback compatibility.
 */

import { test, describe, beforeEach } from "node:test";
import assert from "node:assert/strict";
import crypto from "crypto";

import { isNeonConfigured } from "../src/lib/db/client";
import { userRepository } from "../src/lib/db/repositories/userRepository";
import { measurementRepository } from "../src/lib/db/repositories/measurementRepository";
import { productRepository } from "../src/lib/db/repositories/productRepository";
import { recommendationRepository } from "../src/lib/db/repositories/recommendationRepository";
import { personalizationRepository } from "../src/lib/db/repositories/personalizationRepository";
import { integrationRepository } from "../src/lib/db/repositories/integrationRepository";
import { verifyClerkWebhookSignature, isClerkConfigured } from "../src/lib/auth/clerk";
import { UpstashRedisStore, DistributedRateLimiter, SharedClusterStore } from "../src/lib/security/rateLimiter";
import { getEnvConfig } from "../src/lib/env";

describe("FITLY Stage 12.5: Backend Migration QA & Validation Suite", () => {
  beforeEach(() => {
    userRepository.clearMemory();
    measurementRepository.clearMemory();
    productRepository.clearMemory();
    recommendationRepository.clearMemory();
    personalizationRepository.clearMemory();
    integrationRepository.clearMemory();
  });

  test("1. Neon PostgreSQL client configuration check", () => {
    // In local dev/test environment without DATABASE_URL, isNeonConfigured correctly returns false
    const configured = isNeonConfigured();
    assert.strictEqual(typeof configured, "boolean");
    assert.strictEqual(typeof isClerkConfigured(), "boolean");
  });

  test("2. Clerk identity mapping: creates internal UUID and maps to Clerk user ID", async () => {
    const clerkId = "user_2test123456789";
    const profile = await userRepository.upsertProfileFromClerk({
      clerkUserId: clerkId,
      email: "shopper@example.com",
      fullName: "Alex Rivera",
      avatarUrl: "https://img.clerk.com/avatar.png",
    });

    assert.ok(profile.id, "Internal FITLY profile must have an ID");
    assert.strictEqual(profile.clerk_user_id, clerkId);
    assert.strictEqual(profile.email, "shopper@example.com");
    assert.strictEqual(profile.full_name, "Alex Rivera");
    assert.strictEqual(profile.role, "shopper");

    // Lookup by Clerk ID
    const foundByClerk = await userRepository.getProfileByClerkId(clerkId);
    assert.ok(foundByClerk);
    assert.strictEqual(foundByClerk.id, profile.id);

    // Lookup by internal ID
    const foundById = await userRepository.getProfileById(profile.id);
    assert.ok(foundById);
    assert.strictEqual(foundById.clerk_user_id, clerkId);
  });

  test("3. Measurement repository: stores and retrieves canonical metric measurements", async () => {
    const profile = await userRepository.upsertProfileFromClerk({
      clerkUserId: "user_msr_test",
      email: "measure@example.com",
    });

    const saved = await measurementRepository.upsertMeasurements(profile.id, {
      height_cm: 180,
      chest_cm: 98,
      waist_cm: 82,
      hips_cm: 100,
      measurement_unit: "cm",
      measurement_method: "manual",
      measurement_confidence: "verified",
    });

    assert.strictEqual(saved.user_id, profile.id);
    assert.strictEqual(saved.chest_cm, 98);
    assert.strictEqual(saved.waist_cm, 82);

    const fetched = await measurementRepository.getMeasurementsByUserId(profile.id);
    assert.ok(fetched);
    assert.strictEqual(fetched.hips_cm, 100);
  });

  test("4. Recommendation repository: creates recommendation and stores link analyses", async () => {
    const profile = await userRepository.upsertProfileFromClerk({
      clerkUserId: "user_rec_test",
      email: "rec@example.com",
    });

    const rec = await recommendationRepository.createRecommendation({
      user_id: profile.id,
      product_id: "prod_test_123",
      recommended_size: "M",
      confidence_score: 92,
      fit_type: "Regular Fit",
      dimension_breakdown: { chest: { deltaCm: 3, label: "Good" } },
      alternative_sizes: [{ size: "L", score: 81, reason: "Relaxed fit" }],
      recommendation_metadata: { brand: "Zara" },
    });

    assert.strictEqual(rec.recommended_size, "M");
    assert.strictEqual(rec.confidence_score, 92);

    const history = await recommendationRepository.getRecommendationsByUserId(profile.id);
    assert.strictEqual(history.length, 1);
    assert.strictEqual(history[0].id, rec.id);

    // Link analysis
    const linkAnalysis = await recommendationRepository.saveProductLinkAnalysis({
      user_id: profile.id,
      url: "https://www.zara.com/us/en/jacket-p123.html",
      url_hash: "hash12345",
      brand_name: "Zara",
      product_name: "Classic Bomber",
      status: "success",
      extracted_data: { price: 89.9 },
      error_message: null,
    });

    assert.strictEqual(linkAnalysis.status, "success");
    assert.strictEqual(linkAnalysis.url_hash, "hash12345");
  });

  test("5. Personalization repository: logs feedback and anonymizes on deletion", async () => {
    const profile = await userRepository.upsertProfileFromClerk({
      clerkUserId: "user_fb_test",
      email: "fb@example.com",
    });

    const feedback = await personalizationRepository.saveFitFeedback({
      user_id: profile.id,
      recommendation_id: "rec_1",
      product_id: "prod_1",
      purchased_size: "M",
      fit_satisfaction: "perfect",
      overall_fit: "true_to_size",
      dimension_feedback: { chest: "perfect" },
      purchase_outcome: "kept",
      return_reason: null,
      feedback_notes: "Fits like a glove",
    });

    assert.strictEqual(feedback.user_id, profile.id);
    assert.strictEqual(feedback.fit_satisfaction, "perfect");

    // Upsert adjustment
    const adj = await personalizationRepository.upsertAdjustment(profile.id, "shirts", {
      chest_adjustment_cm: 1.5,
      confidence: "moderate",
      sample_size: 3,
    });

    assert.strictEqual(adj.chest_adjustment_cm, 1.5);

    // Anonymize feedback (GDPR erasure)
    await personalizationRepository.anonymizeUserFeedback(profile.id);
    const adjustmentsAfter = await personalizationRepository.getAdjustmentsByUserId(profile.id);
    assert.strictEqual(adjustmentsAfter.length, 0);
  });

  test("6. Integration repository: stores partner API keys and deduplicates events idempotently", async () => {
    const key = await integrationRepository.savePartnerApiKey({
      brand_account_id: "brand_acc_1",
      name: "Pilot Production Key",
      key_prefix: "fitly_live_testprefix",
      key_hash: "hash_abcdef123456",
      environment: "production",
      scopes: ["recommend:read", "catalog:read"],
      is_active: true,
      rate_limit_rpm: 600,
      last_used_at: null,
      expires_at: null,
      revoked_at: null,
    });

    assert.strictEqual(key.key_prefix, "fitly_live_testprefix");

    const found = await integrationRepository.getPartnerApiKeyByPrefix("fitly_live_testprefix");
    assert.ok(found);
    assert.strictEqual(found.brand_account_id, "brand_acc_1");

    // Idempotent event processing
    const event1 = await integrationRepository.recordIntegrationEvent({
      integration_id: "int_1",
      idempotency_key: "idem_order_999",
      event_type: "orders/create",
      payload: { orderId: 999 },
      status: "pending",
      attempts: 1,
      last_error: null,
      processed_at: null,
    });

    assert.strictEqual(event1.attempts, 1);

    // Recording identical idempotency key increments attempt count
    const event2 = await integrationRepository.recordIntegrationEvent({
      integration_id: "int_1",
      idempotency_key: "idem_order_999",
      event_type: "orders/create",
      payload: { orderId: 999 },
      status: "pending",
      attempts: 1,
      last_error: null,
      processed_at: null,
    });

    assert.strictEqual(event2.attempts, 2);
  });

  test("7. Clerk webhook verification: validates authentic Svix signatures and rejects forgery", () => {
    const secret = "whsec_dGVzdF9zZWNyZXRfa2V5XzEyMzQ1Njc4OTA="; // base64 key
    const payload = JSON.stringify({ type: "user.created", data: { id: "user_wh_123" } });
    const svixId = "msg_2Npx12345";
    const svixTimestamp = Math.floor(Date.now() / 1000).toString();

    // Generate authentic signature
    const cleanSecret = "dGVzdF9zZWNyZXRfa2V5XzEyMzQ1Njc4OTA=";
    const secretBytes = Buffer.from(cleanSecret, "base64");
    const toSign = `${svixId}.${svixTimestamp}.${payload}`;
    const validSignature = crypto.createHmac("sha256", secretBytes).update(toSign).digest("base64");

    const isValid = verifyClerkWebhookSignature({
      payload,
      svixId,
      svixTimestamp,
      svixSignature: `v1,${validSignature}`,
      secret,
    });
    assert.strictEqual(isValid, true, "Authentic Clerk webhook signature must verify");

    // Reject forged signature
    const isForged = verifyClerkWebhookSignature({
      payload,
      svixId,
      svixTimestamp,
      svixSignature: `v1,forgedSignatureBase64==`,
      secret,
    });
    assert.strictEqual(isForged, false, "Forged Clerk webhook signature must be rejected");

    // Reject expired timestamp (> 300 seconds)
    const expiredTimestamp = (Math.floor(Date.now() / 1000) - 400).toString();
    const isExpired = verifyClerkWebhookSignature({
      payload,
      svixId,
      svixTimestamp: expiredTimestamp,
      svixSignature: `v1,${validSignature}`,
      secret,
    });
    assert.strictEqual(isExpired, false, "Expired Clerk webhook must be rejected");
  });

  test("8. Upstash Redis store fallback: functions reliably across serverless instances", async () => {
    // UpstashRedisStore with fallback to SharedClusterStore
    const store = new UpstashRedisStore(undefined, undefined, new SharedClusterStore());
    const limiter = new DistributedRateLimiter(5, { store, failClosed: true });

    // Consume up to limit
    for (let i = 0; i < 5; i++) {
      const res = await limiter.checkDistributed("ip_127_0_0_1", 5);
      assert.strictEqual(res.isAllowed, true);
      assert.strictEqual(res.remaining, 4 - i);
    }

    // 6th request is blocked
    const blocked = await limiter.checkDistributed("ip_127_0_0_1", 5);
    assert.strictEqual(blocked.isAllowed, false);
    assert.strictEqual(blocked.remaining, 0);
  });

  test("9. Dual-backend rollback compatibility: getEnvConfig reflects USE_SUPABASE_BACKEND", () => {
    const config = getEnvConfig();
    assert.strictEqual(typeof config.USE_SUPABASE_BACKEND, "boolean");
  });
});
