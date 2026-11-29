import type {
  DataSourceKind,
  ObservationBasis,
  PollutantConcentration,
  PollutantKey,
} from '../types';
import { POLLUTANT_SPECS } from './cpcbBreakpoints';

/** Options controlling provenance metadata on a constructed pollutant observation. */
export interface BuildPollutantOptions {
  readonly observationBasis?: ObservationBasis;
  readonly observationCount?: number;
  readonly meetsCoverageRule?: boolean;
  readonly isStale?: boolean;
  readonly stationName?: string;
  readonly measuredAt?: string;
}

/** Observation bases accepted as verified official CPCB temporal averages. */
export const OFFICIAL_CPCB_BASES: ReadonlySet<ObservationBasis> = new Set([
  '24h-verified-average',
  '8h-verified-average',
  '1h-verified-average',
]);

function pickOptionalMeta(
  options: BuildPollutantOptions,
): Partial<PollutantConcentration> {
  return {
    ...(options.observationCount !== undefined
      ? { observationCount: options.observationCount }
      : {}),
    ...(options.isStale !== undefined ? { isStale: options.isStale } : {}),
    ...(options.stationName !== undefined ? { stationName: options.stationName } : {}),
    ...(options.measuredAt !== undefined ? { measuredAt: options.measuredAt } : {}),
  };
}

/** Constructs a typed pollutant observation with canonical CPCB units and coverage provenance. */
export function buildPollutantMeasurement(
  key: PollutantKey,
  value: number | null,
  source: DataSourceKind,
  options: BuildPollutantOptions = {},
): PollutantConcentration {
  const spec = POLLUTANT_SPECS[key];
  const observationBasis: ObservationBasis =
    options.observationBasis ??
    (source === 'openaq-station' ? 'instantaneous-snapshot' : 'hourly-model-point');
  const count = options.observationCount ?? spec.expectedHourlyReadings;
  const meetsCoverageRule =
    options.meetsCoverageRule ??
    (OFFICIAL_CPCB_BASES.has(observationBasis) && count >= spec.minimumHourlyReadings);
  return {
    key,
    label: spec.label,
    unit: spec.unit,
    value: value !== null && Number.isFinite(value) && value >= 0 ? value : null,
    cpcbRequiredAveragingPeriod: spec.averagingPeriod,
    observationBasis,
    expectedObservationCount: spec.expectedHourlyReadings,
    meetsCoverageRule,
    source,
    ...pickOptionalMeta(options),
  };
}

/** Extracts a fresh, finite ambient PM2.5 reading from a pollutant list, or null if missing. */
export function extractValidAmbientPm25(
  pollutants: readonly PollutantConcentration[],
): number | null {
  const pm25 = pollutants.find((p) => p.key === 'pm25');
  return pm25 &&
    pm25.isStale !== true &&
    pm25.value !== null &&
    Number.isFinite(pm25.value)
    ? pm25.value
    : null;
}
