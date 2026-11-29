import type { CpcbAqiResult, PollutantConcentration, PollutantSubIndex } from '../types';
import { computeCpcbSubIndexDetailed, healthAdvisoryForCpcbCategory } from './cpcb';
import { CPCB_MIN_POLLUTANTS_REQUIRED } from './cpcbBreakpoints';
import {
  buildPollutantMeasurement,
  OFFICIAL_CPCB_BASES,
  type BuildPollutantOptions,
} from './cpcbMeasurement';

export { buildPollutantMeasurement, type BuildPollutantOptions };

function toSubIndexEntry(m: PollutantConcentration): PollutantSubIndex | null {
  if (m.value === null) return null;
  const d = computeCpcbSubIndexDetailed(m.key, m.value);
  return d ? { ...m, concentration: m.value, ...d } : null;
}

function collectSubIndices(
  measurements: readonly PollutantConcentration[],
  ignoreStale: boolean,
) {
  const subIndices: PollutantSubIndex[] = [];
  let dominant: PollutantSubIndex | null = null;
  let [hasPm, exceedsSevere] = [false, false];
  for (const m of measurements) {
    if (ignoreStale && m.isStale === true) continue;
    const entry = toSubIndexEntry(m);
    if (!entry) continue;
    subIndices.push(entry);
    if (entry.key === 'pm25' || entry.key === 'pm10') hasPm = true;
    if (entry.exceedsSevereScaleCeiling) exceedsSevere = true;
    if (!dominant || entry.subIndex > dominant.subIndex) dominant = entry;
  }
  return { subIndices, dominant, hasPm, exceedsSevere };
}

function insufficientCpcbResult(
  subIndices: PollutantSubIndex[],
  meetsRule: boolean,
  hasPm: boolean,
): CpcbAqiResult {
  return {
    aqi: null,
    category: 'Insufficient Data',
    classificationBasis: 'insufficient-data',
    classificationLabel: 'Insufficient Data for CPCB AQI',
    dominantPollutant: null,
    dominantLabel: null,
    subIndices,
    meetsCpcbMinimumRule: meetsRule,
    meetsOfficialObservationCoverage: false,
    availableCount: subIndices.length,
    hasParticulateMatter: hasPm,
    severeScaleNote: null,
    methodologyNote:
      'Indian CPCB NAQI requires at least 3 pollutants (including PM2.5 or PM10) with valid concentrations.',
    healthAdvisory: healthAdvisoryForCpcbCategory('Insufficient Data'),
  };
}

const SEVERE_NOTE =
  'Pollutant exceeds the nominal CPCB 500 Severe ceiling; index is capped at 500 while concentration remains above Severe threshold.';
const OFFICIAL_NOTE =
  'Computed per Indian CPCB NAQI methodology from verified ground-station pollutant averages meeting CPCB coverage rules.';
const INDICATIVE_NOTE =
  'Indicative estimate applying official Indian CPCB NAQI breakpoints to modelled forecast or instantaneous snapshot observations.';

function isOfficialVerifiedList(subIndices: readonly PollutantSubIndex[]): boolean {
  return subIndices.every(
    (i) =>
      i.source === 'openaq-station' &&
      OFFICIAL_CPCB_BASES.has(i.observationBasis) &&
      i.meetsCoverageRule,
  );
}

function buildCompositeResult(
  subIndices: PollutantSubIndex[],
  dominant: PollutantSubIndex,
  meetsRule: boolean,
  hasPm: boolean,
  exceedsSevere: boolean,
): CpcbAqiResult {
  const isOfficial = meetsRule && isOfficialVerifiedList(subIndices);
  return {
    aqi: dominant.subIndex,
    category: dominant.category,
    classificationBasis: isOfficial
      ? 'official-cpcb-measured'
      : 'indicative-modelled-estimate',
    classificationLabel: isOfficial
      ? 'Official CPCB Measured AQI'
      : 'Indicative CPCB-Breakpoint Estimate',
    dominantPollutant: dominant.key,
    dominantLabel: dominant.label,
    subIndices,
    meetsCpcbMinimumRule: meetsRule,
    meetsOfficialObservationCoverage: isOfficial,
    availableCount: subIndices.length,
    hasParticulateMatter: hasPm,
    severeScaleNote: exceedsSevere ? SEVERE_NOTE : null,
    methodologyNote: isOfficial ? OFFICIAL_NOTE : INDICATIVE_NOTE,
    healthAdvisory: healthAdvisoryForCpcbCategory(dominant.category),
  };
}

/** Computes composite Indian CPCB NAQI across pollutants and classifies official versus indicative basis. */
export function computeCpcbAqi(
  measurements: readonly PollutantConcentration[],
  options: {
    readonly enforceMinimumPollutantRule?: boolean;
    readonly ignoreStale?: boolean;
  } = {},
): CpcbAqiResult {
  const { subIndices, dominant, hasPm, exceedsSevere } = collectSubIndices(
    measurements,
    options.ignoreStale ?? true,
  );
  const meetsRule = subIndices.length >= CPCB_MIN_POLLUTANTS_REQUIRED && hasPm;
  if (!dominant || ((options.enforceMinimumPollutantRule ?? true) && !meetsRule)) {
    return insufficientCpcbResult(subIndices, meetsRule, hasPm);
  }
  return buildCompositeResult(subIndices, dominant, meetsRule, hasPm, exceedsSevere);
}
