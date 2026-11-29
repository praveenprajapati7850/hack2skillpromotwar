import {
  buildPollutantMeasurement,
  categoryFromCpcbAqi,
  computeCpcbAqi,
  TIME_CONSTANTS,
  type HourlyAirQualityPoint,
  type PollutantKey,
} from '@vayu/shared';
import { convertCoUgToMg, roundToOne } from '../providers/httpClient';
import type { OpenMeteoAirResponse, OpenMeteoWeatherResponse } from '../providers/types';

interface IndexedWeatherPoint {
  readonly temp: number | null;
  readonly humidity: number | null;
  readonly wind: number | null;
}

/** Formats an ISO-8601 local timestamp into a 12-hour clock label such as 9:00 AM. */
export function formatHourLabel(isoString: string): string {
  const match = /T(\d{2}):(\d{2})/.exec(isoString);
  if (!match) return isoString;
  const hour24 = Number(match[1]);
  const suffix = hour24 >= 12 ? 'PM' : 'AM';
  const hour12 = hour24 % 12 === 0 ? 12 : hour24 % 12;
  return `${hour12}:00 ${suffix}`;
}

function buildWeatherIndex(
  weatherParsed: OpenMeteoWeatherResponse | null,
): Map<string, IndexedWeatherPoint> {
  // Map indexes weather by ISO timestamp so joining with air forecast avoids O(n^2) scans.
  const map = new Map<string, IndexedWeatherPoint>();
  const h = weatherParsed?.hourly;
  if (!h) return map;
  for (let i = 0; i < h.time.length; i++) {
    const t = h.time[i];
    if (t) {
      map.set(t, {
        temp: roundToOne(h.temperature_2m?.[i]),
        humidity: roundToOne(h.relative_humidity_2m?.[i]),
        wind: roundToOne(h.wind_speed_10m?.[i]),
      });
    }
  }
  return map;
}

function extractHourPollutants(h: OpenMeteoAirResponse['hourly'], i: number) {
  return {
    pm25: roundToOne(h.pm2_5?.[i]),
    pm10: roundToOne(h.pm10?.[i]),
    no2: roundToOne(h.nitrogen_dioxide?.[i]),
    so2: roundToOne(h.sulphur_dioxide?.[i]),
    o3: roundToOne(h.ozone?.[i]),
    coUgM3: roundToOne(h.carbon_monoxide?.[i]),
  };
}

function computeHourAqi(p: ReturnType<typeof extractHourPollutants>, timeIso: string) {
  const pairs: readonly [PollutantKey, number | null][] = [
    ['pm25', p.pm25],
    ['pm10', p.pm10],
    ['no2', p.no2],
    ['so2', p.so2],
    ['co', convertCoUgToMg(p.coUgM3)],
    ['o3', p.o3],
  ];
  const opts = {
    observationBasis: 'hourly-model-point',
    meetsCoverageRule: false,
    measuredAt: timeIso,
  } as const;
  return computeCpcbAqi(
    pairs.map(([k, v]) => buildPollutantMeasurement(k, v, 'openmeteo-model', opts)),
    { enforceMinimumPollutantRule: false },
  );
}

function buildForecastPoint(
  h: OpenMeteoAirResponse['hourly'],
  i: number,
  timeIso: string,
  w: IndexedWeatherPoint | undefined,
): HourlyAirQualityPoint {
  const p = extractHourPollutants(h, i);
  const cpcb = computeHourAqi(p, timeIso);
  return {
    timeIso,
    hourLabel: formatHourLabel(timeIso),
    ...p,
    estimatedAqi: cpcb.aqi,
    dominantPollutant: cpcb.dominantPollutant,
    category: cpcb.aqi !== null ? categoryFromCpcbAqi(cpcb.aqi) : 'Insufficient Data',
    temperatureC: w?.temp ?? null,
    humidityPct: w?.humidity ?? null,
    windSpeedKmh: w?.wind ?? null,
  };
}

/** Projects 24 hours of Open-Meteo pollutant and weather arrays into forecast points. */
export function buildHourlyForecastSeries(
  airParsed: OpenMeteoAirResponse,
  weatherParsed: OpenMeteoWeatherResponse | null,
  currentIdx: number,
): HourlyAirQualityPoint[] {
  const weatherByTime = buildWeatherIndex(weatherParsed);
  const sliceEnd = Math.min(
    airParsed.hourly.time.length,
    currentIdx + TIME_CONSTANTS.FORECAST_HORIZON_HOURS,
  );
  const out: HourlyAirQualityPoint[] = [];
  for (let i = currentIdx; i < sliceEnd; i++) {
    const timeIso = airParsed.hourly.time[i];
    if (timeIso) {
      out.push(
        buildForecastPoint(airParsed.hourly, i, timeIso, weatherByTime.get(timeIso)),
      );
    }
  }
  return out;
}
