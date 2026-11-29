import type { CpcbCategory, PollutantKey } from '../types';

/** Official Indian CPCB NAQI upper-bound index thresholds (0–500 scale). */
export const CPCB_INDEX_BANDS = {
  GOOD_MAX: 50,
  SATISFACTORY_MAX: 100,
  MODERATE_MAX: 200,
  POOR_MAX: 300,
  VERY_POOR_MAX: 400,
  SEVERE_MIN: 401,
  SEVERE_CEILING: 500,
} as const;

/** Minimum distinct pollutant sub-indices required by official Indian CPCB NAQI rules. */
export const CPCB_MIN_POLLUTANTS_REQUIRED = 3;

/** Official CPCB hourly coverage rules (16 of 24 hours; 6 of 8 hours). */
export const CPCB_COVERAGE_RULES = {
  HOURS_24_EXPECTED: 24,
  HOURS_24_MINIMUM: 16,
  HOURS_8_EXPECTED: 8,
  HOURS_8_MINIMUM: 6,
} as const;

/** Indicative AQI caution thresholds for general versus high-sensitivity households. */
export const ACTIVITY_WINDOW_THRESHOLDS = {
  SENSITIVE_HOUSEHOLD_AQI: 100,
  GENERAL_HOUSEHOLD_AQI: 150,
} as const;

/** Single linear interpolation segment in an official CPCB NAQI breakpoint table. */
export interface CpcbBreakpointSegment {
  readonly cLow: number;
  readonly cHigh: number;
  readonly iLow: number;
  readonly iHigh: number;
}

/** Complete CPCB NAQI specification for a pollutant, including units and severe-range bounds. */
export interface PollutantCpcbSpec {
  readonly key: PollutantKey;
  readonly label: string;
  readonly unit: 'µg/m³' | 'mg/m³';
  readonly averagingPeriod: '24h' | '8h' | '1h';
  readonly expectedHourlyReadings: number;
  readonly minimumHourlyReadings: number;
  readonly boundedSegments: readonly CpcbBreakpointSegment[];
  readonly severeThresholdExclusive: number;
  readonly severeNominalCeiling: number;
  readonly severeSlopeIndexPerUnit: number;
}

const INDEX_BOUNDS: readonly (readonly [number, number])[] = [
  [0, 50],
  [51, 100],
  [101, 200],
  [201, 300],
  [301, 400],
];

function buildSegments(
  breaks: readonly [number, number, number, number, number, number],
): CpcbBreakpointSegment[] {
  const [b0, b1, b2, b3, b4, b5] = breaks;
  const pairs: readonly (readonly [number, number])[] = [
    [b0, b1],
    [b1, b2],
    [b2, b3],
    [b3, b4],
    [b4, b5],
  ];
  return INDEX_BOUNDS.map(([iLow, iHigh], idx) => {
    const [cLow, cHigh] = pairs[idx] ?? [0, b5];
    return { cLow, cHigh, iLow, iHigh };
  });
}

function buildSpec(
  key: PollutantKey,
  label: string,
  unit: 'µg/m³' | 'mg/m³',
  period: '24h' | '8h',
  breaks: readonly [number, number, number, number, number, number],
  severeCeiling: number,
): PollutantCpcbSpec {
  const is24h = period === '24h';
  const severeStart = breaks[5];
  return {
    key,
    label,
    unit,
    averagingPeriod: period,
    expectedHourlyReadings: is24h ? 24 : 8,
    minimumHourlyReadings: is24h ? 16 : 6,
    boundedSegments: buildSegments(breaks),
    severeThresholdExclusive: severeStart,
    severeNominalCeiling: severeCeiling,
    severeSlopeIndexPerUnit: 99 / (severeCeiling - severeStart),
  };
}

/** Official Indian CPCB National Air Quality Index (NAQI) breakpoint tables (2014). */
export const POLLUTANT_SPECS: Readonly<Record<PollutantKey, PollutantCpcbSpec>> = {
  pm25: buildSpec('pm25', 'PM2.5', 'µg/m³', '24h', [0, 30, 60, 90, 120, 250], 380),
  pm10: buildSpec('pm10', 'PM10', 'µg/m³', '24h', [0, 50, 100, 250, 350, 430], 510),
  no2: buildSpec('no2', 'NO₂', 'µg/m³', '24h', [0, 40, 80, 180, 280, 400], 520),
  so2: buildSpec('so2', 'SO₂', 'µg/m³', '24h', [0, 40, 80, 380, 800, 1600], 2400),
  co: buildSpec('co', 'CO', 'mg/m³', '8h', [0, 1.0, 2.0, 10.0, 17.0, 34.0], 51.0),
  o3: buildSpec('o3', 'O₃', 'µg/m³', '8h', [0, 50, 100, 168, 208, 748], 1288),
};

/** Official CPCB health impact guidance per AQI category. */
export const CPCB_HEALTH_ADVISORIES: Readonly<Record<CpcbCategory, string>> = {
  Good: 'Minimal health impact under standard CPCB bands.',
  Satisfactory: 'Minor breathing discomfort possible for sensitive people.',
  Moderate:
    'Breathing discomfort possible for people with lung or heart conditions, children, and older adults.',
  Poor: 'Breathing discomfort possible for most people on prolonged exposure.',
  'Very Poor': 'Respiratory illness risk on prolonged exposure; limit outdoor exertion.',
  Severe:
    'Health impacts affect healthy people and seriously impact those with existing respiratory or cardiovascular disease.',
  'Insufficient Data':
    'Insufficient valid pollutant data to compute CPCB AQI (requires ≥3 pollutants including PM2.5 or PM10).',
};
