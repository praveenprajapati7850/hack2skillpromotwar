import { systemClock, type Clock } from '../utils/clock';

/** Default cap on tracked client keys to bound server memory. */
export const DEFAULT_MAX_RATE_LIMIT_KEYS = 2000;

/** Decision returned by SlidingWindowRateLimiter.consume(). */
export interface RateLimitDecision {
  readonly allowed: boolean;
  readonly limit: number;
  readonly remaining: number;
  readonly retryAfterSeconds: number;
}

/** Configuration options for SlidingWindowRateLimiter. */
export interface SlidingWindowRateLimiterOptions {
  readonly windowMs: number;
  readonly maxRequests: number;
  readonly maxKeys?: number;
  readonly clock?: Clock;
}

/** Sliding-window rate limiter tracking recent request timestamps per client key. */
export class SlidingWindowRateLimiter {
  // Map tracks bounded per-client timestamp logs and evicts oldest keys on overflow.
  private readonly buckets = new Map<string, number[]>();
  private readonly windowMs: number;
  private readonly maxRequests: number;
  private readonly maxKeys: number;
  private readonly clock: Clock;

  constructor(options: SlidingWindowRateLimiterOptions) {
    if (!Number.isFinite(options.windowMs) || options.windowMs <= 0) {
      throw new RangeError('windowMs must be a positive finite number.');
    }
    if (!Number.isInteger(options.maxRequests) || options.maxRequests < 1) {
      throw new RangeError('maxRequests must be a positive integer.');
    }
    this.windowMs = options.windowMs;
    this.maxRequests = options.maxRequests;
    this.maxKeys = Math.max(10, options.maxKeys ?? DEFAULT_MAX_RATE_LIMIT_KEYS);
    this.clock = options.clock ?? systemClock;
  }

  /** Number of active client keys currently tracked. */
  get bucketCount(): number {
    return this.buckets.size;
  }

  private evictOldestBucketIfFull(): void {
    if (this.buckets.size <= this.maxKeys) return;
    const oldestKey = this.buckets.keys().next().value;
    if (oldestKey !== undefined) this.buckets.delete(oldestKey);
  }

  /** Records a request for key and returns whether it fits inside the sliding window. */
  consume(key: string): RateLimitDecision {
    const now = this.clock.nowMs();
    const recent = (this.buckets.get(key) ?? []).filter((ts) => ts > now - this.windowMs);
    if (recent.length >= this.maxRequests) {
      const oldest = recent[0] ?? now;
      this.buckets.set(key, recent);
      return {
        allowed: false,
        limit: this.maxRequests,
        remaining: 0,
        retryAfterSeconds: Math.max(1, Math.ceil((oldest + this.windowMs - now) / 1000)),
      };
    }
    recent.push(now);
    this.buckets.delete(key);
    this.buckets.set(key, recent);
    this.evictOldestBucketIfFull();
    return {
      allowed: true,
      limit: this.maxRequests,
      remaining: Math.max(0, this.maxRequests - recent.length),
      retryAfterSeconds: 0,
    };
  }

  /** Removes completely idle client buckets to reclaim memory. */
  pruneIdleBuckets(): number {
    const cutoff = this.clock.nowMs() - this.windowMs;
    let removed = 0;
    for (const [key, timestamps] of this.buckets) {
      const latest = timestamps.at(-1);
      if (latest === undefined || latest <= cutoff) {
        this.buckets.delete(key);
        removed += 1;
      }
    }
    return removed;
  }
}
