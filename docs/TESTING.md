# Testing, Validation & Maintainability Strategy

VayuSaathi AI uses a multi-layered testing pyramid across all three workspaces (`@vayu/shared`, `@vayu/backend`, `@vayu/frontend`) with zero real network calls or API keys in unit/component/integration tests, dependency injection via `createApp(deps)` and in-memory fakes, a `fast-check` randomized window check, `supertest` HTTP integration tests, React Testing Library + `jest-axe` accessibility audits, shared Zod contract checks, and Playwright + `@axe-core/playwright` end-to-end tests.

## Automated Test Suites

| Workspace        | Suite File                                                      | Scope Verified                                                                                                                                                               |
| :--------------- | :-------------------------------------------------------------- | :--------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `@vayu/shared`   | `shared/tests/unit/cpcb.test.ts`                                | All 6 CPCB NAQI pollutants across boundaries, Severe ceiling, official vs indicative provenance, stale exclusion, `16/24h` & `6/8h` rules, `Clock`                           |
| `@vayu/shared`   | `shared/tests/unit/activityWindows.test.ts`                     | Timestamp-validated contiguous activity windows, gaps/duplicates/O₃ conflicts, empty-metric windows, atmospheric stagnation risk                                             |
| `@vayu/shared`   | `shared/tests/unit/exposureModels.test.ts`                      | CADR sizing & indoor steady-state scenarios, commute CO₂ & inhaled PM2.5, What-If mode-shift simulator                                                                       |
| `@vayu/shared`   | `shared/tests/property/algorithms.property.test.ts`             | Randomized `fast-check` check verifying `buildContiguousActivityWindows` against naive slice computation                                                                     |
| `@vayu/backend`  | `backend/tests/unit/dataStructures.test.ts`                     | `LruTtlCache` LRU/TTL/expiry/capacity, `InFlightCoalescer` dedup & cleanup, `SlidingWindowRateLimiter` quota/eviction, SHA-256 `cacheKey`                                    |
| `@vayu/backend`  | `backend/tests/unit/configAndProviders.test.ts`                 | Zod `env.ts` validation, `resolveTrustProxySetting`, logger redaction, Open-Meteo & OpenAQ providers                                                                         |
| `@vayu/backend`  | `backend/tests/unit/geminiProvider.test.ts`                     | `createGeminiRoutineGenerator` null/configured state and injected `GeminiModelsClient` responses                                                                             |
| `@vayu/backend`  | `backend/tests/unit/services.test.ts`                           | `airQualityService` cache/merging/search fallback, `routineService` caching, text & error sanitization                                                                       |
| `@vayu/backend`  | `backend/tests/unit/middlewareEdge.test.ts`                     | Exact-origin CORS, error handler branches, trusted/untrusted `X-Forwarded-For` rate limits, mutable clock, default logger streams                                            |
| `@vayu/backend`  | `backend/tests/unit/providerAndFallbackEdge.test.ts`            | OpenAQ failure/unit edge cases, stale station exclusion, Hindi/severe deterministic routine fallback                                                                         |
| `@vayu/backend`  | `backend/tests/integration/api.integration.test.ts`             | `supertest` HTTP flows via `createApp(deps)`: `/api/health`, `/api/locations/search`, `/api/air-quality`, `/api/routine/generate`, errors, `429`                             |
| `@vayu/frontend` | `frontend/tests/unit/apiClient.test.ts`                         | Zod-validated `apiClient`, `AbortSignal`, error extraction, and invalid contract guards                                                                                      |
| `@vayu/frontend` | `frontend/tests/unit/storageAndUtils.test.ts`                   | Versioned `localStorage` envelopes & corruption/quota fallback, `aqiStyles`, `formParsers`                                                                                   |
| `@vayu/frontend` | `frontend/tests/unit/hooks.test.tsx`                            | `useDebouncedValue`, `useAirQualitySnapshot`, `useDailyRoutine`, `useLocationSearch`, `useAirAnalytics`, `useExposureComparison`, `useSimulatorState`, `useAccessibleDialog` |
| `@vayu/frontend` | `frontend/tests/components/AppShellAndModal.test.tsx`           | Full `App` boot, Location modal search, mobile drawer, `ErrorBoundary` crash recovery, `CopyButton`, `StatusBanner`, context guard errors                                    |
| `@vayu/frontend` | `frontend/tests/components/FeaturesAndA11y.test.tsx`            | Interactive journeys + `jest-axe` 0-violation WCAG audits across all 6 views                                                                                                 |
| `@vayu/frontend` | `frontend/tests/components/NavigationAndDashboardEdge.test.tsx` | Route navigation, location modal edge states, Dashboard retry/stale/null snapshots, SVG interactions                                                                         |
| `@vayu/frontend` | `frontend/tests/components/FeatureFormsEdge.test.tsx`           | Indoor CADR states, Commute missing PM2.5, What-If reverse shifts, Planner API flows, Community missing-snapshot view                                                        |
| `@vayu/frontend` | `frontend/tests/components/UiPrimitivesAndModal.test.tsx`       | Accessible dialog Escape/Tab handling, `SidebarNav`, `CopyButton`, `TopBar`, fallback `RoutinePlanOutput`, search failure alerts                                             |
| `@vayu/frontend` | `frontend/tests/contract/schemas.contract.test.ts`              | Shared `@vayu/shared` Zod contract alignment for snapshot, search, and routine payloads                                                                                      |
| `@vayu/frontend` | `frontend/tests/e2e/app.spec.ts`                                | Playwright Chromium + `@axe-core/playwright` WCAG 2.2 AA audit across all 6 tabs, keyboard city search, and 320px mobile overflow check                                      |

## Measured Coverage (Last Run)

Each workspace enforces global thresholds in its `vitest.config.ts` (`>= 85%` overall statements/functions/lines; `>= 85%` branches in `@vayu/shared` and `>= 80%` branches in `@vayu/backend` and `@vayu/frontend`):

| Workspace        | Files | Tests | Statements | Branches | Functions |  Lines | Target Submodule Coverage                                 |
| :--------------- | ----: | ----: | ---------: | -------: | --------: | -----: | :-------------------------------------------------------- |
| `@vayu/shared`   |     4 |    21 |     99.77% |   98.48% |      100% |   100% | `compute/`: 99.73% stmts, 98.48% branch, 100% lines       |
| `@vayu/backend`  |     7 |    28 |     99.22% |   91.54% |    98.93% | 99.57% | `data-structures/`: 100% stmts, 95.71% branch, 100% lines |
| `@vayu/frontend` |     9 |    28 |     97.57% |   88.33% |    97.65% | 98.88% | All views covered (`App.tsx` & views 100% lines)          |
| Playwright E2E   |     1 |     2 |          — |        — |         — |      — | WCAG 2.2 AA (`axe`) + 320px reflow check passed           |

## Verification Commands

```bash
npm run typecheck         # Strict TypeScript check across all 3 workspaces + root
npm run lint              # Oxlint --deny-warnings across source, test, and API files
npm run format:check      # Prettier uniform formatting check
npm run test:run          # Run all Vitest unit, property, component, and integration tests
npm run test:coverage     # Run all Vitest suites with enforced V8 coverage thresholds
npm run test:e2e          # Run Playwright Chromium E2E + Axe WCAG 2.2 AA verification
npm run bench             # Run backend LruTtlCache micro-benchmark
npm run build             # Build frontend/dist (Vite 8) + verify Vercel api/index.ts bundle
npm run check             # Full CI gate: typecheck + lint + format:check + test:coverage + build
```
