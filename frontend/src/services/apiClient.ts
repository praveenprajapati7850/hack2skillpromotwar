import {
  AirQualitySnapshotSchema,
  DEFAULT_LOCATION,
  LocationSearchResponseSchema,
  RoutineGenerationResponseSchema,
  type AirQualitySnapshot,
  type HouseholdProfile,
  type LocationPoint,
  type RoutineGenerationResponse,
} from '@vayu/shared';

export { DEFAULT_LOCATION };

const API_TIMEOUT_MS = 28_000;

function bindAbortSignal(
  controller: AbortController,
  externalSignal?: AbortSignal,
): () => void {
  if (!externalSignal) return () => {};
  if (externalSignal.aborted) {
    controller.abort();
    return () => {};
  }
  const onAbort = (): void => controller.abort();
  externalSignal.addEventListener('abort', onAbort, { once: true });
  return () => externalSignal.removeEventListener('abort', onAbort);
}

function readErrorMessage(data: unknown, status: number): string {
  const errObj =
    typeof data === 'object' && data !== null && 'error' in data ? data.error : null;
  return typeof errObj === 'string' ? errObj : `Request failed with status ${status}.`;
}

async function fetchValidated<T>(
  url: string,
  schema: { safeParse: (v: unknown) => { success: true; data: T } | { success: false } },
  schemaErr: string,
  init?: RequestInit,
  externalSignal?: AbortSignal,
  fetchFn: typeof fetch = fetch,
): Promise<T> {
  const controller = new AbortController();
  const timeout = setTimeout(() => controller.abort(), API_TIMEOUT_MS);
  const cleanupAbort = bindAbortSignal(controller, externalSignal);
  try {
    const response = await fetchFn(url, {
      ...init,
      signal: controller.signal,
      headers: { Accept: 'application/json', ...init?.headers },
    });
    const data: unknown = await response.json().catch(() => null);
    if (!response.ok) throw new Error(readErrorMessage(data, response.status));
    const parsed = schema.safeParse(data);
    if (!parsed.success) throw new Error(schemaErr);
    return parsed.data;
  } finally {
    clearTimeout(timeout);
    cleanupAbort();
  }
}

/** Fetches and Zod-validates an air-quality snapshot from GET /api/air-quality. */
export async function fetchAirQualityApi(
  loc: LocationPoint,
  bypassCache = false,
  signal?: AbortSignal,
  fetchFn: typeof fetch = fetch,
): Promise<AirQualitySnapshot> {
  const params = new URLSearchParams({
    lat: String(loc.lat),
    lon: String(loc.lon),
    name: loc.name,
    region: loc.region,
    country: loc.country,
  });
  if (bypassCache) params.set('refresh', '1');
  return fetchValidated(
    `/api/air-quality?${params.toString()}`,
    AirQualitySnapshotSchema,
    'Received an unexpected air-quality payload format from the server. Please retry.',
    undefined,
    signal,
    fetchFn,
  );
}

/** Queries and Zod-validates city results from GET /api/locations/search. */
export const searchLocationsApi = (
  query: string,
  signal?: AbortSignal,
  fetchFn: typeof fetch = fetch,
): Promise<{ results: LocationPoint[]; presets: LocationPoint[] }> =>
  fetchValidated(
    `/api/locations/search?${new URLSearchParams({ q: query }).toString()}`,
    LocationSearchResponseSchema,
    'Received an unexpected location search response format.',
    undefined,
    signal,
    fetchFn,
  );

/** Submits household profile to POST /api/routine/generate and validates the response. */
export const generateRoutineApi = (
  location: LocationPoint,
  profile: HouseholdProfile,
  signal?: AbortSignal,
  fetchFn: typeof fetch = fetch,
): Promise<RoutineGenerationResponse> =>
  fetchValidated(
    '/api/routine/generate',
    RoutineGenerationResponseSchema,
    'Received an unexpected personalized routine format from the server. Please retry.',
    {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ location, profile }),
    },
    signal,
    fetchFn,
  );
