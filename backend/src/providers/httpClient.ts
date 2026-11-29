import { TIME_CONSTANTS } from '@vayu/shared';
import { systemClock, type Clock } from '../utils/clock';

/** Upstream HTTP deadline constants in milliseconds. */
export const PROVIDER_TIMEOUTS_MS = {
  DEFAULT: 7_000,
  GEOCODING: 6_000,
  AIR_AND_WEATHER: 8_000,
  OPENAQ: 4_500,
} as const;

/** OpenAQ v3 lookup radius in meters (15 km). */
export const OPENAQ_SEARCH_RADIUS_METERS = '15000';

/** Builds a URL string with encoded query parameters. */
export function buildQueryUrl(
  base: string,
  params: Readonly<Record<string, string>>,
): string {
  const url = new URL(base);
  for (const [k, v] of Object.entries(params)) url.searchParams.set(k, v);
  return url.toString();
}

/** Rounds a finite numeric measurement to 1 decimal place, returning null if invalid. */
export function roundToOne(value: number | null | undefined): number | null {
  if (value === null || value === undefined || !Number.isFinite(value)) return null;
  return Math.round(value * 10) / 10;
}

/** Converts carbon monoxide from µg/m³ to mg/m³ rounded to 2 decimals for CPCB breakpoints. */
export function convertCoUgToMg(coUgM3: number | null | undefined): number | null {
  if (coUgM3 === null || coUgM3 === undefined || !Number.isFinite(coUgM3) || coUgM3 < 0)
    return null;
  return Math.round((coUgM3 / 1000) * 100) / 100;
}

/** Returns true when an ISO timestamp is missing, unparseable, or older than maxAgeMs. */
export function isTimestampStale(
  isoString: string | null | undefined,
  maxAgeMs: number = TIME_CONSTANTS.MAX_STATION_AGE_MS,
  clock: Clock = systemClock,
): boolean {
  if (!isoString) return true;
  const parsed = Date.parse(isoString);
  return !Number.isFinite(parsed) || clock.nowMs() - parsed > maxAgeMs;
}

/** Executes an HTTP GET request with an AbortController timeout and JSON Accept header. */
export async function fetchWithTimeout(
  url: string,
  timeoutMs: number = PROVIDER_TIMEOUTS_MS.DEFAULT,
  headers?: Readonly<Record<string, string>>,
  fetchFn: typeof fetch = fetch,
): Promise<globalThis.Response> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    return await fetchFn(url, {
      signal: controller.signal,
      headers: { Accept: 'application/json', ...headers },
    });
  } finally {
    clearTimeout(timer);
  }
}
