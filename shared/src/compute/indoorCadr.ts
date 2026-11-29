import { INDOOR_MODEL_CONSTANTS } from '../constants/indoor';
import type { CadrSizingResult, RoomInput } from '../types';

function assertRange(val: number, min: number, max: number, label: string, unit: string) {
  if (!Number.isFinite(val) || val < min || val > max) {
    throw new RangeError(`${label} must be between ${min}${unit} and ${max}${unit}.`);
  }
}

/** Validates numeric room geometry and purifier CADR inputs against physical bounds. */
export function validateRoomDimensions(
  input: Pick<RoomInput, 'lengthFt' | 'widthFt' | 'heightFt' | 'existingPurifierCadrM3h'>,
): void {
  const c = INDOOR_MODEL_CONSTANTS;
  assertRange(
    input.lengthFt,
    c.MIN_DIMENSION_FT,
    c.MAX_DIMENSION_FT,
    'Room length',
    ' ft',
  );
  assertRange(input.widthFt, c.MIN_DIMENSION_FT, c.MAX_DIMENSION_FT, 'Room width', ' ft');
  assertRange(input.heightFt, c.MIN_HEIGHT_FT, c.MAX_HEIGHT_FT, 'Ceiling height', ' ft');
  assertRange(
    input.existingPurifierCadrM3h,
    c.MIN_CADR_M3H,
    c.MAX_CADR_M3H,
    'Existing purifier CADR',
    ' m³/h',
  );
}

/** Computes deterministic HEPA CADR sizing (m³/h) from room volume and 4/5 ACH targets. */
export function calculateDeterministicCadrSizing(
  input: Pick<RoomInput, 'lengthFt' | 'widthFt' | 'heightFt' | 'existingPurifierCadrM3h'>,
): CadrSizingResult {
  validateRoomDimensions(input);
  const c = INDOOR_MODEL_CONSTANTS;
  const areaSqFt = Math.round(input.lengthFt * input.widthFt);
  const volumeFt3 = Math.round(areaSqFt * input.heightFt);
  const volumeM3 = Math.round(volumeFt3 * c.CUBIC_FEET_TO_M3 * 10) / 10;
  const requiredCadrBaselineM3h = Math.ceil(volumeM3 * c.TARGET_ACH_BASELINE);
  const requiredCadrHighPollutionM3h = Math.ceil(volumeM3 * c.TARGET_ACH_HIGH_POLLUTION);
  const currentAch = Math.round((input.existingPurifierCadrM3h / volumeM3) * 10) / 10;
  const minAdq = requiredCadrBaselineM3h * c.ADEQUACY_THRESHOLD_RATIO;
  const purifierAdequacy =
    input.existingPurifierCadrM3h <= 0
      ? 'None Installed'
      : input.existingPurifierCadrM3h >= minAdq
        ? 'Adequate'
        : 'Undersized';
  return {
    areaSqFt,
    volumeFt3,
    volumeM3,
    targetAchBaseline: c.TARGET_ACH_BASELINE,
    targetAchHighPollution: c.TARGET_ACH_HIGH_POLLUTION,
    requiredCadrBaselineM3h,
    requiredCadrHighPollutionM3h,
    currentAch,
    purifierAdequacy,
  };
}
