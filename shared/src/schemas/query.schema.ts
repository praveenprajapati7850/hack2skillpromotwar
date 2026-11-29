import { z } from 'zod';
import { LocationPointSchema } from './air.schema';

/** Query contract for GET /api/locations/search. */
export const LocationSearchQuerySchema = z
  .object({
    q: z.string().trim().max(80).optional().default(''),
  })
  .strict();

/** Response contract for GET /api/locations/search. */
export const LocationSearchResponseSchema = z.object({
  results: z.array(LocationPointSchema),
  presets: z.array(LocationPointSchema),
});

/** Query contract for GET /api/air-quality. */
export const CoordinateQuerySchema = z
  .object({
    lat: z.coerce.number().finite().min(-90).max(90),
    lon: z.coerce.number().finite().min(-180).max(180),
    name: z.string().trim().min(1).max(100).optional(),
    region: z.string().trim().max(100).optional(),
    country: z.string().trim().max(80).optional(),
    refresh: z.enum(['0', '1', 'true', 'false']).optional(),
  })
  .strict();
