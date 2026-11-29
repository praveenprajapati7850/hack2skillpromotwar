import type { CookingFuelType, IndoorIntervention, VentilationHabit } from '../types';

/** Unit conversion and physical validation bounds for indoor CADR & scenario math. */
export const INDOOR_MODEL_CONSTANTS = {
  CUBIC_FEET_TO_M3: 0.0283168,
  TARGET_ACH_BASELINE: 4,
  TARGET_ACH_HIGH_POLLUTION: 5,
  NATURAL_REMOVAL_RATE_PER_HOUR: 0.6,
  ADEQUACY_THRESHOLD_RATIO: 0.9,
  MIN_DIMENSION_FT: 4,
  MAX_DIMENSION_FT: 150,
  MIN_HEIGHT_FT: 6,
  MAX_HEIGHT_FT: 30,
  MIN_CADR_M3H: 0,
  MAX_CADR_M3H: 5000,
  MAX_OUTDOOR_PM25: 2000,
} as const;

/** Dimensionless outdoor-to-indoor PM2.5 infiltration factor per ventilation habit. */
export const VENTILATION_INFILTRATION_FACTORS: Readonly<
  Record<VentilationHabit, number>
> = {
  'closed-ac': 0.45,
  'exhaust-only': 0.65,
  'cross-ventilation': 0.85,
};

/** Illustrative indoor PM2.5 source increment (µg/m³) by primary cooking fuel. */
export const COOKING_PM25_CONTRIBUTIONS: Readonly<Record<CookingFuelType, number>> = {
  induction: 4,
  lpg: 14,
  'biomass-kerosene': 75,
};

const item = (
  id: string,
  title: string,
  costTier: IndoorIntervention['costTier'],
  expectedImpact: string,
  whyItWorks: string,
  timingNote: string,
): IndoorIntervention => ({
  id,
  title,
  costTier,
  expectedImpact,
  whyItWorks,
  timingNote,
});

/** Curated low-cost and behavioral indoor air-quality interventions. */
export const LOW_COST_INDOOR_INTERVENTIONS: readonly IndoorIntervention[] = [
  item(
    'kitchen-exhaust',
    'Run kitchen chimney/exhaust during cooking + 15 min after',
    'Zero Cost',
    'Cuts cooking PM2.5 spikes by ~40–65% before particles spread to living rooms',
    'Tadka, frying, and gas combustion release ultrafine PM2.5 bursts removed at source by exhaust.',
    'Every cooking session, especially breakfast and dinner.',
  ),
  item(
    'timed-ventilation',
    'Cross-ventilate strictly during the lowest forecast AQI trough',
    'Zero Cost',
    'Flushes indoor CO₂ & VOCs while avoiding peak morning/night inversion smog',
    'Afternoon dispersion troughs refresh stale air without pulling peak inversion PM2.5 indoors.',
    'Check the Dashboard 24h forecast window before opening windows.',
  ),
  item(
    'damp-mopping',
    'Damp-mop floors instead of dry broom sweeping',
    'Zero Cost',
    'Prevents re-suspending coarse PM10 & road dust indoors',
    'Dry brooms loft settled particulate matter back into the breathing zone for 30–60 minutes.',
    'Daily household cleaning routine.',
  ),
  item(
    'door-sealing',
    'Seal exterior door/window gaps with silicone weatherstripping',
    'Low Cost',
    'Reduces outdoor PM2.5 infiltration by ~15–25% during Very Poor/Severe episodes',
    'Cutting uncontrolled leakage slows haze entry and lets HEPA purifiers hold lower indoor levels.',
    'One-time setup before winter smog season.',
  ),
  item(
    'diy-cr-box',
    'Build a MERV-13 / HEPA Corsi-Rosenthal box fan filter',
    'Low Cost',
    'Delivers ~250–400 m³/h effective CADR at a fraction of retail cost',
    'A standard box fan sealed to pleated filters moves large air volumes quietly.',
    'Ideal budget supplement for larger bedrooms or study rooms.',
  ),
  item(
    'hepa-purifier',
    'Deploy a True HEPA (H13) purifier sized to ≥4–5 ACH',
    'Moderate Cost',
    'Can cut closed-room PM2.5 by ~60–80% when sized to room volume CADR',
    'Mechanical filtration captures ≥99.95% of 0.3 µm particles without emitting ozone (avoid ionizers).',
    'Run on medium/auto continuously during Poor–Severe days.',
  ),
];
