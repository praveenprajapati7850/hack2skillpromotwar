import { Router } from 'express';
import {
  createHealthController,
  type HealthControllerDeps,
} from '../controllers/health.controller';

/** Creates the `/api/health` router returning service health and cache metrics. */
export function createHealthRouter(deps: HealthControllerDeps): Router {
  const router = Router();
  router.get('/health', createHealthController(deps));
  return router;
}
