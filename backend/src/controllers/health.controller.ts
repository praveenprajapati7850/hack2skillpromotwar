import type { Request, Response } from 'express';
import type { AirQualityService } from '../services/airQualityService';
import type { RoutineService } from '../services/routineService';
import type { Clock } from '../utils/clock';

/** Dependencies required by the health-check HTTP controller. */
export interface HealthControllerDeps {
  readonly airQualityService: AirQualityService;
  readonly routineService: RoutineService;
  readonly clock: Clock;
  readonly geminiConfigured: boolean;
  readonly openAqConfigured: boolean;
}

/** Creates the HTTP controller for `GET /api/health`. */
export function createHealthController(deps: HealthControllerDeps) {
  return (_req: Request, res: Response): void => {
    res.json({
      status: 'ok',
      service: 'VayuSaathi AI',
      timestampIso: deps.clock.nowIso(),
      geminiConfigured: deps.geminiConfigured,
      openAqConfigured: deps.openAqConfigured,
      cache: {
        airQuality: deps.airQualityService.getCacheStats(),
        routine: deps.routineService.getCacheStats(),
      },
    });
  };
}
