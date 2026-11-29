import { describe, expect, it } from 'vitest';
import {
  buildSha256CacheKey,
  canonicalizeForHash,
  InFlightCoalescer,
  LruTtlCache,
  SlidingWindowRateLimiter,
} from '../../src/data-structures';
import { FakeClock } from '../fakes';

describe('LruTtlCache', () => {
  it('throws RangeError when capacity or TTL bounds are invalid', () => {
    expect(() => new LruTtlCache({ maxEntries: 0, defaultTtlMs: 1000 })).toThrow(
      RangeError,
    );
    expect(() => new LruTtlCache({ maxEntries: 1.5, defaultTtlMs: 1000 })).toThrow(
      RangeError,
    );
    expect(() => new LruTtlCache({ defaultTtlMs: 0 })).toThrow(RangeError);
    expect(() => new LruTtlCache({ defaultTtlMs: Number.NaN })).toThrow(RangeError);

    const cache = new LruTtlCache<string, number>({ defaultTtlMs: 1000 });
    expect(() => cache.set('a', 1, 0)).toThrow(RangeError);
    expect(cache.getStats().hitRatePct).toBe(0);
  });

  it('evicts least-recently-used entries and expires stale entries lazily', () => {
    const clock = new FakeClock();
    const cache = new LruTtlCache<string, number>({
      maxEntries: 2,
      defaultTtlMs: 1_000,
      clock,
    });

    expect(cache.get('missing')).toBeUndefined();
    cache.set('a', 1);
    cache.set('b', 2);
    expect(cache.get('a')).toBe(1);
    cache.set('a', 10, 5_000);
    cache.set('c', 3, 500);
    expect(cache.get('b')).toBeUndefined();
    expect(cache.get('c')).toBe(3);
    expect(cache.get('a')).toBe(10);

    clock.advanceMs(600);
    cache.set('d', 4, 200);
    expect(cache.get('d')).toBe(4);

    clock.advanceMs(300);
    expect(cache.get('d')).toBeUndefined();

    cache.set('e', 5, 100);
    clock.advanceMs(200);
    const stats = cache.getStats();
    expect(stats.size).toBe(1);
    expect(stats.evictions).toBe(1);
    expect(stats.expirations).toBeGreaterThanOrEqual(3);
    expect(stats.hitRatePct).toBeGreaterThan(0);

    expect(cache.delete('a')).toBe(true);
    expect(cache.delete('a')).toBe(false);
    cache.set('x', 99);
    cache.clear();
    expect(cache.getStats().size).toBe(0);
  });
});

describe('InFlightCoalescer', () => {
  it('deduplicates concurrent callers and clears key after resolve or reject', async () => {
    const coalescer = new InFlightCoalescer<string, string>();
    let runs = 0;
    let release!: () => void;
    const gate = new Promise<void>((r) => {
      release = r;
    });

    const p1 = coalescer.run('delhi', async () => {
      runs += 1;
      await gate;
      return 'snapshot-1';
    });
    const p2 = coalescer.run('delhi', async () => {
      runs += 1;
      return 'should-not-run';
    });

    expect(coalescer.activeCount).toBe(1);
    release();
    expect(await Promise.all([p1, p2])).toEqual(['snapshot-1', 'snapshot-1']);
    expect(runs).toBe(1);
    expect(coalescer.activeCount).toBe(0);

    await expect(
      coalescer.run('fail-key', async () => {
        throw new Error('upstream down');
      }),
    ).rejects.toThrow('upstream down');
    expect(coalescer.activeCount).toBe(0);
  });
});

describe('SlidingWindowRateLimiter', () => {
  it('enforces sliding quota, caps tracked keys, and prunes idle buckets', () => {
    expect(() => new SlidingWindowRateLimiter({ windowMs: 0, maxRequests: 5 })).toThrow(
      RangeError,
    );
    expect(
      () => new SlidingWindowRateLimiter({ windowMs: 1000, maxRequests: 0 }),
    ).toThrow(RangeError);

    const clock = new FakeClock();
    const limiter = new SlidingWindowRateLimiter({
      windowMs: 1_000,
      maxRequests: 2,
      maxKeys: 10,
      clock,
    });

    expect(limiter.consume('ip-1').remaining).toBe(1);
    clock.advanceMs(200);
    expect(limiter.consume('ip-1').remaining).toBe(0);

    const blocked = limiter.consume('ip-1');
    expect(blocked.allowed).toBe(false);
    expect(blocked.retryAfterSeconds).toBe(1);

    clock.advanceMs(900);
    expect(limiter.consume('ip-1').allowed).toBe(true);

    for (let k = 0; k < 15; k++) limiter.consume(`client-${k}`);
    expect(limiter.bucketCount).toBe(10);

    clock.advanceMs(2_000);
    limiter.consume('fresh-client');
    expect(limiter.pruneIdleBuckets()).toBe(9);
    expect(limiter.bucketCount).toBe(1);

    const defaultLimiter = new SlidingWindowRateLimiter({
      windowMs: 1_000,
      maxRequests: 2,
    });
    expect(defaultLimiter.consume('default-ip').allowed).toBe(true);
  });
});

describe('Canonical SHA-256 Cache Keys', () => {
  it('returns identical digests regardless of nested object key order', () => {
    const k1 = buildSha256CacheKey('ns', {
      b: 2,
      a: [1, null, undefined, { y: true, x: 'hi' }],
    });
    const k2 = buildSha256CacheKey('ns', {
      a: [1, null, undefined, { x: 'hi', y: true }],
      b: 2,
    });
    expect(k1).toBe(k2);
    expect(k1.startsWith('ns:')).toBe(true);
    expect(canonicalizeForHash({ b: 1, a: 2 })).toBe('{"a":2,"b":1}');
  });
});
