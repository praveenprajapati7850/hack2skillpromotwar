/** Urban Indian transit and active-mobility mode identifiers. */
export type TransportModeId =
  | 'metro-rail'
  | 'city-bus'
  | 'walking'
  | 'cycling'
  | 'electric-two-wheeler'
  | 'carpool-3'
  | 'auto-rickshaw'
  | 'solo-petrol-car';

/** Physical assumptions for a single commute mode (speed in km/h, ventilation in m³/h). */
export interface ModeAssumptionSpec {
  avgSpeedKmh: number;
  exposureMultiplier: number;
  ventilationM3PerHour: number;
}

/** Documented operational CO₂e emission specification for a transport mode. */
export interface ModeEmissionSpec {
  label: string;
  category: 'Zero Tailpipe' | 'Shared Transit' | 'Private Motor';
  co2KgPerKm: number;
  factorReference: string;
}

/** Modeled per-trip CO₂ emissions (kg) and inhaled PM2.5 dose (µg) comparison row. */
export interface CommuteComparisonRow {
  modeId: TransportModeId;
  label: string;
  category: 'Zero Tailpipe' | 'Shared Transit' | 'Private Motor';
  distanceKm: number;
  durationMinutes: number;
  co2Kg: number;
  co2AccountingBoundary: string;
  inhaledPm25Ug: number | null;
  exposureLevel: 'Lower' | 'Moderate' | 'Elevated' | 'Unavailable';
  exposureBasis: 'modelled-microenvironment-estimate' | 'ambient-data-unavailable';
  isRouteMeasurement: false;
  assumptionsNote: string;
}

/** Inputs for a baseline-to-target commute mode-shift simulation. */
export interface WhatIfScenarioInput {
  distanceKmOneWay: number;
  tripsPerWeek: number;
  baselineMode: TransportModeId;
  targetMode: TransportModeId;
  ambientPm25: number | null;
}

/** Quantified weekly/monthly/annual CO₂ (kg) and inhaled PM2.5 (µg) trade-off results. */
export interface WhatIfScenarioResult {
  weeklyCo2SavedKg: number;
  monthlyCo2SavedKg: number;
  annualCo2SavedKg: number;
  weeklyInhaledPm25DeltaUg: number | null;
  inhaledExposureChangePct: number | null;
  weeklyTimeDeltaMinutes: number;
  baselineRow: CommuteComparisonRow;
  targetRow: CommuteComparisonRow;
  co2AccountingBoundary: string;
  exposureUnavailableReason: string | null;
  assumptions: string[];
}

/** Household cooking fuel categories for indoor PM2.5 source modeling. */
export type CookingFuelType = 'lpg' | 'induction' | 'biomass-kerosene';

/** Typical indoor ventilation mode used for infiltration factor modeling. */
export type VentilationHabit = 'closed-ac' | 'cross-ventilation' | 'exhaust-only';

/** Room geometry (feet) and indoor source parameters for CADR sizing and scenario modeling. */
export interface RoomInput {
  roomName: string;
  lengthFt: number;
  widthFt: number;
  heightFt: number;
  cookingFuel: CookingFuelType;
  ventilation: VentilationHabit;
  existingPurifierCadrM3h: number;
  outdoorPm25: number | null;
}

/** Deterministic HEPA CADR sizing result (m³/h) derived strictly from room volume and ACH. */
export interface CadrSizingResult {
  areaSqFt: number;
  volumeFt3: number;
  volumeM3: number;
  targetAchBaseline: number;
  targetAchHighPollution: number;
  requiredCadrBaselineM3h: number;
  requiredCadrHighPollutionM3h: number;
  currentAch: number;
  purifierAdequacy: 'Adequate' | 'Undersized' | 'None Installed';
}

/** Steady-state indoor PM2.5 mass-balance scenario (µg/m³), distinct from sensor readings. */
export interface IndoorConcentrationScenario {
  isModelledScenario: true;
  isSensorReading: false;
  outdoorReferencePm25: number;
  infiltrationFactorUsed: number;
  cookingContributionPm25: number;
  naturalRemovalRatePerHour: number;
  estimatedIndoorPm25: number;
  estimatedWithRecommendedPurifierPm25: number;
  disclaimer: string;
}

/** Combined CADR sizing result and optional modelled indoor concentration scenario. */
export interface CadrRecommendation {
  sizing: CadrSizingResult;
  concentrationScenario: IndoorConcentrationScenario | null;
  scenarioUnavailableReason: string | null;
  assumptions: string[];
}

/** Practical low-cost or behavioral indoor air-quality intervention item. */
export interface IndoorIntervention {
  id: string;
  title: string;
  costTier: 'Zero Cost' | 'Low Cost' | 'Moderate Cost';
  expectedImpact: string;
  whyItWorks: string;
  timingNote: string;
}
