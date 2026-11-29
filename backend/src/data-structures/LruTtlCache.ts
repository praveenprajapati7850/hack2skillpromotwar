import { systemClock, type Clock } from '../utils/clock';

/** Default upper bound on cached entries per LruTtlCache instance. */
export const DEFAULT_MAX_CACHE_ENTRIES = 100;

/** Runtime cache telemetry returned by getStats(). */
export interface CacheStats {
  readonly size: number;
  readonly maxEntries: number;
  readonly hits: number;
  readonly misses: number;
  readonly evictions: number;
  readonly expirations: number;
  readonly hitRatePct: number;
}

/** Configuration options for LruTtlCache. */
export interface LruTtlCacheOptions {
  readonly maxEntries?: number;
  readonly defaultTtlMs: number;
  readonly clock?: Clock;
}

interface CacheEntry<V> {
  readonly value: V;
  readonly expiresAt: number;
}

/** Bounded LRU + TTL cache backed by JS Map insertion order. */
export class LruTtlCache<K, V> {
  // Map preserves insertion order, giving O(1) recency refresh and oldest-key eviction.
  private readonly store = new Map<K, CacheEntry<V>>();
  private readonly maxEntries: number;
  private readonly defaultTtlMs: number;
  private readonly clock: Clock;
  private hits = 0;
  private misses = 0;
  private evictions = 0;
  private expirations = 0;

  constructor(options: LruTtlCacheOptions) {
    const maxEntries = options.maxEntries ?? DEFAULT_MAX_CACHE_ENTRIES;
    if (!Number.isInteger(maxEntries) || maxEntries < 1)
      throw new RangeError('maxEntries must be a positive integer.');
    if (!Number.isFinite(options.defaultTtlMs) || options.defaultTtlMs <= 0)
      throw new RangeError('defaultTtlMs must be a positive finite number.');
    this.maxEntries = maxEntries;
    this.defaultTtlMs = options.defaultTtlMs;
    this.clock = options.clock ?? systemClock;
  }

  /** Returns cached value if unexpired and marks it most-recently-used. */
  get(key: K): V | undefined {
    const entry = this.store.get(key);
    if (!entry) {
      this.misses += 1;
      return undefined;
    }
    if (this.clock.nowMs() >= entry.expiresAt) {
      this.store.delete(key);
      this.expirations += 1;
      this.misses += 1;
      return undefined;
    }
    this.store.delete(key);
    this.store.set(key, entry);
    this.hits += 1;
    return entry.value;
  }

  /** Inserts or updates a key with TTL, evicting the oldest entry if over capacity. */
  set(key: K, value: V, ttlMs = this.defaultTtlMs): void {
    if (!Number.isFinite(ttlMs) || ttlMs <= 0)
      throw new RangeError('ttlMs must be a positive finite number.');
    const now = this.clock.nowMs();
    this.store.delete(key);
    this.store.set(key, { value, expiresAt: now + ttlMs });
    if (this.store.size <= this.maxEntries) return;
    const oldest = this.store.entries().next();
    if (!oldest.done) {
      this.store.delete(oldest.value[0]);
      if (now >= oldest.value[1].expiresAt) this.expirations += 1;
      else this.evictions += 1;
    }
  }

  /** Deletes a single key if present. */
  delete = (key: K): boolean => this.store.delete(key);

  /** Removes all cached entries. */
  clear = (): void => this.store.clear();

  /** Sweeps expired entries and returns how many were removed. */
  pruneExpired(): number {
    const now = this.clock.nowMs();
    let removed = 0;
    for (const [key, entry] of this.store) {
      if (now >= entry.expiresAt) {
        this.store.delete(key);
        this.expirations += 1;
        removed += 1;
      }
    }
    return removed;
  }

  /** Returns live cache utilization and hit-rate metrics. */
  getStats(): CacheStats {
    this.pruneExpired();
    const total = this.hits + this.misses;
    return {
      size: this.store.size,
      maxEntries: this.maxEntries,
      hits: this.hits,
      misses: this.misses,
      evictions: this.evictions,
      expirations: this.expirations,
      hitRatePct: total > 0 ? Math.round((this.hits / total) * 1000) / 10 : 0,
    };
  }
}
