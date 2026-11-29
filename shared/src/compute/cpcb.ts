import type { CpcbCategory, PollutantKey } from '../types';
import {
  CPCB_HEALTH_ADVISORIES,
  CPCB_INDEX_BANDS,
  POLLUTANT_SPECS,
} from './cpcbBreakpoints';

/** Detailed CPCB sub-index calculation output including severe-range ceiling indicator. */
export interface DetailedSubIndexResult {
  readonly subIndex: number;
  readonly category: Exclude<CpcbCategory, 'Insufficient Data'>;
  readonly exceedsSevereScaleCeiling: boolean;
}

/** Trailing window average and CPCB coverage-rule evaluation for a single pollutant. */
export interface RollingAverageEvaluation {
  readonly average: number | null;
  readonly validCount: number;
  readonly expectedCount: number;
  readonly minimumRequired: number;
  readonly meetsCoverageRule: boolean;
}

/** Maps a numeric Indian CPCB AQI value (0–500) to its official NAQI category band. */
export function categoryFromCpcbAqi(
  aqi: number,
): Exclude<CpcbCategory, 'Insufficient Data'> {
  if (aqi <= CPCB_INDEX_BANDS.GOOD_MAX) return 'Good';
  if (aqi <= CPCB_INDEX_BANDS.SATISFACTORY_MAX) return 'Satisfactory';
  if (aqi <= CPCB_INDEX_BANDS.MODERATE_MAX) return 'Moderate';
  if (aqi <= CPCB_INDEX_BANDS.POOR_MAX) return 'Poor';
  if (aqi <= CPCB_INDEX_BANDS.VERY_POOR_MAX) return 'Very Poor';
  return 'Severe';
}

/** Returns the official CPCB health impact guidance for a given NAQI category. */
export function healthAdvisoryForCpcbCategory(category: CpcbCategory): string {
  return CPCB_HEALTH_ADVISORIES[category];
}

function computeSevereSubIndex(
  concentration: number,
  thresholdExclusive: number,
  nominalCeiling: number,
  slopePerUnit: number,
): DetailedSubIndexResult {
  const raw =
    CPCB_INDEX_BANDS.SEVERE_MIN + (concentration - thresholdExclusive) * slopePerUnit;
  return {
    subIndex: Math.min(CPCB_INDEX_BANDS.SEVERE_CEILING, Math.round(raw)),
    category: 'Severe',
    exceedsSevereScaleCeiling: concentration > nominalCeiling,
  };
}

function interpolateSegment(
  concentration: number,
  cLow: number,
  cHigh: number,
  iLow: number,
  iHigh: number,
): DetailedSubIndexResult {
  const subIndex = Math.round(
    ((iHigh - iLow) / (cHigh - cLow)) * (concentration - cLow) + iLow,
  );
  return {
    subIndex,
    category: categoryFromCpcbAqi(subIndex),
    exceedsSevereScaleCeiling: false,
  };
}

/** Computes an Indian CPCB NAQI pollutant sub-index via linear interpolation over the 5 breakpoints. */
export function computeCpcbSubIndexDetailed(
  key: PollutantKey,
  concentration: number | null | undefined,
): DetailedSubIndexResult | null {
  if (
    concentration === null ||
    concentration === undefined ||
    !Number.isFinite(concentration) ||
    concentration < 0
  ) {
    return null;
  }
  const spec = POLLUTANT_SPECS[key];
  const seg = spec.boundedSegments.find(
    (s) => concentration >= s.cLow && concentration <= s.cHigh,
  );
  if (seg) {
    return interpolateSegment(concentration, seg.cLow, seg.cHigh, seg.iLow, seg.iHigh);
  }
  return computeSevereSubIndex(
    concentration,
    spec.severeThresholdExclusive,
    spec.severeNominalCeiling,
    spec.severeSlopeIndexPerUnit,
  );
}

/** Returns only the numeric CPCB sub-index (0–500) for a pollutant concentration, or null. */
export function computeCpcbSubIndex(
  key: PollutantKey,
  concentration: number | null | undefined,
): number | null {
  return computeCpcbSubIndexDetailed(key, concentration)?.subIndex ?? null;
}

/** Evaluates the trailing CPCB averaging window (24h or 8h) enforcing 16/24h and 6/8h coverage. */
export function computeAveragedConcentration(
  key: PollutantKey,
  hourlyValues: readonly (number | null | undefined)[],
): RollingAverageEvaluation {
  const {
    expectedHourlyReadings: expectedCount,
    minimumHourlyReadings: minimumRequired,
  } = POLLUTANT_SPECS[key];
  let [sum, validCount] = [0, 0];
  for (const raw of hourlyValues.slice(-expectedCount)) {
    if (typeof raw === 'number' && Number.isFinite(raw) && raw >= 0) {
      sum += raw;
      validCount += 1;
    }
  }
  const meetsCoverageRule = validCount >= minimumRequired;
  const precision = key === 'co' ? 100 : 10;
  return {
    average: meetsCoverageRule
      ? Math.round((sum / validCount) * precision) / precision
      : null,
    validCount,
    expectedCount,
    minimumRequired,
    meetsCoverageRule,
  };
}
