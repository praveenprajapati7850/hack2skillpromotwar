import { useMemo } from 'react';
import {
  calculateCadrRecommendation,
  COMMUTE_MODEL_BOUNDS,
  compareAllCommuteModes,
  INDOOR_MODEL_CONSTANTS,
  LOW_COST_INDOOR_INTERVENTIONS,
  simulateWhatIfModeShift,
  type CadrRecommendation,
  type CommuteComparisonRow,
  type IndoorIntervention,
  type RoomInput,
  type TransportModeId,
  type WhatIfScenarioResult,
} from '@vayu/shared';

const clampNumber = (val: number, min: number, max: number): number =>
  Number.isFinite(val) ? Math.min(max, Math.max(min, val)) : min;

function tailorIndoorInterventions(
  input: RoomInput,
  cleanestHourLabel: string | null,
): IndoorIntervention[] {
  const result: IndoorIntervention[] = [];
  for (const item of LOW_COST_INDOOR_INTERVENTIONS) {
    const timingNote =
      item.id === 'timed-ventilation' && cleanestHourLabel
        ? `Forecast lowest-exposure window near ${cleanestHourLabel}.`
        : item.timingNote;
    const expectedImpact =
      item.id === 'kitchen-exhaust' && input.cookingFuel === 'biomass-kerosene'
        ? 'Biomass/kerosene emits extreme indoor PM2.5; prioritize outdoor/vented cooking and transition toward LPG/induction when feasible.'
        : item.expectedImpact;
    result.push({
      id: item.id,
      title: item.title,
      costTier: item.costTier,
      expectedImpact,
      whyItWorks: item.whyItWorks,
      timingNote,
    });
  }
  return result;
}

/** Memoized hook comparing all urban commute modes for a clamped distance and PM2.5. */
export function useCommuteComparison(
  distanceKm: number,
  ambientPm25: number | null,
): { safeDistanceKm: number; rows: CommuteComparisonRow[] } {
  const safeDistanceKm = clampNumber(
    distanceKm,
    COMMUTE_MODEL_BOUNDS.minDistanceKm,
    COMMUTE_MODEL_BOUNDS.maxDistanceKm,
  );
  const rows = useMemo(
    () => compareAllCommuteModes(safeDistanceKm, ambientPm25),
    [safeDistanceKm, ambientPm25],
  );
  return { safeDistanceKm, rows };
}

/** Memoized hook computing a baseline-vs-target What-If commute shift scenario. */
export function useWhatIfComparison(params: {
  distanceKm: number;
  tripsPerWeek: number;
  baselineMode: TransportModeId;
  targetMode: TransportModeId;
  ambientPm25: number | null;
}): WhatIfScenarioResult {
  const b = COMMUTE_MODEL_BOUNDS;
  const safeDistanceKm = clampNumber(params.distanceKm, b.minDistanceKm, b.maxDistanceKm);
  const safeTripsPerWeek = Math.round(
    clampNumber(params.tripsPerWeek, b.minTripsPerWeek, b.maxTripsPerWeek),
  );
  return useMemo(
    () =>
      simulateWhatIfModeShift({
        distanceKmOneWay: safeDistanceKm,
        tripsPerWeek: safeTripsPerWeek,
        baselineMode: params.baselineMode,
        targetMode: params.targetMode,
        ambientPm25: params.ambientPm25,
      }),
    [
      safeDistanceKm,
      safeTripsPerWeek,
      params.baselineMode,
      params.targetMode,
      params.ambientPm25,
    ],
  );
}

function clampRoom(raw: RoomInput): RoomInput {
  const c = INDOOR_MODEL_CONSTANTS;
  return {
    ...raw,
    lengthFt: clampNumber(raw.lengthFt, c.MIN_DIMENSION_FT, c.MAX_DIMENSION_FT),
    widthFt: clampNumber(raw.widthFt, c.MIN_DIMENSION_FT, c.MAX_DIMENSION_FT),
    heightFt: clampNumber(raw.heightFt, c.MIN_HEIGHT_FT, c.MAX_HEIGHT_FT),
    existingPurifierCadrM3h: clampNumber(
      raw.existingPurifierCadrM3h,
      c.MIN_CADR_M3H,
      c.MAX_CADR_M3H,
    ),
  };
}

/** Memoized hook validating room dimensions and computing HEPA CADR sizing. */
export function useIndoorExposureModel(
  raw: RoomInput,
  cleanestHourLabel: string | null,
): {
  validatedInput: RoomInput;
  cadrResult: CadrRecommendation;
  interventions: IndoorIntervention[];
} {
  const validatedInput = useMemo(() => clampRoom(raw), [raw]);
  const cadrResult = useMemo(
    () => calculateCadrRecommendation(validatedInput),
    [validatedInput],
  );
  const interventions = useMemo(
    () => tailorIndoorInterventions(validatedInput, cleanestHourLabel),
    [validatedInput, cleanestHourLabel],
  );
  return { validatedInput, cadrResult, interventions };
}
