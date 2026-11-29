import { CoordinateQuerySchema, LocationSearchQuerySchema } from '@vayu/shared';
import { Router } from 'express';
import { createAirQualityController } from '../controllers/airQuality.controller';
import { validateQuery, wrapAsync } from '../middleware/validate';
import type { AirQualityService } from '../services/airQualityService';

/** Creates the `/api/locations/search` and `/api/air-quality` router with Zod query validation. */
export function createAirQualityRouter(airQualityService: AirQualityService): Router {
  const router = Router();
  const controller = createAirQualityController(airQualityService);

  router.get(
    '/locations/search',
    validateQuery(LocationSearchQuerySchema, 'Invalid location search query.'),
    wrapAsync((req, res, next) => controller.searchLocations(req, res, next)),
  );

  router.get(
    '/air-quality',
    validateQuery(CoordinateQuerySchema, 'Invalid coordinates or query parameters.'),
    wrapAsync((req, res, next) => controller.getAirQuality(req, res, next)),
  );

  return router;
}
