import type { ActivityWindow, ActivityWindowAnalysis } from '../types';
import type { ParsedForecastPoint } from './activityWindowSeries';

/** Shared medical disclaimer attached to all forecast activity window analyses. */
export const ACTIVITY_MEDICAL_DISCLAIMER =
  'Lower forecast exposure is relative to other hours in the 24-hour forecast and does not guarantee medical safety for sensitive groups.';

/** Finds the cleanest and peak hour labels across parsed forecast points. */
export function findWindowExtremes(points: readonly ParsedForecastPoint[]) {
  let [minAqi, maxAqi, cleanestHourLabel, peakHourLabel] = [Infinity, -Infinity, '', ''];
  for (const item of points) {
    if (item.aqi === null) continue;
    if (item.aqi < minAqi) [minAqi, cleanestHourLabel] = [item.aqi, item.point.hourLabel];
    if (item.aqi > maxAqi) [maxAqi, peakHourLabel] = [item.aqi, item.point.hourLabel];
  }
  return { cleanestHourLabel, peakHourLabel };
}

/** Sorts candidate windows by AQI, computes relative reductions, and builds a summary. */
export function scoreRankedWindows(
  windows: ActivityWindow[],
  size: number,
  threshold: number,
) {
  const ranked = [...windows].sort((a, b) => a.avgAqi - b.avgAqi);
  const [best, worst] = [ranked[0], ranked.at(-1)];
  if (!best || !worst) return null;
  for (const w of ranked) {
    const pct =
      worst.avgAqi > 0 ? Math.round(((worst.avgAqi - w.avgAqi) / worst.avgAqi) * 100) : 0;
    w.exposureReductionVsWorstPct = Math.max(0, pct);
  }
  const summaryReason =
    best.avgAqi <= threshold
      ? `Lowest predicted exposure: ${best.startLabel}–${best.endLabel} (indicative AQI ${best.avgAqi}, ${best.category}) — ${best.exposureReductionVsWorstPct}% lower than peak (${worst.startLabel}–${worst.endLabel}, AQI ${worst.avgAqi}).`
      : `All contiguous ${size}-step forecast windows exceed the household caution threshold of AQI ${threshold} (lowest: ${best.startLabel}–${best.endLabel} at AQI ${best.avgAqi}, ${best.category}). Prefer indoor activities.`;
  return { ranked, best, worst, summaryReason };
}

/** Constructs an empty `ActivityWindowAnalysis` when contiguous evaluation is unavailable. */
export function buildEmptyWindowAnalysis(p: {
  thresh: number;
  sens: boolean;
  resMins: number | null;
  warns: string[];
  summaryReason: string;
}): ActivityWindowAnalysis {
  return {
    hasLowerExposureOutdoorWindow: false,
    appliedAqiThreshold: p.thresh,
    sensitivityAdjusted: p.sens,
    bestWindow: null,
    worstWindow: null,
    allWindows: [],
    peakHourLabel: null,
    cleanestHourLabel: null,
    detectedResolutionMinutes: p.resMins,
    dataQualityWarnings: p.warns,
    pollutantConflictNote: null,
    medicalSafetyDisclaimer: ACTIVITY_MEDICAL_DISCLAIMER,
    summaryReason: p.summaryReason,
  };
}
