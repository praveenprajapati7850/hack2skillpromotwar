# Data Structures & Algorithms

VayuSaathi AI uses simple, readable code by default and keeps data structures only where they eliminate repeated work or bound memory.

| Operation                          | Data Structure Used                                  | Where                                                     | Why                                                                  |
| :--------------------------------- | :--------------------------------------------------- | :-------------------------------------------------------- | :------------------------------------------------------------------- |
| Bounded LRU + TTL cache            | `Map` insertion order (`LruTtlCache`)                | `backend/src/data-structures/LruTtlCache.ts`              | Evicts oldest entries and refreshes hits without scanning keys       |
| Concurrent request coalescing      | `Map<K, Promise<V>>` (`InFlightCoalescer`)           | `backend/src/data-structures/InFlightCoalescer.ts`        | Shares one upstream request across simultaneous callers              |
| Sliding-window rate limiting       | `Map<string, number[]>` (`SlidingWindowRateLimiter`) | `backend/src/data-structures/SlidingWindowRateLimiter.ts` | Tracks per-IP request timestamps with bounded key eviction           |
| Contiguous activity window ranking | Running-sum sliding window                           | `shared/src/compute/slidingWindows.ts`                    | Computes window AQI and PM2.5 averages in one pass over valid runs   |
| Duplicate timestamp filtering      | `Set<number>`                                        | `shared/src/compute/activityWindowSeries.ts`              | Skips duplicate hourly timestamps cleanly during normalization       |
| Forecast weather timestamp join    | `Map<string, IndexedWeatherPoint>`                   | `backend/src/services/hourlyForecastBuilder.ts`           | Aligns weather points to air-quality timestamps without nested loops |
| Location result deduplication      | `Map<string, LocationPoint>`                         | `frontend/src/hooks/useLocationSearch.ts`                 | Merges matching Indian presets and remote geocoding results          |
