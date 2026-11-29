import { TIME_CONSTANTS } from '../constants/time';
import type { HourlyAirQualityPoint, PollutantKey } from '../types';
import { computeCpcbSubIndex } from './cpcb';

/** Validated hourly forecast record with parsed epoch milliseconds and resolved AQI. */
export interface ParsedForecastPoint {
  readonly point: HourlyAirQualityPoint;
  readonly ms: number;
  readonly aqi: number | null;
  readonly dominant: PollutantKey | null;
}

/** Output of timestamp validation and resolution inspection across a forecast series. */
export interface ValidatedForecastSeries {
  readonly within24h: readonly ParsedForecastPoint[];
  readonly detectedResolutionMinutes: number | null;
  readonly dataQualityWarnings: string[];
}

function resolvePointComposite(point: HourlyAirQualityPoint): {
  aqi: number | null;
  dominant: PollutantKey | null;
} {
  if (point.estimatedAqi !== null && Number.isFinite(point.estimatedAqi)) {
    return { aqi: Math.round(point.estimatedAqi), dominant: point.dominantPollutant };
  }
  const coMg =
    point.coUgM3 !== null && Number.isFinite(point.coUgM3) && point.coUgM3 >= 0
      ? point.coUgM3 / 1000
      : null;
  const candidates: readonly (readonly [PollutantKey, number | null])[] = [
    ['pm25', point.pm25],
    ['pm10', point.pm10],
    ['no2', point.no2],
    ['o3', point.o3],
    ['so2', point.so2],
    ['co', coMg],
  ];
  let bestAqi: number | null = null;
  let bestKey: PollutantKey | null = null;
  for (const [key, val] of candidates) {
    const sub = computeCpcbSubIndex(key, val);
    if (sub !== null && (bestAqi === null || sub > bestAqi)) {
      bestAqi = sub;
      bestKey = key;
    }
  }
  return { aqi: bestAqi, dominant: bestKey };
}

function detectResolutionMinutes(
  within24h: readonly ParsedForecastPoint[],
): number | null {
  const counts = new Map<number, number>();
  let detected: number | null = null;
  let topCount = 0;
  for (let i = 1; i < within24h.length; i++) {
    const prev = within24h[i - 1];
    const cur = within24h[i];
    if (!prev || !cur) continue;
    const min = Math.max(
      1,
      Math.round((cur.ms - prev.ms) / TIME_CONSTANTS.MS_PER_MINUTE),
    );
    const next = (counts.get(min) ?? 0) + 1;
    counts.set(min, next);
    if (next > topCount) [detected, topCount] = [min, next];
  }
  return detected;
}

function parseUniquePoints(
  points: readonly HourlyAirQualityPoint[],
  warnings: string[],
): ParsedForecastPoint[] {
  // Set avoids quadratic duplicate-timestamp checks while scanning forecast points.
  const seenMs = new Set<number>();
  const parsed: ParsedForecastPoint[] = [];
  let [invalid, duplicates, isSorted, lastMs] = [0, 0, true, -Infinity];
  for (const point of points.slice(0, TIME_CONSTANTS.MAX_FORECAST_POINTS_SCANNED)) {
    const ms = Date.parse(point.timeIso);
    if (!Number.isFinite(ms)) invalid += 1;
    else if (seenMs.has(ms)) duplicates += 1;
    else {
      seenMs.add(ms);
      if (ms < lastMs) isSorted = false;
      lastMs = ms;
      parsed.push({ point, ms, ...resolvePointComposite(point) });
    }
  }
  if (invalid > 0)
    warnings.push(`Excluded ${invalid} forecast record(s) with invalid timestamps.`);
  if (duplicates > 0)
    warnings.push(`Deduplicated ${duplicates} duplicate forecast timestamp(s).`);
  return isSorted ? parsed : parsed.sort((a, b) => a.ms - b.ms);
}

/** Validates timestamps, removes duplicates, and restricts forecast points to 24 hours. */
export function validateAndNormalizeForecastSeries(
  hourlyForecast: readonly HourlyAirQualityPoint[],
): ValidatedForecastSeries {
  const dataQualityWarnings: string[] = [];
  const parsed = parseUniquePoints(hourlyForecast, dataQualityWarnings);
  const first = parsed[0];
  if (!first) {
    return { within24h: [], detectedResolutionMinutes: null, dataQualityWarnings };
  }
  const endMs = first.ms + TIME_CONSTANTS.HOURS_PER_DAY * TIME_CONSTANTS.MS_PER_HOUR;
  const within24h = parsed.filter((item) => item.ms < endMs);
  const detectedResolutionMinutes = detectResolutionMinutes(within24h);
  if (
    detectedResolutionMinutes !== null &&
    detectedResolutionMinutes !== TIME_CONSTANTS.DEFAULT_RESOLUTION_MINUTES
  ) {
    dataQualityWarnings.push(
      `Forecast resolution is ${detectedResolutionMinutes}-minute intervals rather than standard 60-minute hourly steps; windows reflect contiguous observed intervals.`,
    );
  }
  return { within24h, detectedResolutionMinutes, dataQualityWarnings };
}
