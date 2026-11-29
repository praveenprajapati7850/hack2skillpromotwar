# Testing, Validation & Maintainability Strategy

VayuSaathi AI uses a multi-layered testing pyramid across all three workspaces (`@vayu/shared`, `@vayu/backend`, `@vayu/frontend`) with zero real network calls or API keys in tests, full dependency injection via `createApp(deps)` and in-memory fakes, a `fast-check` randomized window check, `supertest` HTTP integration tests, React Testing Library + `jest-axe` accessibility audits, shared Zod contract verification, and Playwright + `@axe-core/playwright` end-to-end tests.

## Automated Test Suites Summary

| Workspace        | Suite File                                                      | Scope Verified                                                                                                                                                                                           |
| :--------------- | :-------------------------------------------------------------- | :------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@vayu/shared`   | `shared/tests/unit/cpcb.test.ts`                                | All 6 CPCB NAQI pollutants across exact boundaries, Severe slope & 500 ceiling disclosure, `official-cpcb-measured` vs `indicative-modelled-estimate`, stale filtering, `16/24h` & `6/8h` coverage rules |
| `@vayu/shared`   | `shared/tests/unit/activityWindows.test.ts`                     | Timestamp-validated running-sum activity windows, missing/duplicate/non-hourly/O₃ conflicts, and atmospheric stagnation risk                                                                             |
| `@vayu/shared`   | `shared/tests/unit/exposureModels.test.ts`                      | CADR sizing & indoor steady-state scenarios, commute CO₂ & inhaled PM2.5, What-If mode-shift simulator                                                                                                   |
| `@vayu/shared`   | `shared/tests/property/algorithms.property.test.ts`             | Randomized `fast-check` sanity check comparing `buildContiguousActivityWindows` against brute-force window averages                                                                                      |
| `@vayu/backend`  | `backend/tests/unit/dataStructures.test.ts`                     | `LruTtlCache` LRU/TTL/expiry/capacity, `InFlightCoalescer` dedup & cleanup, `SlidingWindowRateLimiter` quota/eviction, SHA-256 `cacheKey`                                                                |
| `@vayu/backend`  | `backend/tests/unit/configAndProviders.test.ts`                 | Zod `env.ts` validation, `trustProxy`, logger redaction, HTTP units/timeouts, Open-Meteo & OpenAQ providers                                                                                              |
| `@vayu/backend`  | `backend/tests/unit/services.test.ts`                           | `airQualityService` cache/merging/search fallback, `routineService` caching & error sanitization                                                                                                         |
| `@vayu/backend`  | `backend/tests/unit/middlewareEdge.test.ts`                     | Exact-origin CORS, error handler branches, mutable clock, default logger streams                                                                                                                         |
| `@vayu/backend`  | `backend/tests/unit/providerAndFallbackEdge.test.ts`            | OpenAQ failure/unit edge cases, stale station exclusion, Hindi/severe deterministic routine fallback                                                                                                     |
| `@vayu/backend`  | `backend/tests/integration/api.integration.test.ts`             | `supertest` HTTP flows via `createApp(deps)`: `/api/health`, `/api/locations/search`, `/api/air-quality`, `/api/routine/generate`, Helmet, CORS, `429`, `413`, `400`, `502`                              |
| `@vayu/frontend` | `frontend/tests/unit/apiClient.test.ts`                         | Zod-validated `apiClient`, `AbortSignal`, error extraction, and invalid contract guards                                                                                                                  |
| `@vayu/frontend` | `frontend/tests/unit/storageAndUtils.test.ts`                   | Versioned `localStorage` envelopes & corruption/quota fallback, `aqiStyles`, `formParsers`                                                                                                               |
| `@vayu/frontend` | `frontend/tests/unit/hooks.test.tsx`                            | `useDebouncedValue`, `useAirQualitySnapshot`, `useDailyRoutine`, `useLocationSearch`, `useAirAnalytics`, `useExposureComparison`, `useSimulatorState`, `useAccessibleDialog`                             |
| `@vayu/frontend` | `frontend/tests/components/AppShellAndModal.test.tsx`           | Full `App` boot, Location modal search, mobile drawer, `ErrorBoundary` crash recovery, `CopyButton`, `StatusBanner`, context guard errors                                                                |
| `@vayu/frontend` | `frontend/tests/components/FeaturesAndA11y.test.tsx`            | Interactive journeys + `jest-axe` 0-violation WCAG audits across all 6 views                                                                                                                             |
| `@vayu/frontend` | `frontend/tests/components/NavigationAndDashboardEdge.test.tsx` | Route navigation, location modal edge states, Dashboard retry/stale/null snapshots, SVG interactions                                                                                                     |
| `@vayu/frontend` | `frontend/tests/components/FeatureFormsEdge.test.tsx`           | Indoor CADR states, Commute missing PM2.5, What-If reverse shifts, Planner errors, dialog Escape/cancel                                                                                                  |
| `@vayu/frontend` | `frontend/tests/contract/schemas.contract.test.ts`              | Shared `@vayu/shared` Zod contract alignment for snapshot, search, and routine payloads                                                                                                                  |
| `@vayu/frontend` | `frontend/tests/e2e/app.spec.ts`                                | Playwright + `@axe-core/playwright` WCAG 2.2 AA audit across all 6 tabs, keyboard city search, and 320px mobile overflow check                                                                           |

## Enforced V8 Coverage (`npm run test:coverage`)

Each workspace enforces global V8 coverage thresholds in its `vitest.config.ts`:

- `@vayu/shared`: >= 85% statements, branches, functions, and lines.
- `@vayu/backend`: >= 85% statements/functions/lines and >= 80% branches.
- `@vayu/frontend`: >= 85% statements/functions/lines and >= 80% branches.

## Verification Commands

```bash
npm run typecheck         # Strict TypeScript check across all 3 workspaces + root
npm run lint              # Oxlint --deny-warnings across source and test files
npm run format:check      # Prettier uniform formatting verification
npm run test:run          # Run all deterministic Vitest unit/property/integration/component tests
npm run test:coverage     # Run all tests with enforced V8 coverage thresholds
npm run bench             # Run backend LruTtlCache micro-benchmark
npm run build             # Build frontend/dist (Vite 8) + verify Vercel api/index.ts bundle
npm run check             # Full CI gate: typecheck + lint + format:check + test:coverage + build
```
