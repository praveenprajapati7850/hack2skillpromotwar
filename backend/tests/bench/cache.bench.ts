import { describe, test } from 'vitest';
import { LruTtlCache } from '../../src/data-structures';
import { FakeClock } from '../fakes';

function runLruWorkload(n: number): void {
  const cache = new LruTtlCache<string, number>({
    maxEntries: 512,
    defaultTtlMs: 60_000,
    clock: new FakeClock(),
  });
  for (let i = 0; i < n; i++) {
    cache.set(`k-${i % 1024}`, i);
    cache.get(`k-${(i * 7) % 1024}`);
  }
}

function runNaiveScanCacheWorkload(n: number): void {
  const store = new Map<string, { value: number; lastUsed: number }>();
  let tick = 0;
  for (let i = 0; i < n; i++) {
    tick += 1;
    const key = `k-${i % 1024}`;
    if (!store.has(key) && store.size >= 512) {
      let oldestKey: string | null = null;
      let oldestTick = Infinity;
      for (const [k, entry] of store.entries()) {
        if (entry.lastUsed < oldestTick) {
          oldestTick = entry.lastUsed;
          oldestKey = k;
        }
      }
      if (oldestKey !== null) store.delete(oldestKey);
    }
    store.set(key, { value: i, lastUsed: tick });
    const hit = store.get(`k-${(i * 7) % 1024}`);
    if (hit !== undefined) hit.lastUsed = tick;
  }
}

describe('LruTtlCache Benchmark', () => {
  test('compares Map-order LRU eviction against naive linear scan', async ({ bench }) => {
    await bench.compare(
      bench('LruTtlCache [n=10,000]', () => runLruWorkload(10_000)),
      bench('Naive scan cache [n=10,000]', () => runNaiveScanCacheWorkload(10_000)),
    );
  });
});
