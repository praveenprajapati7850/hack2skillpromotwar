import {
  CO2_ACCOUNTING_BOUNDARY,
  COMMUTE_MODEL_BOUNDS,
  DEFAULT_MODE_ASSUMPTIONS,
  DOCUMENTED_EMISSION_FACTORS,
  INHALED_EXPOSURE_THRESHOLDS_UG,
  TRANSPORT_MODE_ORDER,
} from '../constants/commute';
import type { CommuteComparisonRow, ModeAssumptionSpec, TransportModeId } from '../types';
import { calculateTripCo2Kg, validateCommuteDistance } from './commuteEmissions';

/** Validates optional ambient PM2.5 concentration (µg/m³), returning null when missing. */
export function validateAmbientPm25(ambientPm25: number | null): number | null {
  if (ambientPm25 === null) return null;
  if (
    !Number.isFinite(ambientPm25) ||
    ambientPm25 < 0 ||
    ambientPm25 > COMMUTE_MODEL_BOUNDS.maxAmbientPm25
  ) {
    throw new RangeError(
      `Ambient PM2.5 must be between 0 and ${COMMUTE_MODEL_BOUNDS.maxAmbientPm25} µg/m³.`,
    );
  }
  return ambientPm25;
}

function classifyExposureLevel(
  inhaledPm25Ug: number | null,
): CommuteComparisonRow['exposureLevel'] {
  if (inhaledPm25Ug === null) return 'Unavailable';
  if (inhaledPm25Ug <= INHALED_EXPOSURE_THRESHOLDS_UG.LOWER_MAX) return 'Lower';
  if (inhaledPm25Ug <= INHALED_EXPOSURE_THRESHOLDS_UG.MODERATE_MAX) return 'Moderate';
  return 'Elevated';
}

function computeInhaledDose(pm: number | null, spec: ModeAssumptionSpec, hours: number) {
  return pm !== null
    ? Math.round(pm * spec.exposureMultiplier * spec.ventilationM3PerHour * hours * 10) /
        10
    : null;
}

/** Computes operational CO₂ (kg) and modelled inhaled PM2.5 (µg) for one commute mode. */
export function calculateModeCommuteMetrics(
  modeId: TransportModeId,
  distanceKm: number,
  ambientPm25: number | null,
  override?: Partial<ModeAssumptionSpec>,
): CommuteComparisonRow {
  validateCommuteDistance(distanceKm);
  const emission = DOCUMENTED_EMISSION_FACTORS[modeId];
  const base = { ...DEFAULT_MODE_ASSUMPTIONS[modeId], ...override };
  const hours = distanceKm / base.avgSpeedKmh;
  const inhaledPm25Ug = computeInhaledDose(validateAmbientPm25(ambientPm25), base, hours);
  return {
    modeId,
    label: emission.label,
    category: emission.category,
    distanceKm,
    durationMinutes: Math.max(1, Math.round(hours * 60)),
    co2Kg: calculateTripCo2Kg(modeId, distanceKm),
    co2AccountingBoundary: CO2_ACCOUNTING_BOUNDARY,
    inhaledPm25Ug,
    exposureLevel: classifyExposureLevel(inhaledPm25Ug),
    exposureBasis:
      inhaledPm25Ug !== null
        ? 'modelled-microenvironment-estimate'
        : 'ambient-data-unavailable',
    isRouteMeasurement: false,
    assumptionsNote: `Assumes ${base.avgSpeedKmh} km/h avg speed, ${base.exposureMultiplier}× microenvironment factor, and ${base.ventilationM3PerHour} m³/h breathing rate.`,
  };
}

/** Evaluates all 8 urban transport modes sorted by operational CO₂ then inhaled PM2.5. */
export function compareAllCommuteModes(
  distanceKm: number,
  ambientPm25: number | null,
  overrides?: Partial<Record<TransportModeId, Partial<ModeAssumptionSpec>>>,
): CommuteComparisonRow[] {
  return TRANSPORT_MODE_ORDER.map((modeId) =>
    calculateModeCommuteMetrics(modeId, distanceKm, ambientPm25, overrides?.[modeId]),
  ).sort((a, b) => {
    if (a.co2Kg !== b.co2Kg) return a.co2Kg - b.co2Kg;
    if (a.inhaledPm25Ug !== null && b.inhaledPm25Ug !== null) {
      return a.inhaledPm25Ug - b.inhaledPm25Ug;
    }
    return a.durationMinutes - b.durationMinutes;
  });
}
