import { z } from 'zod';

const [str, bool, num] = [z.string(), z.boolean(), z.number()];
const [numNull, nnInt] = [num.nullable(), num.int().nonnegative()];
const B = ['Good', 'Satisfactory', 'Moderate', 'Poor', 'Very Poor', 'Severe'] as const;

/** Supported Indian CPCB NAQI pollutant identifiers. */
export const PollutantKeySchema = z.enum(['pm25', 'pm10', 'no2', 'so2', 'co', 'o3']);
/** Provenance classification of an air-quality observation or snapshot. */
export const DataSourceKindSchema = z.enum([
  'openaq-station',
  'openmeteo-model',
  'blended-station-model',
]);
/** Regulatory versus indicative CPCB classification basis. */
export const AqiClassificationBasisSchema = z.enum([
  'official-cpcb-measured',
  'indicative-modelled-estimate',
  'insufficient-data',
]);
/** Temporal averaging basis of an individual pollutant measurement. */
export const ObservationBasisSchema = z.enum([
  '24h-verified-average',
  '8h-verified-average',
  '1h-verified-average',
  'rolling-model-average',
  'hourly-model-point',
  'instantaneous-snapshot',
]);
/** Official six-tier Indian CPCB NAQI categories plus Insufficient Data. */
export const CpcbCategorySchema = z.enum([...B, 'Insufficient Data']);
/** Geographic coordinates and display metadata for a city. */
export const LocationPointSchema = z.object({
  id: str.trim().min(1).max(80),
  name: str.trim().min(1).max(100),
  region: str.trim().max(100),
  country: str.trim().max(80),
  lat: num.finite().min(-90).max(90),
  lon: num.finite().min(-180).max(180),
  timezone: str.trim().max(64).optional(),
});
const baseFields = {
  key: PollutantKeySchema,
  label: str,
  unit: z.enum(['µg/m³', 'mg/m³']),
  cpcbRequiredAveragingPeriod: z.enum(['24h', '8h', '1h']),
  observationBasis: ObservationBasisSchema,
  meetsCoverageRule: bool,
  source: DataSourceKindSchema,
};
/** Single pollutant concentration with provenance metadata. */
export const PollutantConcentrationSchema = z.object({
  ...baseFields,
  value: numNull,
  observationCount: nnInt.optional(),
  expectedObservationCount: num.int().positive().optional(),
  isStale: bool.optional(),
  stationName: str.optional(),
  measuredAt: str.optional(),
});
/** Computed CPCB NAQI sub-index (0–500) for a single pollutant. */
export const PollutantSubIndexSchema = z.object({
  ...baseFields,
  concentration: num,
  subIndex: num,
  category: z.enum(B),
  exceedsSevereScaleCeiling: bool,
});
/** Composite Indian CPCB NAQI evaluation with methodology disclosures. */
export const CpcbAqiResultSchema = z.object({
  aqi: numNull,
  category: CpcbCategorySchema,
  classificationBasis: AqiClassificationBasisSchema,
  classificationLabel: str,
  dominantPollutant: PollutantKeySchema.nullable(),
  dominantLabel: str.nullable(),
  subIndices: z.array(PollutantSubIndexSchema),
  meetsCpcbMinimumRule: bool,
  meetsOfficialObservationCoverage: bool,
  availableCount: nnInt,
  hasParticulateMatter: bool,
  severeScaleNote: str.nullable(),
  methodologyNote: str,
  healthAdvisory: str,
});
/** Single hourly forecast record with pollutant concentrations and weather. */
export const HourlyAirQualityPointSchema = z.object({
  timeIso: str,
  hourLabel: str,
  pm25: numNull,
  pm10: numNull,
  no2: numNull,
  o3: numNull,
  so2: numNull,
  coUgM3: numNull,
  estimatedAqi: numNull,
  dominantPollutant: PollutantKeySchema.nullable(),
  category: CpcbCategorySchema,
  temperatureC: numNull,
  humidityPct: numNull,
  windSpeedKmh: numNull,
});
/** Current surface meteorological context. */
export const WeatherContextSchema = z.object({
  temperatureC: numNull,
  humidityPct: numNull,
  windSpeedKmh: numNull,
  apparentTempC: numNull,
});
/** Nearby ground station metadata attached when OpenAQ v3 responds. */
export const StationDetailsSchema = z.object({
  provider: str,
  stationName: str,
  distanceKm: numNull,
  lastUpdatedIso: str.nullable(),
  isStale: bool,
});
/** Complete air-quality and weather snapshot returned by GET /api/air-quality. */
export const AirQualitySnapshotSchema = z.object({
  location: LocationPointSchema,
  fetchedAtIso: str,
  primarySource: DataSourceKindSchema,
  sourceLabel: str,
  sourceLimitations: z.array(str),
  staleDataWarnings: z.array(str),
  stationDetails: StationDetailsSchema.nullable(),
  currentPollutants: z.array(PollutantConcentrationSchema),
  cpcb: CpcbAqiResultSchema,
  weather: WeatherContextSchema,
  hourlyForecast: z.array(HourlyAirQualityPointSchema),
  cacheStatus: z.enum(['hit', 'miss']),
});
