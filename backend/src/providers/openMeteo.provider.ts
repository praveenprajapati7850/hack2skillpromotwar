import type { LocationPoint } from '@vayu/shared';
import { buildQueryUrl, fetchWithTimeout, PROVIDER_TIMEOUTS_MS } from './httpClient';
import {
  OpenMeteoAirResponseSchema,
  OpenMeteoGeocodeSchema,
  OpenMeteoWeatherResponseSchema,
} from './openMeteoSchemas';
import type {
  AirQualityProvider,
  GeocodingProvider,
  OpenMeteoAirResponse,
  OpenMeteoWeatherResponse,
} from './types';

export {
  OpenMeteoAirResponseSchema,
  OpenMeteoGeocodeSchema,
  OpenMeteoWeatherResponseSchema,
};

const AIR_FIELDS = 'pm10,pm2_5,carbon_monoxide,nitrogen_dioxide,sulphur_dioxide,ozone';

async function searchOpenMeteoLocations(
  cleanQuery: string,
  fetchFn: typeof fetch,
): Promise<LocationPoint[]> {
  const url = buildQueryUrl('https://geocoding-api.open-meteo.com/v1/search', {
    name: cleanQuery,
    count: '8',
    language: 'en',
    format: 'json',
  });
  const res = await fetchWithTimeout(
    url,
    PROVIDER_TIMEOUTS_MS.GEOCODING,
    undefined,
    fetchFn,
  );
  if (!res.ok) throw new Error(`Geocoding provider returned HTTP ${res.status}`);
  const parsed = OpenMeteoGeocodeSchema.parse(await res.json());
  return (parsed.results ?? []).map((i) => ({
    id: `om-${i.id}`,
    name: i.name,
    region: i.admin1 ?? '',
    country: i.country ?? '',
    lat: i.latitude,
    lon: i.longitude,
    timezone: i.timezone ?? 'auto',
  }));
}

function buildOpenMeteoUrls(lat: number, lon: number) {
  const common = {
    latitude: String(lat),
    longitude: String(lon),
    past_days: '1',
    forecast_days: '2',
    timezone: 'auto',
  };
  return {
    airUrl: buildQueryUrl('https://air-quality-api.open-meteo.com/v1/air-quality', {
      ...common,
      current: AIR_FIELDS,
      hourly: AIR_FIELDS,
    }),
    weatherUrl: buildQueryUrl('https://api.open-meteo.com/v1/forecast', {
      ...common,
      current: 'temperature_2m,relative_humidity_2m,apparent_temperature,wind_speed_10m',
      hourly: 'temperature_2m,relative_humidity_2m,wind_speed_10m',
    }),
  };
}

async function fetchOpenMeteoAirAndWeather(
  lat: number,
  lon: number,
  fetchFn: typeof fetch,
): Promise<{
  airParsed: OpenMeteoAirResponse;
  weatherParsed: OpenMeteoWeatherResponse | null;
}> {
  const { airUrl, weatherUrl } = buildOpenMeteoUrls(lat, lon);
  const t = PROVIDER_TIMEOUTS_MS.AIR_AND_WEATHER;
  const [airRes, weatherRes] = await Promise.all([
    fetchWithTimeout(airUrl, t, undefined, fetchFn),
    fetchWithTimeout(weatherUrl, t, undefined, fetchFn).catch(() => null),
  ]);
  if (!airRes.ok)
    throw new Error(`Upstream air-quality service error (HTTP ${airRes.status})`);
  const airParsed = OpenMeteoAirResponseSchema.parse(await airRes.json());
  const weatherCheck = weatherRes?.ok
    ? OpenMeteoWeatherResponseSchema.safeParse(await weatherRes.json())
    : null;
  return { airParsed, weatherParsed: weatherCheck?.success ? weatherCheck.data : null };
}

/** Creates an Open-Meteo provider for air quality, surface meteorology, and geocoding. */
export function createOpenMeteoProvider(
  fetchFn: typeof fetch = fetch,
): AirQualityProvider & GeocodingProvider {
  return {
    searchLocations: (q) => searchOpenMeteoLocations(q, fetchFn),
    fetchAirAndWeather: (lat, lon) => fetchOpenMeteoAirAndWeather(lat, lon, fetchFn),
  };
}
