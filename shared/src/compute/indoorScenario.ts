import {
  COOKING_PM25_CONTRIBUTIONS,
  INDOOR_MODEL_CONSTANTS,
  VENTILATION_INFILTRATION_FACTORS,
} from '../constants/indoor';
import type {
  CadrRecommendation,
  CadrSizingResult,
  IndoorConcentrationScenario,
  RoomInput,
} from '../types';
import { calculateDeterministicCadrSizing } from './indoorCadr';

const SCENARIO_DISCLAIMER =
  'Modelled single-zone steady-state scenario — NOT an actual indoor sensor reading. Real indoor PM2.5 varies with door leakage, cooking duration, and filter condition.';

/** Evaluates a steady-state single-zone indoor PM2.5 mass-balance scenario (µg/m³). */
export function calculateIndoorConcentrationScenario(
  input: RoomInput,
  sizing: CadrSizingResult,
): IndoorConcentrationScenario | null {
  const pm = input.outdoorPm25;
  if (
    pm === null ||
    !Number.isFinite(pm) ||
    pm < 0 ||
    pm > INDOOR_MODEL_CONSTANTS.MAX_OUTDOOR_PM25
  )
    return null;
  const inf = VENTILATION_INFILTRATION_FACTORS[input.ventilation];
  const cook = COOKING_PM25_CONTRIBUTIONS[input.cookingFuel];
  const k = INDOOR_MODEL_CONSTANTS.NATURAL_REMOVAL_RATE_PER_HOUR;
  const est = (ach: number) => Math.round((pm * inf + cook) * (k / (k + ach)) * 10) / 10;
  return {
    isModelledScenario: true,
    isSensorReading: false,
    outdoorReferencePm25: Math.round(pm * 10) / 10,
    infiltrationFactorUsed: inf,
    cookingContributionPm25: cook,
    naturalRemovalRatePerHour: k,
    estimatedIndoorPm25: est(sizing.currentAch),
    estimatedWithRecommendedPurifierPm25: est(sizing.targetAchHighPollution),
    disclaimer: SCENARIO_DISCLAIMER,
  };
}

/** Combines deterministic HEPA CADR sizing with an optional indoor PM2.5 scenario. */
export function calculateCadrRecommendation(input: RoomInput): CadrRecommendation {
  const sizing = calculateDeterministicCadrSizing(input);
  const concentrationScenario = calculateIndoorConcentrationScenario(input, sizing);
  return {
    sizing,
    concentrationScenario,
    scenarioUnavailableReason:
      concentrationScenario === null
        ? 'Outdoor PM2.5 is unavailable for this location, so indoor concentration scenario modeling is omitted rather than estimated from an assumed baseline. Deterministic CADR sizing above depends only on room volume and remains valid.'
        : null,
    assumptions: [
      `Deterministic CADR sizing = Room volume (${sizing.volumeM3} m³) × target ACH (${sizing.targetAchBaseline} ACH baseline / ${sizing.targetAchHighPollution} ACH severe smog).`,
      'Room air assumed well-mixed with exterior windows and doors closed during active HEPA filtration.',
      `Ventilation infiltration assumption (${input.ventilation}): factor ${VENTILATION_INFILTRATION_FACTORS[input.ventilation]}.`,
      `Cooking source assumption (${input.cookingFuel}): +${COOKING_PM25_CONTRIBUTIONS[input.cookingFuel]} µg/m³ illustrative baseline increment.`,
      `Natural deposition + exfiltration removal rate assumed at ${INDOOR_MODEL_CONSTANTS.NATURAL_REMOVAL_RATE_PER_HOUR} h⁻¹.`,
    ],
  };
}
