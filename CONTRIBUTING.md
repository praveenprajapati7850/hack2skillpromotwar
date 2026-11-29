# Contributing to VayuSaathi AI

Thank you for helping improve VayuSaathi AI. This repository uses an npm workspaces monorepo (`@vayu/shared`, `@vayu/backend`, `@vayu/frontend`) with strict static analysis and automated coverage gates.

## Prerequisites

- Node.js `>= 22.22.2` (Node 24 LTS recommended)
- npm `>= 10`

## Local Development

```bash
npm ci
npm run dev          # Express 5 API + Vite 8 dev middleware on http://localhost:3000
```

## Workspace Boundaries

- `shared/` (`@vayu/shared`): Pure domain logic, CPCB NAQI methodology, sliding-window helpers, constants, and Zod contracts. Must have **zero** React, Express, DOM, or Node-specific runtime imports.
- `backend/` (`@vayu/backend`): Express 5 API, DI factory (`createApp(deps)`), Map-backed `LruTtlCache`, `InFlightCoalescer`, `SlidingWindowRateLimiter`, structured JSON logger, Zod env validation, and upstream providers.
- `frontend/` (`@vayu/frontend`): React 19 + Tailwind CSS v4 feature-sliced SPA with split state/action contexts, preset + debounced city autocomplete, and native `<dialog>` accessibility.
- `api/index.ts`: Thin Vercel serverless entry importing `createDefaultApp` from `@vayu/backend`.

## Quality & Testing Gates

Before opening a pull request, run the full check pipeline:

```bash
npm run check        # typecheck + lint + format:check + test:coverage + build
npm run bench        # Vitest cache micro-benchmark (backend)
```

### Coding Standards

- Strict TypeScript (`strict`, `noUncheckedIndexedAccess`, `noImplicitReturns`, `noFallthroughCasesInSwitch`, `exactOptionalPropertyTypes`, `noImplicitOverride`).
- Zero `any`, zero `!` non-null assertions, zero `@ts-ignore`, and zero `console.*` in production code.
- Keep every production file `<= 150` lines, functions `<= 30` lines, and nesting `<= 3` levels.
- Never fabricate missing pollutant readings or silently substitute default concentrations; surface explicit `Insufficient Data` states.
- All tests must run deterministically without real network calls or API keys (inject fakes via `createApp(deps)` or Vitest spies).
