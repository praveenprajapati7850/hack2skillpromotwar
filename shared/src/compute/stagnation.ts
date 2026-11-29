import type {
  AtmosphericStagnationAssessment,
  HourlyAirQualityPoint,
  WeatherContext,
} from '../types';
import {
  classifyStagnationRisk,
  scoreSecondaryDrivers,
  scoreWindDispersion,
  summarizeStagnationForecast,
} from './stagnationScoring';

const MAX_STAGNATION_SCORE = 100;
const METHODOLOGY_NOTE =
  'Heuristic surface meteorology indicator (wind speed, humidity, diurnal temperature swing); not a radiosonde lapse measurement.';

const UNAVAILABLE_STAGNATION: Pick<
  AtmosphericStagnationAssessment,
  | 'riskLevel'
  | 'score'
  | 'hasReliableMeteorology'
  | 'windSpeedKmh'
  | 'drivers'
  | 'summary'
> = {
  riskLevel: 'Insufficient Data',
  score: null,
  hasReliableMeteorology: false,
  windSpeedKmh: null,
  drivers: [],
  summary: 'Surface wind speed unavailable; dispersion risk cannot be assessed.',
};

function computeScoredStagnation(
  windSpeedKmh: number,
  w: WeatherContext,
  f: ReturnType<typeof summarizeStagnationForecast>,
) {
  const drivers: string[] = [];
  const raw =
    scoreWindDispersion(windSpeedKmh, drivers) +
    scoreSecondaryDrivers(w, f.diurnalTempSwingC, f.lowWindHoursNext24h, drivers);
  const score = Math.min(MAX_STAGNATION_SCORE, Math.max(0, raw));
  return {
    ...classifyStagnationRisk(score),
    score,
    hasReliableMeteorology: true,
    windSpeedKmh,
    drivers,
  };
}

/** Computes a deterministic atmospheric stagnation assessment from surface meteorology. */
export function assessAtmosphericStagnation(
  w: WeatherContext,
  hourly: readonly HourlyAirQualityPoint[],
): AtmosphericStagnationAssessment {
  const f = summarizeStagnationForecast(hourly);
  const base = {
    humidityPct: w.humidityPct,
    temperatureC: w.temperatureC,
    ...f,
    methodologyNote: METHODOLOGY_NOTE,
  };
  if (w.windSpeedKmh === null || !Number.isFinite(w.windSpeedKmh)) {
    return { ...base, ...UNAVAILABLE_STAGNATION };
  }
  return { ...base, ...computeScoredStagnation(w.windSpeedKmh, w, f) };
}
