import { TIME_CONSTANTS } from '../constants/time';
import type { ActivitySuitability, ActivityWindow, PollutantKey } from '../types';
import type { ParsedForecastPoint } from './activityWindowSeries';
import { categoryFromCpcbAqi } from './cpcb';
import { POLLUTANT_SPECS } from './cpcbBreakpoints';

const MODERATE_AQI_BUFFER = 50;

function classifySuitability(avgAqi: number, threshold: number): ActivitySuitability {
  if (avgAqi <= threshold) return 'Lower Forecast Exposure';
  if (avgAqi <= threshold + MODERATE_AQI_BUFFER) {
    return 'Moderate — Caution for Sensitive Groups';
  }
  return 'Elevated — Limit Outdoor Exertion';
}

function isStepDisrupted(
  prev: ParsedForecastPoint | undefined,
  cur: ParsedForecastPoint,
  stepMs: number,
): boolean {
  return (
    !prev || Math.abs(cur.ms - prev.ms - stepMs) > TIME_CONSTANTS.CONTIGUITY_TOLERANCE_MS
  );
}

function accumulateSlice(slice: readonly ParsedForecastPoint[], stepMs: number) {
  let [aqiSum, pm25Sum, pm25Count] = [0, 0, 0];
  const dominants = new Set<PollutantKey>();
  for (let i = 0; i < slice.length; i++) {
    const cur = slice[i];
    if (!cur || cur.aqi === null || (i > 0 && isStepDisrupted(slice[i - 1], cur, stepMs)))
      return null;
    aqiSum += cur.aqi;
    if (cur.point.pm25 !== null && Number.isFinite(cur.point.pm25)) {
      pm25Sum += cur.point.pm25;
      pm25Count += 1;
    }
    if (cur.dominant !== null) dominants.add(cur.dominant);
  }
  return {
    avgAqi: Math.round(aqiSum / slice.length),
    avgPm25: pm25Count > 0 ? Math.round((pm25Sum / pm25Count) * 10) / 10 : null,
    dominantPollutants: [...dominants],
  };
}

function summarizeSlice(
  slice: readonly ParsedForecastPoint[],
  stepMs: number,
  threshold: number,
): ActivityWindow | null {
  const [first, last, acc] = [slice[0], slice.at(-1), accumulateSlice(slice, stepMs)];
  if (!first || !last || !acc) return null;
  return {
    startIso: first.point.timeIso,
    endIso: last.point.timeIso,
    startLabel: first.point.hourLabel,
    endLabel: last.point.hourLabel,
    durationHours:
      Math.round(((slice.length * stepMs) / TIME_CONSTANTS.MS_PER_HOUR) * 10) / 10,
    ...acc,
    category: categoryFromCpcbAqi(acc.avgAqi),
    suitability: classifySuitability(acc.avgAqi, threshold),
    exposureReductionVsWorstPct: null,
  };
}

/** Finds all contiguous fixed-length windows across the 24-hour forecast series. */
export function buildContiguousActivityWindows(
  within24h: readonly ParsedForecastPoint[],
  windowSize: number,
  stepMs: number,
  threshold: number,
): { windows: ActivityWindow[]; missingHoursCount: number; gapDisruptions: number } {
  const windows: ActivityWindow[] = [];
  let [missingHoursCount, gapDisruptions] = [0, 0];
  for (let i = 0; i < within24h.length; i++) {
    const cur = within24h[i];
    const prev = i > 0 ? within24h[i - 1] : undefined;
    if (!cur || cur.aqi === null) missingHoursCount += 1;
    else if (
      prev?.aqi !== null &&
      prev?.aqi !== undefined &&
      isStepDisrupted(prev, cur, stepMs)
    )
      gapDisruptions += 1;
    if (i + windowSize <= within24h.length) {
      const win = summarizeSlice(within24h.slice(i, i + windowSize), stepMs, threshold);
      if (win) windows.push(win);
    }
  }
  return { windows, missingHoursCount, gapDisruptions };
}

/** Formats a pollutant conflict note when non-PM pollutants drive the lowest AQI window. */
export function buildPollutantConflictNote(
  dominantPollutants: readonly PollutantKey[],
): string | null {
  const nonPm = dominantPollutants.filter((k) => k !== 'pm25' && k !== 'pm10');
  if (nonPm.length === 0) return null;
  const labels = nonPm.map((k) => POLLUTANT_SPECS[k].label).join(' / ');
  return `Note: During the lowest overall window, ${labels} is a primary driver even if PM2.5 dips. Composite AQI accounts for all available pollutants.`;
}
