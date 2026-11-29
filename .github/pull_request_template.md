## Summary

- What changed and why?
- Link to relevant issue or ADR (if applicable).

## Architecture & Quality Checklist

- [ ] Monorepo boundaries respected (`@vayu/shared` has zero React/Express/Node runtime imports; `@vayu/frontend` never imports `@vayu/backend`).
- [ ] Every modified/added production file is `<= 150` lines, functions stay `<= 30` lines, and nesting stays `<= 3` levels.
- [ ] Zero `any`, zero `!` non-null assertions, zero `@ts-ignore`, zero `console.*` in production code.
- [ ] Exported functions, classes, hooks, and components include concise one-sentence JSDoc descriptions.

## Verification Checklist

- [ ] `npm run check` (`typecheck`, `lint`, `format:check`, `test:coverage`, `build`) passes with 0 warnings and errors.
- [ ] Enforced workspace V8 coverage thresholds pass (`>= 85%` workspace overall; `>= 95%` `shared/compute` & `backend/data-structures`).
- [ ] Any UI changes verified for keyboard navigation, semantic landmarks, and zero `axe` violations (`npm run test:e2e`).
