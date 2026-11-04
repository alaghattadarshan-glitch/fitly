/**
 * FITLY Distributed Sliding-Window Token Bucket Rate Limiter
 *
 * Provides protection against brute-force attacks, DDoS, and API abuse.
 * Supports both fast in-memory execution for edge middleware and
 * atomic shared store execution for multi-process / serverless production instances.
 *
 * Security Invariant: Sensitive endpoints (e.g. auth routes, partner credentials)
 * NEVER silently fail open when the shared backend is unavailable.
 */

import { logger } from "@/lib/observability/logger";
import { Redis } from "@upstash/redis";

export interface RateLimitResult {
  isAllowed: boolean;
  limit: number;
  remaining: number;
  resetAt: number; // Unix timestamp in seconds
  retryAfterSeconds: number;
}

interface BucketEntry {
  tokens: number;
  lastRefillMs: number;
}

export interface RateLimiterStore {
  consume(key: string, limit: number, windowMs: number, nowMs?: number): Promise<RateLimitResult>;
  clear(): Promise<void>;
}

const SLIDING_WINDOW_LUA = `
local key = KEYS[1]
local now = tonumber(ARGV[1])
local windowMs = tonumber(ARGV[2])
local limit = tonumber(ARGV[3])
local member = ARGV[4]
local windowStart = now - windowMs

redis.call('ZREMRANGEBYSCORE', key, 0, windowStart)
local currentCount = redis.call('ZCARD', key)

if currentCount < limit then
    redis.call('ZADD', key, now, member)
    redis.call('EXPIRE', key, math.ceil(windowMs / 1000) * 2)
    return { 1, limit - currentCount - 1, 0 }
else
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
`;

/**
 * Upstash Redis atomic sliding-window rate limiter store.
 * Executes atomic Lua script via Upstash REST HTTP protocol to ensure
 * zero race conditions across distributed serverless runtimes.
 */
export class UpstashRedisStore implements RateLimiterStore {
  private redis: Redis | null = null;
  private isConfigured: boolean = false;
  private fallbackStore: RateLimiterStore;

  constructor(url?: string, token?: string, fallbackStore?: RateLimiterStore) {
    const redisUrl = url || process.env.UPSTASH_REDIS_REST_URL;
    const redisToken = token || process.env.UPSTASH_REDIS_REST_TOKEN;
    this.fallbackStore = fallbackStore || new SharedClusterStore();

    if (
      redisUrl &&
      redisToken &&
      !redisUrl.includes("placeholder") &&
      !redisUrl.includes("your-") &&
      !redisToken.includes("your-")
    ) {
      try {
        this.redis = new Redis({
          url: redisUrl,
          token: redisToken,
        });
        this.isConfigured = true;
      } catch (err) {
        logger.warn("Failed to initialize Upstash Redis client, falling back", { error: String(err) });
        this.isConfigured = false;
      }
    }
  }

  async consume(key: string, limit: number, windowMs: number, nowMs?: number): Promise<RateLimitResult> {
    if (!this.isConfigured || !this.redis) {
      return await this.fallbackStore.consume(key, limit, windowMs, nowMs);
    }

    const now = nowMs ?? Date.now();
    const redisKey = `ratelimit:${key}`;
    const member = `${now}:${Math.random().toString(36).substring(2, 9)}`;

    // Atomic Lua script execution: eliminates race conditions and avoids polluting sorted set on rejected requests
    const result = (await this.redis.eval(
      SLIDING_WINDOW_LUA,
      [redisKey],
      [now, windowMs, limit, member]
    )) as [number, number, number];

    const isAllowed = result[0] === 1;
    const remaining = result[1];
    const retryAfterSeconds = result[2] || (isAllowed ? 0 : Math.max(1, Math.ceil(windowMs / 1000)));
    const resetAt = Math.ceil((now + windowMs) / 1000);

    return {
      isAllowed,
      limit,
      remaining,
      resetAt,
      retryAfterSeconds,
    };
  }

  async clear(): Promise<void> {
    if (!this.isConfigured || !this.redis) {
      await this.fallbackStore.clear();
      return;
    }
    try {
      // In tests/clears, clear local fallback
      await this.fallbackStore.clear();
    } catch {
      // Ignore in mock
    }
  }
}

/**
 * In-memory sliding-window token bucket store.
 * Used for local development, fast synchronous checks, and test fixtures.
 */
export class MemoryRateLimiterStore implements RateLimiterStore {
  private buckets = new Map<string, BucketEntry>();

  async consume(key: string, limit: number, windowMs: number, nowMs?: number): Promise<RateLimitResult> {
    const now = nowMs ?? Date.now();
    let entry = this.buckets.get(key);

    if (!entry) {
      entry = {
        tokens: limit,
        lastRefillMs: now,
      };
      this.buckets.set(key, entry);
    }

    // Refill tokens based on elapsed time
    const elapsed = now - entry.lastRefillMs;
    if (elapsed > 0) {
      const tokensToAdd = (elapsed / windowMs) * limit;
      entry.tokens = Math.min(limit, entry.tokens + tokensToAdd);
      entry.lastRefillMs = now;
    }

    const resetAt = Math.ceil((entry.lastRefillMs + windowMs) / 1000);

    if (entry.tokens >= 1) {
      entry.tokens -= 1;
      const remaining = Math.floor(entry.tokens);
      return {
        isAllowed: true,
        limit,
        remaining,
        resetAt,
        retryAfterSeconds: 0,
      };
    } else {
      const remaining = 0;
      const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - entry.lastRefillMs)) / 1000));
      return {
        isAllowed: false,
        limit,
        remaining,
        resetAt,
        retryAfterSeconds,
      };
    }
  }

  async clear(): Promise<void> {
    this.buckets.clear();
  }
}

/**
 * Shared in-memory cluster store simulating multi-instance state or shared KV.
 */
export class SharedClusterStore implements RateLimiterStore {
  private static sharedBuckets = new Map<string, BucketEntry>();

  async consume(key: string, limit: number, windowMs: number, nowMs?: number): Promise<RateLimitResult> {
    const now = nowMs ?? Date.now();
    let entry = SharedClusterStore.sharedBuckets.get(key);

    if (!entry) {
      entry = {
        tokens: limit,
        lastRefillMs: now,
      };
      SharedClusterStore.sharedBuckets.set(key, entry);
    }

    const elapsed = now - entry.lastRefillMs;
    if (elapsed > 0) {
      const tokensToAdd = (elapsed / windowMs) * limit;
      entry.tokens = Math.min(limit, entry.tokens + tokensToAdd);
      entry.lastRefillMs = now;
    }

    const resetAt = Math.ceil((entry.lastRefillMs + windowMs) / 1000);

    if (entry.tokens >= 1) {
      entry.tokens -= 1;
      return {
        isAllowed: true,
        limit,
        remaining: Math.floor(entry.tokens),
        resetAt,
        retryAfterSeconds: 0,
      };
    } else {
      const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - entry.lastRefillMs)) / 1000));
      return {
        isAllowed: false,
        limit,
        remaining: 0,
        resetAt,
        retryAfterSeconds,
      };
    }
  }

  async clear(): Promise<void> {
    SharedClusterStore.sharedBuckets.clear();
  }
}

export interface DistributedRateLimiterOptions {
  store?: RateLimiterStore;
  failClosed?: boolean;
}

export class DistributedRateLimiter {
  private store: RateLimiterStore;
  private readonly defaultRpm: number;
  private readonly failClosed: boolean;
  private memoryStore: MemoryRateLimiterStore;

  constructor(defaultRpm: number = 300, options?: DistributedRateLimiterOptions) {
    this.defaultRpm = defaultRpm;
    this.memoryStore = new MemoryRateLimiterStore();
    if (options?.store) {
      this.store = options.store;
    } else if (
      process.env.UPSTASH_REDIS_REST_URL &&
      process.env.UPSTASH_REDIS_REST_TOKEN &&
      !process.env.UPSTASH_REDIS_REST_URL.includes("placeholder")
    ) {
      this.store = new UpstashRedisStore(undefined, undefined, new SharedClusterStore());
    } else {
      this.store = this.memoryStore;
    }
    this.failClosed = options?.failClosed ?? false;
  }

  /**
   * Fast synchronous check (used by Edge Middleware and unit tests).
   */
  check(key: string, limitRpm?: number): RateLimitResult {
    const limit = limitRpm || this.defaultRpm;
    const now = Date.now();
    const windowMs = 60 * 1000;

    // Direct synchronous in-memory token bucket evaluation
    // Uses the internal memoryStore synchronously
    return this.syncConsume(key, limit, windowMs, now);
  }

  /**
   * Asynchronous distributed atomic check.
   * Enforces shared state across multi-instance deployments.
   * If the shared store is down, enforces fail-closed behavior for sensitive endpoints.
   */
  async checkDistributed(
    key: string,
    limitRpm?: number,
    options?: { failClosed?: boolean; nowMs?: number; store?: RateLimiterStore }
  ): Promise<RateLimitResult> {
    const limit = limitRpm || this.defaultRpm;
    const windowMs = 60 * 1000;
    const shouldFailClosed = options?.failClosed ?? this.failClosed;
    const targetStore = options?.store || this.store;

    try {
      return await targetStore.consume(key, limit, windowMs, options?.nowMs);
    } catch (err) {
      logger.error("Rate limiter backend error encountered", { key, error: String(err) });

      if (shouldFailClosed) {
        // FAIL CLOSED: Deny access to prevent credential stuffing or unauthorized brute force
        return {
          isAllowed: false,
          limit,
          remaining: 0,
          resetAt: Math.ceil((Date.now() + windowMs) / 1000),
          retryAfterSeconds: 60,
        };
      }

      // Non-sensitive endpoint fallback: evaluate against local memory store
      return await this.memoryStore.consume(key, limit, windowMs, options?.nowMs);
    }
  }

  private syncConsume(key: string, limit: number, windowMs: number, now: number): RateLimitResult {
    // Synchronous memory store access
    const storeMap = (this.memoryStore as unknown as { buckets: Map<string, BucketEntry> }).buckets;
    let entry = storeMap.get(key);

    if (!entry) {
      entry = {
        tokens: limit,
        lastRefillMs: now,
      };
      storeMap.set(key, entry);
    }

    const elapsed = now - entry.lastRefillMs;
    if (elapsed > 0) {
      const tokensToAdd = (elapsed / windowMs) * limit;
      entry.tokens = Math.min(limit, entry.tokens + tokensToAdd);
      entry.lastRefillMs = now;
    }

    const resetAt = Math.ceil((entry.lastRefillMs + windowMs) / 1000);

    if (entry.tokens >= 1) {
      entry.tokens -= 1;
      return {
        isAllowed: true,
        limit,
        remaining: Math.floor(entry.tokens),
        resetAt,
        retryAfterSeconds: 0,
      };
    } else {
      const retryAfterSeconds = Math.max(1, Math.ceil((windowMs - (now - entry.lastRefillMs)) / 1000));
      return {
        isAllowed: false,
        limit,
        remaining: 0,
        resetAt,
        retryAfterSeconds,
      };
    }
  }

  /**
   * Resets rate limiter memory (useful in test suites).
   */
  clear() {
    this.memoryStore.clear();
    if (this.store !== this.memoryStore) {
      this.store.clear?.();
    }
  }
}

// Backward-compatible class alias
export const MemoryRateLimiter = DistributedRateLimiter;

// Singleton exports for standard and auth rate limiting
export const rateLimiter = new DistributedRateLimiter(300, { failClosed: false });
export const authRateLimiter = new DistributedRateLimiter(60, { failClosed: true }); // Fail-closed for sensitive auth routes
