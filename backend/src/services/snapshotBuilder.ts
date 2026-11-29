import {
  computeCpcbAqi,
  type AirQualitySnapshot,
  type LocationPoint,
} from '@vayu/shared';
import { roundToOne } from '../providers/httpClient';
import type {
  OpenAqStationReading,
  OpenMeteoAirResponse,
  OpenMeteoWeatherResponse,
} from '../providers/types';
import { systemClock, type Clock } from '../utils/clock';
import { buildHourlyForecastSeries } from './hourlyForecastBuilder';
import {
  buildAllPollutantRecords,
  resolveSnapshotSource,
} from './pollutantRecordBuilder';

const ISO_HOUR_PREFIX_LEN = 13;
const DEFAULT_TIMEZONE = 'UTC';

/** Parameters supplied to `assembleAirQualitySnapshot`. */
export interface AssembleSnapshotParams {
  readonly location: LocationPoint;
  readonly airParsed: OpenMeteoAirResponse;
  readonly weatherParsed: OpenMeteoWeatherResponse | null;
  readonly openAqStation: OpenAqStationReading | null;
  readonly fetchedAtIso?: string;
  readonly clock?: Clock;
}

function buildSourceLimitations(usableOpenAq: OpenAqStationReading | null): string[] {
  const list = [
    'Open-Meteo global atmospheric forecasts use CAMS (~40–45 km grid resolution) and reflect regional air-mass concentrations rather than hyper-local curbside spikes.',
    'Indian CPCB NAQI officially requires verified ground-station averages (24h with ≥16 hourly readings for PM2.5/PM10/NO₂/SO₂; 8h with ≥6 hourly readings for CO/O₃). Modelled rolling averages and single snapshots are explicitly classified as indicative CPCB-breakpoint estimates.',
  ];
  if (usableOpenAq === null) {
    list.push(
      'No fresh OpenAQ v3 ground sensor reading was available for this location; pollutant concentrations reflect modelled regional estimates.',
    );
  }
  return list;
}

function resolveStationState(openAqStation: OpenAqStationReading | null) {
  const usableOpenAq =
    openAqStation !== null && !openAqStation.isStale ? openAqStation : null;
  const staleDataWarnings =
    openAqStation !== null && openAqStation.isStale
      ? [
          `Nearest OpenAQ station (${openAqStation.stationName}) last reported over 6 hours ago (${openAqStation.lastUpdatedIso ?? 'unknown time'}) and was excluded from current AQI calculation.`,
        ]
      : [];
  const stationDetails = openAqStation
    ? {
        provider: 'OpenAQ v3',
        stationName: openAqStation.stationName,
        distanceKm: openAqStation.distanceKm,
        lastUpdatedIso: openAqStation.lastUpdatedIso,
        isStale: openAqStation.isStale,
      }
    : null;
  return { usableOpenAq, staleDataWarnings, stationDetails };
}

function mapWeather(weatherParsed: OpenMeteoWeatherResponse | null) {
  const curW = weatherParsed?.current;
  return {
    temperatureC: roundToOne(curW?.temperature_2m),
    humidityPct: roundToOne(curW?.relative_humidity_2m),
    windSpeedKmh: roundToOne(curW?.wind_speed_10m),
    apparentTempC: roundToOne(curW?.apparent_temperature),
  };
}

function resolveHourAnchor(airParsed: AssembleSnapshotParams['airParsed'], clock: Clock) {
  const times = airParsed.hourly.time;
  const measuredAt = airParsed.current?.time ?? times[0] ?? clock.nowIso();
  const prefix = measuredAt.slice(0, ISO_HOUR_PREFIX_LEN);
  const idx = Math.max(
    0,
    times.findIndex((t) => t.startsWith(prefix)),
  );
  return { measuredAt, idx };
}

/** Transforms Open-Meteo and optional OpenAQ payloads into a CPCB-grounded snapshot. */
export function assembleAirQualitySnapshot(
  p: AssembleSnapshotParams,
): AirQualitySnapshot {
  const clock = p.clock ?? systemClock;
  const { measuredAt, idx } = resolveHourAnchor(p.airParsed, clock);
  const st = resolveStationState(p.openAqStation);
  const currentPollutants = buildAllPollutantRecords(
    p.airParsed,
    st.usableOpenAq,
    idx,
    measuredAt,
  );
  const timezone = p.airParsed.timezone ?? p.location.timezone ?? DEFAULT_TIMEZONE;
  return {
    location: { ...p.location, timezone },
    fetchedAtIso: p.fetchedAtIso ?? clock.nowIso(),
    ...resolveSnapshotSource(currentPollutants),
    sourceLimitations: buildSourceLimitations(st.usableOpenAq),
    staleDataWarnings: st.staleDataWarnings,
    stationDetails: st.stationDetails,
    currentPollutants,
    cpcb: computeCpcbAqi(currentPollutants),
    weather: mapWeather(p.weatherParsed),
    hourlyForecast: buildHourlyForecastSeries(p.airParsed, p.weatherParsed, idx),
    cacheStatus: 'miss',
  };
}
