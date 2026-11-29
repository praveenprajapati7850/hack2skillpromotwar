import {
  CoordinateQuerySchema,
  LocationSearchQuerySchema,
  PRESET_LOCATIONS,
} from '@vayu/shared';
import type { NextFunction, Request, Response } from 'express';
import type { AirQualityService } from '../services/airQualityService';
import { upstreamUnavailableError } from '../utils/httpError';

const SEARCH_ERR =
  'Location search service is temporarily unavailable. Please choose a preset city or try again shortly.';
const SNAPSHOT_ERR =
  'Air-quality forecast data could not be retrieved from upstream providers right now. Please retry shortly.';

function parseLocationFromQuery(raw: unknown) {
  const q = CoordinateQuerySchema.parse(raw);
  const bypassCache = q.refresh === '1' || q.refresh === 'true';
  const loc = {
    id: `coord-${q.lat.toFixed(3)}-${q.lon.toFixed(3)}`,
    name: q.name ?? `${q.lat.toFixed(2)}°, ${q.lon.toFixed(2)}°`,
    region: q.region ?? '',
    country: q.country ?? '',
    lat: q.lat,
    lon: q.lon,
  };
  return { loc, bypassCache };
}

/** Creates HTTP controllers for `/api/locations/search` and `/api/air-quality`. */
export function createAirQualityController(airQualityService: AirQualityService) {
  return {
    async searchLocations(_req: Request, res: Response, next: NextFunction) {
      const query = LocationSearchQuerySchema.parse(res.locals.validatedQuery);
      try {
        const results = await airQualityService.searchLocations(query.q);
        res.json({ results, presets: PRESET_LOCATIONS });
      } catch {
        next(upstreamUnavailableError(SEARCH_ERR, { presets: PRESET_LOCATIONS }));
      }
    },
    async getAirQuality(_req: Request, res: Response, next: NextFunction) {
      const { loc, bypassCache } = parseLocationFromQuery(res.locals.validatedQuery);
      try {
        res.json(await airQualityService.getAirQualityForLocation(loc, { bypassCache }));
      } catch {
        next(upstreamUnavailableError(SNAPSHOT_ERR));
      }
    },
  };
}
