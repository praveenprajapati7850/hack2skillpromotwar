import { COMMUTE_MODEL_BOUNDS, DOCUMENTED_EMISSION_FACTORS } from '../constants/commute';
import type { TransportModeId } from '../types';

/** Validates one-way commute distance against physical bounds (0.1–500 km). */
export function validateCommuteDistance(distanceKm: number): void {
  if (
    !Number.isFinite(distanceKm) ||
    distanceKm < COMMUTE_MODEL_BOUNDS.minDistanceKm ||
    distanceKm > COMMUTE_MODEL_BOUNDS.maxDistanceKm
  ) {
    throw new RangeError(
      `Commute distance must be between ${COMMUTE_MODEL_BOUNDS.minDistanceKm} km and ${COMMUTE_MODEL_BOUNDS.maxDistanceKm} km.`,
    );
  }
}

/** Computes operational passenger-km CO₂e emissions (kg) for a one-way trip. */
export function calculateTripCo2Kg(modeId: TransportModeId, distanceKm: number): number {
  validateCommuteDistance(distanceKm);
  const spec = DOCUMENTED_EMISSION_FACTORS[modeId];
  return Math.round(distanceKm * spec.co2KgPerKm * 100) / 100;
}
