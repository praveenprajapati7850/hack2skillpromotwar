import { systemClock, type Clock } from '../utils/clock';
import {
  buildQueryUrl,
  fetchWithTimeout,
  isTimestampStale,
  OPENAQ_SEARCH_RADIUS_METERS,
  PROVIDER_TIMEOUTS_MS,
} from './httpClient';
import {
  OpenAqLatestSchema,
  OpenAqLocSchema,
  parseOpenAqLatestValues,
} from './openAqParser';
import type { OpenAqStationReading, StationProvider } from './types';

const KM_DECIMAL_DIVISOR = 100;
const KM_ROUND_DIVISOR = 10;
const COORD_PRECISION = 4;
const NEAREST_STATION_LIMIT = '1';

/** Configuration options for `createOpenAqProvider`. */
export interface OpenAqProviderOptions {
  readonly apiKey: string | null;
  readonly fetchFn?: typeof fetch;
  readonly clock?: Clock;
}

async function fetchJson(
  url: string,
  headers: Record<string, string>,
  fetchFn: typeof fetch,
) {
  const res = await fetchWithTimeout(url, PROVIDER_TIMEOUTS_MS.OPENAQ, headers, fetchFn);
  return res.ok ? res.json() : null;
}

function mapReadingFromLatest(
  loc: NonNullable<
    ReturnType<typeof OpenAqLocSchema.safeParse>['data']
  >['results'] extends (infer T)[] | undefined
    ? T
    : never,
  latestResults: NonNullable<
    ReturnType<typeof OpenAqLatestSchema.safeParse>['data']
  >['results'],
  clock: Clock,
): OpenAqStationReading | null {
  const v = parseOpenAqLatestValues(latestResults ?? [], loc.datetimeLast?.utc ?? null);
  if ([v.pm25, v.pm10, v.no2, v.so2, v.o3, v.coMgM3].every((n) => n === null))
    return null;
  const distKm =
    typeof loc.distance === 'number'
      ? Math.round(loc.distance / KM_DECIMAL_DIVISOR) / KM_ROUND_DIVISOR
      : null;
  return {
    stationName: loc.name ?? `OpenAQ Station #${loc.id}`,
    distanceKm: distKm,
    isStale: isTimestampStale(v.lastUpdatedIso, undefined, clock),
    ...v,
  };
}

async function fetchNearestReading(
  lat: number,
  lon: number,
  h: Record<string, string>,
  f: typeof fetch,
  clock: Clock,
): Promise<OpenAqStationReading | null> {
  const locUrl = buildQueryUrl('https://api.openaq.org/v3/locations', {
    coordinates: `${lat.toFixed(COORD_PRECISION)},${lon.toFixed(COORD_PRECISION)}`,
    radius: OPENAQ_SEARCH_RADIUS_METERS,
    limit: NEAREST_STATION_LIMIT,
  });
  const loc = OpenAqLocSchema.safeParse(await fetchJson(locUrl, h, f)).data?.results?.[0];
  if (!loc?.id) return null;
  const latest = OpenAqLatestSchema.safeParse(
    await fetchJson(`https://api.openaq.org/v3/locations/${loc.id}/latest`, h, f),
  );
  if (!latest.success) return null;
  return mapReadingFromLatest(loc, latest.data.results, clock);
}

/** Creates an optional OpenAQ v3 ground-station snapshot provider with 6h staleness check. */
export function createOpenAqProvider(options: OpenAqProviderOptions): StationProvider {
  const fetchFn = options.fetchFn ?? fetch;
  const clock = options.clock ?? systemClock;
  return {
    isConfigured: options.apiKey !== null,
    async tryFetchStation(lat, lon) {
      if (options.apiKey === null) return null;
      try {
        return await fetchNearestReading(
          lat,
          lon,
          { 'X-API-Key': options.apiKey },
          fetchFn,
          clock,
        );
      } catch {
        return null;
      }
    },
  };
}
