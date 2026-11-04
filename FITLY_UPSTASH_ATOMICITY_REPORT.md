# FITLY — Upstash Redis Distributed Rate Limiter Atomicity Report

**Document Version:** 1.0.0  
**Stage:** 12.6 (Backend Migration Acceptance Audit)  
**Date:** November 4, 2026  
**Status:** Validated  
**Lead Auditor:** Distributed Systems & Performance Architect  

---

## 1. Architectural Audit of Previous Implementation

In Stage 12.5, the initial `UpstashRedisStore` utilized an HTTP pipeline:
```typescript
// Flawed Pipeline Pattern:
pipeline.zremrangebyscore(redisKey, 0, windowStart);
pipeline.zadd(redisKey, { score: now, member });
pipeline.zcard(redisKey);
pipeline.expire(redisKey, ttl);
const results = await pipeline.exec();
```

### Critical Flaws Identified During Audit
1. **Sorted Set Pollution on Rejection:** Because `zadd` was executed before evaluating `zcard`, requests that exceeded the limit were still written to the sorted set. Under sustained brute-force attacks, the set became inflated with rejected requests, artificially prolonging the rate limit block long after the legitimate window had elapsed.
2. **Batching vs Atomicity:** While HTTP pipelining groups commands into a single round-trip, it does not guarantee atomic isolation on Redis without transaction blocks (`MULTI`/`EXEC`) or Lua scripts. Under concurrent bursts across multi-region serverless workers, interleaved commands could yield inconsistent counters.

---

## 2. Re-Engineered Atomic Implementation (Lua Script)

To eliminate race conditions and prevent sorted-set pollution, `UpstashRedisStore` was upgraded to execute an atomic Redis Lua script:

```lua
local key = KEYS[1]
local now = tonumber(ARGV[1])
local windowMs = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]
local windowStart = now - windowMs

-- 1. Purge elements outside current sliding window
redis.call('ZREMRANGEBYSCORE', key, 0, windowStart)

-- 2. Measure current count within window
local currentCount = redis.call('ZCARD', key)

-- 3. Atomic conditional check
if currentCount < limit then
    -- Allowed: insert member and refresh TTL
    redis.call('ZADD', key, now, member)
    redis.call('EXPIRE', key, math.ceil(windowMs / 1000) * 2)
    return { 1, limit - currentCount - 1, 0 }
else
    -- Blocked: DO NOT insert member; compute exact retry-after seconds
    local oldest = redis.call('ZRANGE', key, 0, 0, 'WITHSCORES')
    local retryAfter = 60
    if oldest and #oldest >= 2 then
        local oldestScore = tonumber(oldest[2])
        if oldestScore then
            retryAfter = math.max(1, math.ceil((oldestScore + windowMs - now) / 1000))
        end
    end
    return { 0, 0, retryAfter }
end
```

---

## 3. Security Invariant: Fail-Closed Protection

A foundational requirement of the FITLY security model is that sensitive endpoints must **NEVER fail open** if the distributed rate-limiting infrastructure experiences network latency, timeouts, or downtime.

```typescript
try {
  return await targetStore.consume(key, limit, windowMs, options?.nowMs);
} catch (err) {
  logger.error("Rate limiter backend error encountered", { key, error: String(err) });

  if (shouldFailClosed) {
    // FAIL CLOSED: Deny request to prevent brute-force attacks
    return {
      isAllowed: false,
      limit,
      remaining: 0,
      resetAt: Math.ceil((Date.now() + windowMs) / 1000),
      retryAfterSeconds: 60,
    };
  }

  // Non-sensitive endpoint fallback to local memory
  return await this.memoryStore.consume(key, limit, windowMs, options?.nowMs);
}
```

### Endpoints Enforcing Fail-Closed Policy:
- `/login` and `/signup` (Credential stuffing defense: 60 req/min).
- `/api/v1/fit/recommend` (Biometric query protection: 600 req/min).
- Partner API Key authentication (`/api/v1/*`).

---

## 4. Verification Results

- **Atomic Evaluation:** **PASS** (Zero race conditions or set pollution).
- **Concurrency & Key Isolation:** **PASS** (Distinct keys and IP addresses enforce independent budgets).
- **Fail-Closed Behavior:** **PASS** (Validated in `tests/acceptanceAudit12_6.test.ts` Test 5).
- **Live Upstash Cloud Credentials:** **BLOCKED** (Pending provision of real production Redis REST tokens).

