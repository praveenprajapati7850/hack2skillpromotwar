# VayuSaathi AI — Indian CPCB Air-Quality & Clean-Air Lifestyle Workspace

VayuSaathi AI is a full-stack TypeScript monorepo built for Indian urban households to interpret live and 24-hour forecast air quality under the **Indian CPCB National Air Quality Index (NAQI)** methodology, generate grounded **"Why This, Why Now?"** daily routines, size indoor HEPA air purifiers (CADR/ACH), compare commute operational CO₂ and inhaled PM2.5 trade-offs, run What-If modal-shift simulations, and manage local household clean-air pledges.

## Project Structure

```text
vayusaathi-ai/
├── api/index.ts              # Vercel serverless entrypoint wrapping Express app
├── shared/                   # @vayu/shared — pure domain math, constants, Zod schemas, Clock
│   ├── src/
│   │   ├── compute/          # CPCB NAQI, sliding windows, CADR, commute CO₂/PM2.5, stagnation
│   │   ├── constants/        # Transport factors, preset Indian cities, indoor & time constants
│   │   ├── schemas/          # Shared Zod request/response/storage schemas
│   │   ├── types/            # Domain & API TypeScript interfaces
│   │   └── utils/            # Injectable Clock helpers
│   └── tests/                # Unit & fast-check property tests
├── backend/                  # @vayu/backend — Express 5 API + providers + bounded cache/limiter
│   ├── src/
│   │   ├── config/           # Zod env validation & explicit trust-proxy resolution
│   │   ├── controllers/      # Health, air-quality, and routine controllers
│   │   ├── data-structures/  # LruTtlCache, InFlightCoalescer, SlidingWindowRateLimiter, SHA-256 keys
│   │   ├── middleware/       # Helmet CSP, exact-origin CORS, rate limits, Zod validation, errors
│   │   ├── providers/        # Open-Meteo air/weather/geocode, OpenAQ v3, Google GenAI client
│   │   ├── routes/           # /api/health, /api/locations/search, /api/air-quality, /api/routine
│   │   └── services/         # Snapshot assembly, routine orchestration, prompt sanitizer, fallback
│   └── tests/                # Unit, supertest integration, and cache benchmarks
├── frontend/                 # @vayu/frontend — React 19 + Vite 8 + Tailwind CSS v4 SPA
│   ├── src/
│   │   ├── app/              # Navigation config
│   │   ├── components/       # Shared accessible controls, SVG forecast chart, data table, modals
│   │   ├── context/          # Split AppStateContext + AppActionsContext + memoized selectors
│   │   ├── features/         # dashboard/, routine/, indoor-air/, commute/, what-if/, community/
│   │   ├── hooks/            # Abort-safe data fetching, dialog focus trap, debounce, local search
│   │   ├── services/         # Zod-validated apiClient & localStorage persistence
│   │   └── utils/            # CPCB badge helpers & form value parsers
│   └── tests/                # Unit, contract, RTL + jest-axe component, Playwright E2E specs
├── docs/                     # Architecture, algorithms, methodology, security, testing, a11y
├── package.json              # npm workspaces scripts & root check pipeline
├── tsconfig.base.json        # Strict compiler baseline shared by all workspaces
└── vercel.json               # Builds frontend/dist and rewrites non-/api/* routes to /index.html
```

## Prerequisites & Setup

- **Node.js** `>= 22.22.2` (Node 24 LTS recommended) and **npm** `>= 10`
- Copy `.env.example` to `.env` if you want to set optional server keys (`GEMINI_API_KEY`, `OPENAQ_API_KEY`). Without keys, air quality works via Open-Meteo CAMS and the planner uses its deterministic rule-based fallback.

```bash
npm ci                 # Clean install across root + workspaces
npm run dev            # Start Express 5 API + Vite 8 dev middleware on http://localhost:3000
```

## Testing & Build

```bash
npm run test:coverage  # Run Vitest unit, property, contract, component & integration suites with V8 coverage
npm run test:e2e       # Run Playwright Chromium E2E & WCAG 2.2 AA Axe scan (requires Playwright Chromium)
npm run build          # Build frontend/dist (Vite) + backend/dist/vercel-check.mjs (esbuild)
npm run check          # Single CI gate: typecheck + lint + format:check + test:coverage + build
```

## Deployment (Vercel)

`vercel.json` is configured out of the box:

- **Build command**: `npm run build` (emits static assets into `frontend/dist`)
- **SPA fallback rewrite**: all non-`/api/*` paths rewrite to `/index.html`
- **Serverless API**: `/api/*` resolves to `api/index.ts` (`maxDuration: 30`s), which exports the Express app from `@vayu/backend` without binding a port.
- Configure runtime secrets (`GEMINI_API_KEY`, `OPENAQ_API_KEY`) and optional `APP_URL` / `ALLOWED_ORIGINS` / `LOG_LEVEL` in your Vercel project environment settings.

## Environment Variables

| Variable          | Required | Default         | Purpose                                                                    |
| :---------------- | :------: | :-------------- | :------------------------------------------------------------------------- |
| `GEMINI_API_KEY`  |    No    | `null`          | Enables server-side Gemini routine generation; fallback active if omitted  |
| `OPENAQ_API_KEY`  |    No    | `null`          | Enables optional OpenAQ v3 nearby ground-station lookups within 25 km      |
| `PORT`            |    No    | `3000`          | HTTP port for standalone Express dev/prod server (`backend/src/server.ts`) |
| `NODE_ENV`        |    No    | `development`   | Runtime mode (`development`, `production`, `test`)                         |
| `APP_URL`         |    No    | `null`          | Deployed site origin added to CORS allowlist; HTTPS implies 1 proxy hop    |
| `ALLOWED_ORIGINS` |    No    | `null`          | Comma-separated exact `http(s)` origins permitted by CORS (`*` rejected)   |
| `TRUST_PROXY`     |    No    | auto            | Explicit Express proxy hop setting (`false`/`0`, `true`, or `1`–`5`)       |
| `LOG_LEVEL`       |    No    | `info` / `warn` | JSON log threshold (`debug`, `info`, `warn`, `error`); `warn` in tests     |

## Root Scripts

| Script                     | Command Summary                                                                      |
| :------------------------- | :----------------------------------------------------------------------------------- |
| `npm run dev`              | Run Express 5 + Vite middleware development server via `tsx`                         |
| `npm run start`            | Run backend server entrypoint directly via `tsx`                                     |
| `npm run typecheck`        | Strict `tsc --noEmit` across `@vayu/shared`, `@vayu/backend`, `@vayu/frontend`, root |
| `npm run lint`             | `oxlint --deny-warnings` across source, test, and API files                          |
| `npm run format`           | Format repository files with Prettier                                                |
| `npm run format:check`     | Verify Prettier formatting across repository                                         |
| `npm run test:run`         | Run all workspace Vitest suites without coverage                                     |
| `npm run test:unit`        | Run shared, backend unit, and frontend unit/component/contract Vitest suites         |
| `npm run test:integration` | Run backend `supertest` integration suite                                            |
| `npm run test:coverage`    | Run all workspace Vitest suites with enforced V8 coverage thresholds                 |
| `npm run test:e2e`         | Run Playwright E2E + Axe WCAG 2.2 AA suite in `@vayu/frontend`                       |
| `npm run bench`            | Run backend `LruTtlCache` micro-benchmark                                            |
| `npm run build`            | Build `frontend/dist` and verify `api/index.ts` bundle via `esbuild`                 |
| `npm run check`            | Full pipeline: `typecheck && lint && format:check && test:coverage && build`         |
| `npm run clean`            | Remove `dist/`, `coverage/`, and `api/index.mjs` build outputs                       |

## Documentation

- [System Architecture](docs/ARCHITECTURE.md)
- [Data Structures & Algorithms](docs/ALGORITHMS.md)
- [Scientific Methodology](docs/METHODOLOGY.md)
- [Data Sources & Provenance](docs/DATA_SOURCES.md)
- [Code Quality](docs/CODE_QUALITY.md)
- [Security](docs/SECURITY.md)
- [Efficiency](docs/EFFICIENCY.md)
- [Testing & Coverage](docs/TESTING.md)
- [Accessibility](docs/ACCESSIBILITY.md)
- [Problem Alignment Matrix](docs/PROBLEM_ALIGNMENT.md)
- [Contributing Guide](CONTRIBUTING.md)
- [License (MIT)](LICENSE)
