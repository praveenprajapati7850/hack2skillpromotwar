import { CO2_ACCOUNTING_BOUNDARY, COMMUTE_MODEL_BOUNDS } from '../constants/commute';
import type {
  CommuteComparisonRow,
  WhatIfScenarioInput,
  WhatIfScenarioResult,
} from '../types';
import { calculateModeCommuteMetrics } from './particulateExposure';

function computeExposureDelta(
  baseline: CommuteComparisonRow,
  target: CommuteComparisonRow,
  tripsPerWeek: number,
) {
  if (baseline.inhaledPm25Ug === null || target.inhaledPm25Ug === null) {
    return {
      weeklyInhaledPm25DeltaUg: null,
      inhaledExposureChangePct: null,
      exposureUnavailableReason:
        'Ambient PM2.5 is unavailable for this location; inhaled particulate exposure trade-offs cannot be computed without live ambient PM2.5.',
    };
  }
  const perTripDelta = target.inhaledPm25Ug - baseline.inhaledPm25Ug;
  return {
    weeklyInhaledPm25DeltaUg: Math.round(perTripDelta * tripsPerWeek * 10) / 10,
    inhaledExposureChangePct:
      baseline.inhaledPm25Ug > 0
        ? Math.round((perTripDelta / baseline.inhaledPm25Ug) * 100)
        : 0,
    exposureUnavailableReason: null,
  };
}

function validateWeeklyTrips(trips: number): void {
  const { minTripsPerWeek: minT, maxTripsPerWeek: maxT } = COMMUTE_MODEL_BOUNDS;
  if (!Number.isFinite(trips) || trips < minT || trips > maxT) {
    throw new RangeError(`Weekly trips must be between ${minT} and ${maxT}.`);
  }
}

function buildShiftAssumptions(
  b: CommuteComparisonRow,
  t: CommuteComparisonRow,
): string[] {
  return [
    `CO₂ boundary: ${CO2_ACCOUNTING_BOUNDARY}`,
    `Baseline (${b.label}): ${b.assumptionsNote}`,
    `Target (${t.label}): ${t.assumptionsNote}`,
    'Monthly projection = weekly × 4.33; annual projection = weekly × 52.',
  ];
}

/** Simulates weekly, monthly, and annual CO₂, PM2.5, and travel-time deltas for a mode shift. */
export function simulateWhatIfModeShift(
  input: WhatIfScenarioInput,
): WhatIfScenarioResult {
  validateWeeklyTrips(input.tripsPerWeek);
  const { weeksPerMonth, weeksPerYear } = COMMUTE_MODEL_BOUNDS;
  const {
    baselineMode,
    targetMode,
    distanceKmOneWay: km,
    ambientPm25: pm,
    tripsPerWeek: trips,
  } = input;
  const baselineRow = calculateModeCommuteMetrics(baselineMode, km, pm);
  const targetRow = calculateModeCommuteMetrics(targetMode, km, pm);
  const weeklyCo2SavedKg =
    Math.round((baselineRow.co2Kg - targetRow.co2Kg) * trips * 100) / 100;
  return {
    weeklyCo2SavedKg,
    monthlyCo2SavedKg: Math.round(weeklyCo2SavedKg * weeksPerMonth * 10) / 10,
    annualCo2SavedKg: Math.round(weeklyCo2SavedKg * weeksPerYear * 10) / 10,
    ...computeExposureDelta(baselineRow, targetRow, trips),
    weeklyTimeDeltaMinutes: Math.round(
      (targetRow.durationMinutes - baselineRow.durationMinutes) * trips,
    ),
    baselineRow,
    targetRow,
    co2AccountingBoundary: CO2_ACCOUNTING_BOUNDARY,
    assumptions: buildShiftAssumptions(baselineRow, targetRow),
  };
}
