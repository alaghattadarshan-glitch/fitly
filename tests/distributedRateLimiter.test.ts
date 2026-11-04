/**
 * FITLY Distributed Rate Limiter Test Suite
 *
 * Verifies:
 * 1. Concurrent requests within limits.
 * 2. Multi-instance shared state (simulating multiple serverless/container instances).
 * 3. Token bucket replenishment and reset behavior.
 * 4. API key-specific vs IP-specific rate limits.
 * 5. Fail-closed behavior for sensitive endpoints when the backend is unavailable.
 * 6. Graceful local fallback for non-sensitive endpoints when the backend is unavailable.
 */

import { describe, it, beforeEach } from "node:test";
import assert from "node:assert/strict";
import {
  DistributedRateLimiter,
  SharedClusterStore,
  RateLimiterStore,
  RateLimitResult,
} from "../src/lib/security/rateLimiter";

describe("FITLY Stage 11.1: Distributed Rate Limiter Acceptance Suite", () => {
  let sharedStore: SharedClusterStore;
  let limiterInstance1: DistributedRateLimiter;
  let limiterInstance2: DistributedRateLimiter;

  beforeEach(async () => {
    sharedStore = new SharedClusterStore();
    await sharedStore.clear();

    // Two distinct application instances sharing the same cluster store
    limiterInstance1 = new DistributedRateLimiter(60, { store: sharedStore, failClosed: true });
    limiterInstance2 = new DistributedRateLimiter(60, { store: sharedStore, failClosed: true });
  });

  it("1. Allows concurrent requests up to the configured limit", async () => {
    const key = "ip:192.168.1.100";
    const limit = 10;

    // Send 10 concurrent requests
    const promises = Array.from({ length: 10 }).map(() =>
      limiterInstance1.checkDistributed(key, limit)
    );
    const results = await Promise.all(promises);

    const allowedCount = results.filter((r) => r.isAllowed).length;
    assert.equal(allowedCount, 10, "All 10 concurrent requests within limit should be allowed");

    // 11th request should be blocked
    const overflow = await limiterInstance1.checkDistributed(key, limit);
    assert.equal(overflow.isAllowed, false, "11th request exceeding limit should be rejected");
    assert.equal(overflow.remaining, 0);
    assert.ok(overflow.retryAfterSeconds > 0, "Retry-After should be positive");
  });

  it("2. Shared state: request consumed on Instance 1 decrements budget on Instance 2", async () => {
    const apiKey = "key:fitly_live_test_shared_key_123";
    const limit = 5;

    // Instance 1 consumes 3 tokens
    await limiterInstance1.checkDistributed(apiKey, limit);
    await limiterInstance1.checkDistributed(apiKey, limit);
    const res1 = await limiterInstance1.checkDistributed(apiKey, limit);
    assert.equal(res1.isAllowed, true);
    assert.equal(res1.remaining, 2);

    // Instance 2 consumes next token from shared store
    const res2 = await limiterInstance2.checkDistributed(apiKey, limit);
    assert.equal(res2.isAllowed, true);
    assert.equal(res2.remaining, 1, "Instance 2 should observe remaining budget = 1");

    // Instance 2 consumes 5th token
    const res3 = await limiterInstance2.checkDistributed(apiKey, limit);
    assert.equal(res3.isAllowed, true);
    assert.equal(res3.remaining, 0);

    // Both instances should now reject further requests
    const blockedOn1 = await limiterInstance1.checkDistributed(apiKey, limit);
    const blockedOn2 = await limiterInstance2.checkDistributed(apiKey, limit);
    assert.equal(blockedOn1.isAllowed, false, "Instance 1 must reject when shared budget exhausted");
    assert.equal(blockedOn2.isAllowed, false, "Instance 2 must reject when shared budget exhausted");
  });

  it("3. Correctly calculates token replenishment over time (reset behavior)", async () => {
    const key = "user:shopper_reset_test";
    const limit = 60;
    const t0 = 1700000000000;

    // Exhaust all 60 tokens at t0
    for (let i = 0; i < 60; i++) {
      await limiterInstance1.checkDistributed(key, limit, { nowMs: t0 });
    }

    const exhausted = await limiterInstance1.checkDistributed(key, limit, { nowMs: t0 });
    assert.equal(exhausted.isAllowed, false);
    assert.equal(exhausted.remaining, 0);

    // Advance time by 30 seconds (half window = should refill 30 tokens)
    const t30s = t0 + 30000;
    const halfRefill = await limiterInstance1.checkDistributed(key, limit, { nowMs: t30s });
    assert.equal(halfRefill.isAllowed, true);
    assert.equal(halfRefill.remaining, 29, "Should have 29 tokens remaining after consuming 1 from 30 refilled");

    // Advance time past 60 seconds (full window = should refill to cap of 60)
    const t65s = t0 + 65000;
    const fullRefill = await limiterInstance1.checkDistributed(key, limit, { nowMs: t65s });
    assert.equal(fullRefill.isAllowed, true);
    assert.equal(fullRefill.remaining, 59, "Should cap at maximum limit of 60");
  });

  it("4. Enforces independent limits for distinct API keys and IP addresses", async () => {
    const keyA = "key:partner_brand_alpha";
    const keyB = "key:partner_brand_beta";
    const ipA = "ip:203.0.113.1";
    const ipB = "ip:203.0.113.2";

    // Exhaust keyA
    for (let i = 0; i < 5; i++) {
      await limiterInstance1.checkDistributed(keyA, 5);
    }
    const resA = await limiterInstance1.checkDistributed(keyA, 5);
    assert.equal(resA.isAllowed, false, "keyA should be exhausted");

    // keyB should be untouched
    const resB = await limiterInstance1.checkDistributed(keyB, 5);
    assert.equal(resB.isAllowed, true, "keyB should be unaffected by keyA exhaustion");
    assert.equal(resB.remaining, 4);

    // ipA exhausted
    for (let i = 0; i < 3; i++) {
      await limiterInstance1.checkDistributed(ipA, 3);
    }
    assert.equal((await limiterInstance1.checkDistributed(ipA, 3)).isAllowed, false);

    // ipB unaffected
    assert.equal((await limiterInstance1.checkDistributed(ipB, 3)).isAllowed, true);
  });

  it("5. Security Invariant: Sensitive endpoints FAIL CLOSED when backend is unavailable", async () => {
    // Failing store simulating broken Redis / down database
    const failingStore: RateLimiterStore = {
      async consume(): Promise<RateLimitResult> {
        throw new Error("Connection to Redis cluster timed out [ECONNREFUSED]");
      },
      async clear(): Promise<void> {},
    };

    const sensitiveLimiter = new DistributedRateLimiter(60, {
      store: failingStore,
      failClosed: true, // Sensitive endpoint configuration
    });

    const res = await sensitiveLimiter.checkDistributed("auth:login_attempt_ip", 60);

    assert.equal(
      res.isAllowed,
      false,
      "CRITICAL: Sensitive endpoint must fail closed when backend is unreachable to prevent brute-force attacks"
    );
    assert.equal(res.remaining, 0);
    assert.equal(res.retryAfterSeconds, 60);
  });

  it("6. Non-sensitive endpoints fallback gracefully without crashing when failClosed is false", async () => {
    const failingStore: RateLimiterStore = {
      async consume(): Promise<RateLimitResult> {
        throw new Error("Temporary cache store network blip");
      },
      async clear(): Promise<void> {},
    };

    const publicLimiter = new DistributedRateLimiter(300, {
      store: failingStore,
      failClosed: false, // Non-sensitive public catalog endpoint
    });

    const res = await publicLimiter.checkDistributed("catalog:browse_view", 300);

    assert.equal(
      res.isAllowed,
      true,
      "Non-sensitive endpoint should fallback to local evaluation without crashing"
    );
    assert.equal(res.remaining, 299);
  });
});
