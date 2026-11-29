import type {
  ActivityWindowAnalysis,
  AirQualitySnapshot,
  CommuteComparisonRow,
  HouseholdProfile,
  RoutineScheduleSlot,
} from '@vayu/shared';

/** Builds the outdoor activity schedule slot from forecast activity window analysis. */
export function buildOutdoorSlot(a: ActivityWindowAnalysis): RoutineScheduleSlot {
  const [best, ok] = [a.bestWindow, a.hasLowerExposureOutdoorWindow];
  const pct = best?.exposureReductionVsWorstPct;
  const guidance = !best
    ? 'Insufficient contiguous forecast hours to designate a preferred outdoor window.'
    : ok
      ? `Lowest forecast window averages indicative AQI ${best.avgAqi} (${best.category}). Lower forecast exposure does not guarantee medical safety for sensitive individuals.`
      : `All forecast windows exceed AQI ${a.appliedAqiThreshold}; move workouts indoors and shorten outdoor stays.`;
  return {
    timeWindow: best ? `${best.startLabel} – ${best.endLabel}` : 'Outdoor Check Required',
    activity: ok
      ? 'Primary outdoor errands or light activity'
      : 'Essential outdoor errands only (consider fitted N95)',
    guidance,
    exposureNote:
      pct !== null && pct !== undefined
        ? `${pct}% lower indicative AQI than peak forecast window`
        : 'Insufficient contiguous forecast data',
    indoorOutdoor: ok ? 'Outdoor' : 'Indoor',
  };
}

/** Builds the daily commute schedule slot grounded in CO2 and inhaled PM2.5 metrics. */
export function buildCommuteSlot(
  snapshot: AirQualitySnapshot,
  profile: HouseholdProfile,
  analysis: ActivityWindowAnalysis,
  cur: CommuteComparisonRow | undefined,
): RoutineScheduleSlot {
  const commuteNote = !cur
    ? 'Modeled commute estimate'
    : cur.inhaledPm25Ug !== null
      ? `Modelled ${cur.inhaledPm25Ug} µg PM2.5 inhaled · ${cur.co2Kg} kg CO₂/trip`
      : `Ambient PM2.5 unavailable · ${cur.co2Kg} kg CO₂/trip`;
  const highAqi = (snapshot.cpcb.aqi ?? 0) > analysis.appliedAqiThreshold;
  return {
    timeWindow: 'Commute Window',
    activity: `${cur?.label ?? 'Daily Commute'} (${profile.commuteDistanceKm} km one-way)`,
    guidance: highAqi
      ? 'Prefer enclosed transit or AC recirculation; wear a fitted N95 on open-air stretches.'
      : 'Compare walking, cycling, or public transit in the Commute tab to balance operational CO₂ and exposure.',
    exposureNote: commuteNote,
    indoorOutdoor: 'Transit',
  };
}

/** Builds the indoor envelope protection schedule slot for peak pollution hours. */
export function buildIndoorSlot(analysis: ActivityWindowAnalysis): RoutineScheduleSlot {
  const w = analysis.worstWindow;
  const peakPm =
    w?.avgPm25 !== null && w?.avgPm25 !== undefined ? ` (${w.avgPm25} µg/m³ PM2.5)` : '';
  return {
    timeWindow: w ? `${w.startLabel} – ${w.endLabel}` : 'Peak / Evening Hours',
    activity: 'Indoor envelope protection & kitchen exhaust discipline',
    guidance:
      'Keep exterior windows and balcony doors closed. Run kitchen exhaust during cooking and avoid indoor incense or smoke.',
    exposureNote: w
      ? `Peak forecast block: indicative AQI ${w.avgAqi}${peakPm}`
      : 'General precautionary indoor window',
    indoorOutdoor: 'Indoor',
  };
}
