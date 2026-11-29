# System Architecture

VayuSaathi AI is organized as a three-workspace TypeScript monorepo (`@vayu/shared`, `@vayu/backend`, `@vayu/frontend`) plus a thin Vercel serverless entry (`api/index.ts`). Each workspace has clear dependency boundaries, a strict <= 150-line production file budget, and dependency injection for deterministic testing.

## High-Level Architecture Diagram

```mermaid
flowchart TB
  subgraph Browser["@vayu/frontend (React 19 + Tailwind v4 SPA)"]
    Shell["App.tsx (6 Feature Modules via TAB_VIEWS)"]
    Ctx["Split Contexts (AppStateContext / AppActionsContext)"]
    Search["Preset City Filter + 250ms Debounce + AbortController"]
    Client["Typed apiClient (Zod Runtime Validation)"]
    Shell --> Ctx --> Client
    Shell --> Search
  end

  subgraph Edge["Vercel Serverless (api/index.ts) / Node Express 5 (@vayu/backend)"]
    AppFactory["createApp(deps) — Dependency-Injected Express 5 App"]
    MW["Helmet CSP + Exact-Origin CORS + SlidingWindowRateLimiter + Zod Validators"]
    AQ["AirQualityService (LruTtlCache + InFlightCoalescer)"]
    RT["RoutineService (Gemini @google/genai + Deterministic Fallback)"]
    Log["Structured JSON Logger (Secret Redaction)"]
    AppFactory --> MW --> AQ
    MW --> RT
    AQ --> Log
    RT --> Log
  end

  subgraph Shared["@vayu/shared (Pure Zero-IO Domain Kernel)"]
    CPCB["CPCB NAQI Engine (Breakpoints + 24h/8h Coverage Rules)"]
    Win["Activity Windows (Fixed-Size Sliding Window + Timestamp Checks)"]
    Models["CADR Sizing, Indoor Scenarios, Commute CO2, Inhaled PM2.5, What-If, Stagnation"]
    Zod["Shared Zod Request/Response Contracts & Constants"]
  end

  subgraph Providers["External Data Providers (Server-Side Only)"]
    OM["Open-Meteo Air Quality (CAMS) + Weather + Geocoding"]
    OAQ["OpenAQ v3 Ground Stations (6h Staleness Exclusion)"]
    GEM["Google Gemini API (@google/genai)"]
  end

  Client -->|"/api/air-quality, /api/locations/search, /api/routine/generate"| AppFactory
  AQ --> OM
  AQ --> OAQ
  RT --> GEM
  Browser -. "imports pure types, schemas & compute" .-> Shared
  Edge -. "imports pure types, schemas & compute" .-> Shared
```

## Monorepo Workspace Layout

```text
vayusaathi-ai/
├── package.json                      # npm workspaces root + quality/bench/check scripts
├── tsconfig.base.json                # Shared strict TS compiler baseline
├── vercel.json                       # Builds frontend/dist + serves api/index.ts serverless function
├── api/index.ts                      # Thin Vercel adapter delegating to createApp()
├── shared/                           # @vayu/shared — ZERO React, Express, DOM, or Node IO
│   ├── src/
│   │   ├── compute/                  # CPCB NAQI, sliding activity windows, CADR, commute, stagnation
│   │   ├── constants/                # Transport factors, preset cities, indoor & time thresholds
│   │   ├── schemas/                  # Zod contracts shared between frontend & backend
│   │   └── types/                    # Domain & API TypeScript interfaces
│   └── tests/                        # Unit & fast-check sanity tests
├── backend/                          # @vayu/backend — Express 5 + DI + bounded cache/rate-limiter
│   ├── src/
│   │   ├── config/                   # Zod-validated env.ts + deployment-aware trust-proxy resolution
│   │   ├── data-structures/          # LruTtlCache, InFlightCoalescer, SlidingWindowRateLimiter, cacheKey
│   │   ├── middleware/               # Helmet, strict CORS, rateLimit, Zod validate, errorHandler
│   │   ├── providers/                # Open-Meteo, OpenAQ, Gemini, and timeout HTTP client
│   │   ├── routes/                   # /api/health, /api/locations, /api/air-quality, /api/routine
│   │   ├── services/                 # Snapshot assembly, forecast alignment, routine prompt & fallback
│   │   ├── utils/                    # Structured JSON logger with secret redaction, clock, HttpError
│   │   ├── app.ts                    # Pure createApp(deps) factory (zero side effects on import)
│   │   └── server.ts                 # Standalone Node / dev Vite middleware host
│   └── tests/                        # In-memory fakes, unit, supertest integration, benchmarks
└── frontend/                         # @vayu/frontend — React 19 + Tailwind CSS v4
    ├── src/
    │   ├── app/                      # navConfig metadata for the 6 tabs
    │   ├── components/               # Shared UI (ErrorBoundary, ForecastChartSvg, SectionCard) & layout
    │   ├── context/                  # Split AppStateContext + AppActionsContext + memoized selectors
    │   ├── features/                 # dashboard/, routine/, indoor-air/, commute/, what-if/, community/
    │   ├── hooks/                    # useAccessibleDialog, useAirQualitySnapshot, useLocationSearch, etc.
    │   ├── services/                 # Zod-validated apiClient + versioned localStorage envelopes
    │   └── utils/                    # CPCB styling helpers & bounded form parsers
    └── tests/                        # Unit, RTL+jest-axe component, Zod contract, Playwright E2E
```

## Architecture Decision Records (ADRs)

### ADR-001: Three-Workspace Monorepo (`@vayu/shared`, `@vayu/backend`, `@vayu/frontend`)

- **Context**: Duplicating CPCB NAQI math or Zod schemas between client and server causes contract drift and inconsistent health disclosures.
- **Decision**: Extract all pure calculations, constants, and Zod contracts into `@vayu/shared` with zero React/Express/Node runtime dependencies. Both `@vayu/backend` and `@vayu/frontend` consume `@vayu/shared` directly.
- **Consequence**: 100% shared contract fidelity and instant zero-network verification.

### ADR-002: Dependency-Injected `createApp(deps)` Factory

- **Context**: Express apps that read `process.env`, bind ports, or instantiate global caches at module-import time are brittle in serverless environments and hard to test cleanly.
- **Decision**: `backend/src/app.ts` exports `createApp(deps)` accepting clock, logger, fetch client, caches, coalescers, rate limiters, and Gemini client factory. `backend/src/server.ts` and `api/index.ts` are thin adapters around `createApp()`.
- **Consequence**: Full supertest integration suite runs deterministically with zero real HTTP calls and zero API keys.

### ADR-003: Honest Indian CPCB NAQI Provenance & Zero Fabricated Defaults

- **Context**: Instantaneous single-hour modelled forecasts are frequently mislabelled as official 24-hour CPCB AQI, and missing PM2.5 values are often masked with arbitrary constants.
- **Decision**: Separate `official-cpcb-measured` (verified station 24h/8h averages meeting 16/24h or 6/8h coverage rules) from `indicative-modelled-estimate` (CAMS forecast breakpoints), exclude OpenAQ readings older than 6 hours, and return explicit `Insufficient Data` when pollutants are unavailable.
- **Consequence**: Transparent scientific integrity across Dashboard, Daily Planner, Indoor Air, and Commute modules.

### ADR-004: Map-Backed Caching, In-Flight Coalescing & Sliding-Window Rate Limiting

- **Context**: Repeated identical cache-miss requests cause upstream stampedes, and unbounded in-memory caches or rate-limiter maps leak memory under traffic.
- **Decision**: Use `LruTtlCache<K, V>` backed by `Map` insertion order for LRU eviction, `InFlightCoalescer<K, V>` to share concurrent upstream promises, and `SlidingWindowRateLimiter` with bounded IP buckets.
- **Consequence**: Predictable bounded-memory latency under concurrency (see [docs/ALGORITHMS.md](ALGORITHMS.md)).

### ADR-005: Split React State/Action Contexts & Offline-Resilient City Search

- **Context**: Monolithic React contexts trigger avoidable re-renders when actions are referenced, and remote geocoding outages previously cleared the city picker list.
- **Decision**: Split `AppStateContext` and `AppActionsContext` with focused selector hooks, and filter `PRESET_LOCATIONS` locally with `250ms` debouncing, `Map` deduplication, and `AbortController` cancellation.
- **Consequence**: Smooth UI responsiveness and reliable city switching even when upstream geocoding is temporarily unreachable.
