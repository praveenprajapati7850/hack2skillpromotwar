import { RoutineRequestBodySchema } from '@vayu/shared';
import { Router } from 'express';
import { createRoutineController } from '../controllers/routine.controller';
import {
  createRateLimitMiddleware,
  type RateLimitMiddleware,
} from '../middleware/rateLimit';
import { validateBody, wrapAsync } from '../middleware/validate';
import type { AirQualityService } from '../services/airQualityService';
import type { RoutineService } from '../services/routineService';
import type { Clock } from '../utils/clock';

const ROUTINE_RATE_LIMIT_WINDOW_MS = 60_000;
const DEFAULT_ROUTINE_RATE_LIMIT_MAX = 15;

/** Dependencies required to mount `/api/routine/generate`. */
export interface RoutineRouterDeps {
  readonly airQualityService: AirQualityService;
  readonly routineService: RoutineService;
  readonly clock: Clock;
  readonly routineRateLimitMax?: number;
  readonly routineRateLimiter?: RateLimitMiddleware;
}

/** Creates the `/api/routine/generate` router with stricter rate limiting and Zod validation. */
export function createRoutineRouter(deps: RoutineRouterDeps): Router {
  const router = Router();
  const controller = createRoutineController(deps.airQualityService, deps.routineService);
  const limiter =
    deps.routineRateLimiter ??
    createRateLimitMiddleware({
      windowMs: ROUTINE_RATE_LIMIT_WINDOW_MS,
      maxRequests: deps.routineRateLimitMax ?? DEFAULT_ROUTINE_RATE_LIMIT_MAX,
      clock: deps.clock,
    });

  router.post(
    '/routine/generate',
    limiter,
    validateBody(
      RoutineRequestBodySchema,
      'Invalid household profile or location payload.',
    ),
    wrapAsync((req, res, next) => controller(req, res, next)),
  );

  return router;
}
