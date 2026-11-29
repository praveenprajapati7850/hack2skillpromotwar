import type {
  AirQualitySnapshot,
  HourlyAirQualityPoint,
  LocationPoint,
  PollutantKey,
} from '@vayu/shared';

export { buildRoutineResponse } from './routineBuilder';

const DEFAULT_START_ISO = '2026-11-28T06:00:00.000Z';
const DEFAULT_LOCATION: LocationPoint = {
  id: 'delhi',
  name: 'New Delhi',
  region: 'Delhi NCR',
  country: 'India',
  lat: 28.6139,
  lon: 77.209,
  timezone: 'Asia/Kolkata',
};
const DEFAULT_WEATHER: AirQualitySnapshot['weather'] = {
  temperatureC: 19,
  humidityPct: 68,
  windSpeedKmh: 5,
  apparentTempC: 18,
};
type SampleEntry = readonly [
  PollutantKey,
  string,
  number,
  number,
  AirQualitySnapshot['cpcb']['subIndices'][number]['category'],
];
const SAMPLE_ITEMS: readonly SampleEntry[] = [
  ['pm25', 'PM2.5', 140, 315, 'Very Poor'],
  ['pm10', 'PM10', 210, 173, 'Moderate'],
  ['no2', 'NO₂', 42, 53, 'Satisfactory'],
];
const BASE_META: Pick<
  AirQualitySnapshot['currentPollutants'][number],
  | 'unit'
  | 'cpcbRequiredAveragingPeriod'
  | 'observationBasis'
  | 'meetsCoverageRule'
  | 'source'
> = {
  unit: 'µg/m³',
  cpcbRequiredAveragingPeriod: '24h',
  observationBasis: 'rolling-model-average',
  meetsCoverageRule: true,
  source: 'openmeteo-model',
};

function createHourlyPoint(startMs: number, idx: number): HourlyAirQualityPoint {
  const hour = (6 + idx) % 24;
  const isCleanWindow = idx >= 8 && idx <= 11;
  const pm25 = isCleanWindow ? 58 : 140 + (idx % 4) * 15;
  const estimatedAqi = isCleanWindow ? 96 : 315 + (idx % 4) * 12;
  return {
    timeIso: new Date(startMs + idx * 3_600_000).toISOString(),
    hourLabel: `${String(hour).padStart(2, '0')}:00`,
    pm25,
    pm10: pm25 + 60,
    no2: 38,
    so2: 14,
    o3: 48,
    coUgM3: 1_200,
    estimatedAqi,
    dominantPollutant: 'pm25',
    category: estimatedAqi <= 100 ? 'Satisfactory' : 'Very Poor',
    windSpeedKmh: isCleanWindow ? 14 : 4,
    temperatureC: 16 + (idx % 10),
    humidityPct: 62,
  };
}

function buildHourlyForecast(
  count = 24,
  startIso = DEFAULT_START_ISO,
): HourlyAirQualityPoint[] {
  const startMs = Date.parse(startIso);
  return Array.from({ length: count }, (_, idx) => createHourlyPoint(startMs, idx));
}

function buildSubIndices(): AirQualitySnapshot['cpcb']['subIndices'] {
  return SAMPLE_ITEMS.map(([key, label, concentration, subIndex, category]) =>
    Object.assign(
      { key, label, concentration, subIndex, category, exceedsSevereScaleCeiling: false },
      BASE_META,
    ),
  );
}

function buildPollutants(measuredAt: string): AirQualitySnapshot['currentPollutants'] {
  return SAMPLE_ITEMS.map(([key, label, value]) =>
    Object.assign(
      {
        key,
        label,
        value,
        observationCount: 24,
        expectedObservationCount: 24,
        measuredAt,
        isStale: false,
      },
      BASE_META,
    ),
  );
}

const DEFAULT_CPCB: AirQualitySnapshot['cpcb'] = {
  aqi: 315,
  category: 'Very Poor',
  classificationBasis: 'indicative-modelled-estimate',
  classificationLabel: 'Indicative CPCB-Breakpoint Estimate (Modelled)',
  dominantPollutant: 'pm25',
  dominantLabel: 'PM2.5',
  subIndices: buildSubIndices(),
  meetsCpcbMinimumRule: true,
  meetsOfficialObservationCoverage: false,
  availableCount: 3,
  hasParticulateMatter: true,
  severeScaleNote: null,
  methodologyNote: 'Computed via Indian CPCB breakpoints over modelled series.',
  healthAdvisory: 'Respiratory illness on prolonged exposure.',
};

/** Creates a deterministic `AirQualitySnapshot` test fixture with optional overrides. */
export function buildAirQualitySnapshot(
  overrides: Partial<AirQualitySnapshot> = {},
): AirQualitySnapshot {
  const fetchedAtIso = overrides.fetchedAtIso ?? DEFAULT_START_ISO;
  return {
    location: overrides.location ?? DEFAULT_LOCATION,
    fetchedAtIso,
    cacheStatus: 'miss',
    primarySource: 'openmeteo-model',
    sourceLabel: 'Open-Meteo CAMS Atmospheric Model',
    sourceLimitations: ['Grid-modelled concentration (~11 km resolution).'],
    staleDataWarnings: [],
    cpcb: DEFAULT_CPCB,
    currentPollutants: buildPollutants(fetchedAtIso),
    weather: DEFAULT_WEATHER,
    hourlyForecast: buildHourlyForecast(),
    stationDetails: null,
    ...overrides,
  };
}
