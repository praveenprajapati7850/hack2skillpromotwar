import type { ModeAssumptionSpec, ModeEmissionSpec, TransportModeId } from '../types';

/** Accounting boundary notice attached to every CO₂ calculation. */
export const CO2_ACCOUNTING_BOUNDARY =
  'Operational passenger-km estimate (direct tailpipe combustion for ICE/CNG vehicles; India grid-average electricity generation intensity for electric rail and e-2W). Excludes vehicle manufacturing, battery production, and road/rail infrastructure embodied emissions.';

/** Input validation bounds for commute and mode-shift calculations. */
export const COMMUTE_MODEL_BOUNDS = {
  minDistanceKm: 0.1,
  maxDistanceKm: 500,
  minTripsPerWeek: 1,
  maxTripsPerWeek: 50,
  maxAmbientPm25: 2000,
  weeksPerMonth: 4.33,
  weeksPerYear: 52,
} as const;

/** Inhaled PM2.5 dose classification thresholds per one-way trip (µg). */
export const INHALED_EXPOSURE_THRESHOLDS_UG = {
  LOWER_MAX: 18,
  MODERATE_MAX: 42,
} as const;

/** Ordered list of supported transport modes for deterministic iteration. */
export const TRANSPORT_MODE_ORDER: readonly TransportModeId[] = [
  'metro-rail',
  'city-bus',
  'walking',
  'cycling',
  'electric-two-wheeler',
  'carpool-3',
  'auto-rickshaw',
  'solo-petrol-car',
];

const emit = (
  label: string,
  category: ModeEmissionSpec['category'],
  co2KgPerKm: number,
  factorReference: string,
): ModeEmissionSpec => ({ label, category, co2KgPerKm, factorReference });

const assume = (
  avgSpeedKmh: number,
  exposureMultiplier: number,
  ventilationM3PerHour: number,
): ModeAssumptionSpec => ({ avgSpeedKmh, exposureMultiplier, ventilationM3PerHour });

/** Documented operational emission factors (kg CO₂e / passenger-km; India GHG Program & CEA). */
export const DOCUMENTED_EMISSION_FACTORS: Readonly<
  Record<TransportModeId, ModeEmissionSpec>
> = {
  'metro-rail': emit(
    'Metro / Suburban Rail',
    'Shared Transit',
    0.028,
    'Electric urban rail passenger-km operational grid-weighted average (~28 g CO₂/pkm).',
  ),
  'city-bus': emit(
    'City Bus (CNG/Electric)',
    'Shared Transit',
    0.055,
    'Occupancy-averaged urban transit bus operational factor (~55 g CO₂/pkm).',
  ),
  walking: emit(
    'Walking',
    'Zero Tailpipe',
    0,
    'Zero operational tailpipe or grid emissions.',
  ),
  cycling: emit(
    'Cycling',
    'Zero Tailpipe',
    0,
    'Zero operational tailpipe or grid emissions.',
  ),
  'electric-two-wheeler': emit(
    'Electric Two-Wheeler',
    'Private Motor',
    0.024,
    'Grid-charged electric scooter operational average (~24 g CO₂/km).',
  ),
  'carpool-3': emit(
    'Carpool (3 Passengers)',
    'Shared Transit',
    0.056,
    'Petrol car operational factor (168 g CO₂/km) allocated equally across 3 riders.',
  ),
  'auto-rickshaw': emit(
    'Auto-Rickshaw (CNG)',
    'Private Motor',
    0.088,
    'CNG 3-wheeler operational average (~88 g CO₂/km, single passenger baseline).',
  ),
  'solo-petrol-car': emit(
    'Solo Petrol Car',
    'Private Motor',
    0.168,
    'Single-occupant petrol passenger car operational tailpipe factor (~168 g CO₂/km).',
  ),
};

/** Default speed (km/h), microenvironment multiplier, and ventilation (m³/h) per mode. */
export const DEFAULT_MODE_ASSUMPTIONS: Readonly<
  Record<TransportModeId, ModeAssumptionSpec>
> = {
  'metro-rail': assume(34, 0.48, 0.55),
  'city-bus': assume(18, 1.05, 0.55),
  walking: assume(4.8, 1.15, 1.35),
  cycling: assume(14, 1.25, 2.1),
  'electric-two-wheeler': assume(24, 1.35, 0.65),
  'carpool-3': assume(22, 0.65, 0.52),
  'auto-rickshaw': assume(20, 1.4, 0.62),
  'solo-petrol-car': assume(22, 0.65, 0.52),
};
