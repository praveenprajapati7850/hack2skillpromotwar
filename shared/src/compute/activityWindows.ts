import { TIME_CONSTANTS } from '../constants/time';
import type {
  ActivityWindowAnalysis,
  HourlyAirQualityPoint,
  SensitivityGroup,
} from '../types';
import {
  ACTIVITY_MEDICAL_DISCLAIMER,
  buildEmptyWindowAnalysis,
  findWindowExtremes,
  scoreRankedWindows,
} from './activityWindowScoring';
import {
  validateAndNormalizeForecastSeries,
  type ParsedForecastPoint,
} from './activityWindowSeries';
import { ACTIVITY_WINDOW_THRESHOLDS } from './cpcbBreakpoints';
import {
  buildContiguousActivityWindows,
  buildPollutantConflictNote,
} from './slidingWindows';

/** Options calibrating forecast activity window discovery. */
export interface ActivityWindowOptions {
  readonly windowSizeHours?: number;
  readonly sensitivityGroups?: readonly SensitivityGroup[];
  readonly maxLowerExposureAqi?: number;
}

const MIN_WINDOW_HOURS = 1;
const MAX_WINDOW_HOURS = 6;
const DEFAULT_WINDOW_HOURS = 2;
const INSUFFICIENT_TIMESTAMPS_MSG =
  'Insufficient valid forecast timestamps available to evaluate contiguous outdoor windows.';
const INSUFFICIENT_POLLUTANTS_MSG =
  'No contiguous forecast window with complete pollutant readings was available.';
const HIGH_SENS = new Set<SensitivityGroup>([
  'children',
  'seniors',
  'asthma-respiratory',
]);

function resolveWindowConfig(options: ActivityWindowOptions) {
  const rawSize = options.windowSizeHours ?? DEFAULT_WINDOW_HOURS;
  const size = Math.max(
    MIN_WINDOW_HOURS,
    Math.min(MAX_WINDOW_HOURS, Math.round(rawSize)),
  );
  const sens = (options.sensitivityGroups ?? []).some((g) => HIGH_SENS.has(g));
  const defaultThresh = sens
    ? ACTIVITY_WINDOW_THRESHOLDS.SENSITIVE_HOUSEHOLD_AQI
    : ACTIVITY_WINDOW_THRESHOLDS.GENERAL_HOUSEHOLD_AQI;
  return { size, sens, thresh: options.maxLowerExposureAqi ?? defaultThresh };
}

function evaluateWindows(
  within24h: readonly ParsedForecastPoint[],
  size: number,
  resMins: number | null,
  thresh: number,
  warns: string[],
) {
  const stepMs =
    (resMins ?? TIME_CONSTANTS.DEFAULT_RESOLUTION_MINUTES) * TIME_CONSTANTS.MS_PER_MINUTE;
  const res = buildContiguousActivityWindows(within24h, size, stepMs, thresh);
  if (res.missingHoursCount > 0) {
    warns.push(
      `${res.missingHoursCount} forecast hour(s) lacked valid pollutant values and were excluded.`,
    );
  }
  if (res.gapDisruptions > 0) {
    warns.push(
      `Detected ${res.gapDisruptions} timestamp gap(s) in the forecast series; non-consecutive hours were not merged.`,
    );
  }
  return scoreRankedWindows(res.windows, size, thresh);
}

function buildReadyAnalysis(
  within24h: readonly ParsedForecastPoint[],
  resMins: number | null,
  warns: string[],
  thresh: number,
  sens: boolean,
  scored: NonNullable<ReturnType<typeof scoreRankedWindows>>,
): ActivityWindowAnalysis {
  return {
    hasLowerExposureOutdoorWindow: scored.best.avgAqi <= thresh,
    appliedAqiThreshold: thresh,
    sensitivityAdjusted: sens,
    bestWindow: scored.best,
    worstWindow: scored.worst,
    allWindows: scored.ranked,
    ...findWindowExtremes(within24h),
    detectedResolutionMinutes: resMins,
    dataQualityWarnings: warns,
    pollutantConflictNote: buildPollutantConflictNote(scored.best.dominantPollutants),
    medicalSafetyDisclaimer: ACTIVITY_MEDICAL_DISCLAIMER,
    summaryReason: scored.summaryReason,
  };
}

/** Ranks contiguous lower-exposure outdoor windows across the next 24 forecast hours. */
export function analyzeForecastActivityWindows(
  hourlyForecast: readonly HourlyAirQualityPoint[],
  options: ActivityWindowOptions = {},
): ActivityWindowAnalysis {
  const { size, sens, thresh } = resolveWindowConfig(options);
  const s = validateAndNormalizeForecastSeries(hourlyForecast);
  const base = {
    thresh,
    sens,
    resMins: s.detectedResolutionMinutes,
    warns: s.dataQualityWarnings,
  };
  if (s.within24h.length < size) {
    return buildEmptyWindowAnalysis({
      ...base,
      summaryReason: INSUFFICIENT_TIMESTAMPS_MSG,
    });
  }
  const scored = evaluateWindows(s.within24h, size, base.resMins, thresh, base.warns);
  if (!scored) {
    return buildEmptyWindowAnalysis({
      ...base,
      summaryReason: INSUFFICIENT_POLLUTANTS_MSG,
    });
  }
  return buildReadyAnalysis(s.within24h, base.resMins, base.warns, thresh, sens, scored);
}
