# Efficiency & Performance Architecture

VayuSaathi AI combines single-pass sliding-window calculations ([docs/ALGORITHMS.md](ALGORITHMS.md)), bounded-memory backend caching & request coalescing, split React contexts, and Vite 8 / Rolldown code-splitting for predictable latency and bundle size.

## Backend Caching, Coalescing & Rate-Limit Efficiency

- **Bounded LRU+TTL Cache (`backend/src/data-structures/LruTtlCache.ts`)**:
  - SHA-256 canonical cache keys (`cacheKey.ts`) prevent raw user notes from appearing in keys.
  - Hard capacity bounds (`maxEntries = 100` default) using `Map` insertion-order recency refresh and LRU eviction.
  - Dedicated TTL tiers: **10 min** air-quality snapshots (bypassable via `refresh=1`), **60 min** geocoding results, **15 min** validated Gemini routine plans.
- **In-Flight Request Coalescing (`backend/src/data-structures/InFlightCoalescer.ts`)**:
  - Deduplicates concurrent identical cache-miss requests so simultaneous callers share a single upstream Open-Meteo / OpenAQ / Gemini promise, eliminating thundering-herd stampedes.
- **Sliding-Window Rate Limiter (`backend/src/data-structures/SlidingWindowRateLimiter.ts`)**:
  - Tracks active request timestamps per client IP with periodic idle-bucket pruning and a bounded `maxKeys = 2,000` cap.
- **Parallel Upstream Fetching (`backend/src/services/airQualityService.ts`)**:
  - Open-Meteo Air Quality, Open-Meteo Weather, and optional OpenAQ v3 queries execute concurrently via `Promise.all` with strict `AbortController` timeouts.

## Frontend Rendering & Request Cancellation

- **Split React Contexts (`frontend/src/context/`)**:
  - Separating `AppStateContext` from `AppActionsContext` + focused selector hooks (`selectors.ts`) prevents action-only consumers from re-rendering on data updates.
- **Offline-Resilient City Autocomplete (`frontend/src/hooks/useLocationSearch.ts`)**:
  - Filters `PRESET_LOCATIONS` immediately for instant offline fallback paired with `250ms` debouncing (`useDebouncedValue`), `Map` deduplication, and `AbortController` cancellation.
- **Race-Safe Snapshot & Routine Fetching**:
  - `useAirQualitySnapshot` and `useDailyRoutine` cancel superseded HTTP requests with `AbortController` and clear stale routines immediately on city switch.
- **Lightweight SVG Charting & Code Splitting**:
  - Zero heavy charting libraries (`ForecastChartSvg.tsx` is a pure custom SVG), `React.memo` on presentation components, and manual vendor bundle splitting (`vendor-react`, `vendor-icons`, `vendor-zod`) in `frontend/vite.config.ts`.
