import {
  PRESET_LOCATIONS,
  type AirQualitySnapshot,
  type LocationPoint,
} from '@vayu/shared';
import {
  buildSha256CacheKey,
  DEFAULT_MAX_CACHE_ENTRIES,
  InFlightCoalescer,
  LruTtlCache,
  type CacheStats,
} from '../data-structures';
import type {
  AirQualityProvider,
  GeocodingProvider,
  StationProvider,
} from '../providers/types';
import { systemClock, type Clock } from '../utils/clock';
import { assembleAirQualitySnapshot } from './snapshotBuilder';

const AIR_QUALITY_TTL_MS = 10 * 60 * 1000;
const GEOCODE_TTL_MS = 60 * 60 * 1000;

/** Service contract for air-quality snapshot retrieval and city geocoding. */
export interface AirQualityService {
  searchLocations(query: string): Promise<LocationPoint[]>;
  getAirQualityForLocation(
    location: LocationPoint,
    options?: { readonly bypassCache?: boolean },
  ): Promise<AirQualitySnapshot>;
  getCacheStats(): CacheStats;
  clearCache(): void;
}

/** Injectable dependencies for `createAirQualityService`. */
export interface AirQualityServiceDeps {
  readonly airQualityProvider: AirQualityProvider;
  readonly geocodingProvider: GeocodingProvider;
  readonly stationProvider: StationProvider;
  readonly clock?: Clock;
  readonly airQualityCache?: LruTtlCache<string, AirQualitySnapshot>;
  readonly geocodeCache?: LruTtlCache<string, LocationPoint[]>;
}

function fallbackPresetSearch(query: string): LocationPoint[] {
  const q = query.toLowerCase();
  const starts = PRESET_LOCATIONS.filter(
    (l) => l.name.toLowerCase().startsWith(q) || l.region.toLowerCase().startsWith(q),
  );
  if (starts.length > 0) return starts;
  return PRESET_LOCATIONS.filter(
    (l) =>
      l.name.toLowerCase().includes(q) ||
      l.region.toLowerCase().includes(q) ||
      l.country.toLowerCase().includes(q),
  );
}

async function fetchAndAssemble(
  location: LocationPoint,
  deps: AirQualityServiceDeps,
  clock: Clock,
  airCache: LruTtlCache<string, AirQualitySnapshot>,
  key: string,
): Promise<AirQualitySnapshot> {
  const [{ airParsed, weatherParsed }, openAqStation] = await Promise.all([
    deps.airQualityProvider.fetchAirAndWeather(location.lat, location.lon),
    deps.stationProvider.tryFetchStation(location.lat, location.lon),
  ]);
  const snap = assembleAirQualitySnapshot({
    location,
    airParsed,
    weatherParsed,
    openAqStation,
    clock,
  });
  airCache.set(key, snap);
  return snap;
}

function createLocationSearcher(
  deps: AirQualityServiceDeps,
  geoCache: LruTtlCache<string, LocationPoint[]>,
  geoCoalescer: InFlightCoalescer<string, LocationPoint[]>,
) {
  return async (query: string): Promise<LocationPoint[]> => {
    const clean = query.trim();
    if (clean.length < 2) return [...PRESET_LOCATIONS];
    const key = buildSha256CacheKey('geocode', { query: clean.toLowerCase() });
    const cached = geoCache.get(key);
    if (cached !== undefined) return cached;
    try {
      const res = await geoCoalescer.run(key, () =>
        deps.geocodingProvider.searchLocations(clean),
      );
      geoCache.set(key, res);
      return res;
    } catch {
      return fallbackPresetSearch(clean);
    }
  };
}

function createSnapshotGetter(
  deps: AirQualityServiceDeps,
  clock: Clock,
  airCache: LruTtlCache<string, AirQualitySnapshot>,
  airCoalescer: InFlightCoalescer<string, AirQualitySnapshot>,
) {
  return async (
    loc: LocationPoint,
    opts: { readonly bypassCache?: boolean } = {},
  ): Promise<AirQualitySnapshot> => {
    const key = buildSha256CacheKey('air-quality', {
      lat: loc.lat.toFixed(3),
      lon: loc.lon.toFixed(3),
      openAqEnabled: deps.stationProvider.isConfigured,
    });
    if (!opts.bypassCache) {
      const hit = airCache.get(key);
      if (hit !== undefined) return { ...hit, cacheStatus: 'hit' };
    }
    const task = () => fetchAndAssemble(loc, deps, clock, airCache, key);
    return opts.bypassCache ? task() : airCoalescer.run(key, task);
  };
}

/** Creates an isolated air-quality and geocoding service with LRU+TTL caching and coalescing. */
export function createAirQualityService(deps: AirQualityServiceDeps): AirQualityService {
  const clock = deps.clock ?? systemClock;
  const maxEntries = DEFAULT_MAX_CACHE_ENTRIES;
  const airCache =
    deps.airQualityCache ??
    new LruTtlCache({ maxEntries, defaultTtlMs: AIR_QUALITY_TTL_MS, clock });
  const geoCache =
    deps.geocodeCache ??
    new LruTtlCache({ maxEntries, defaultTtlMs: GEOCODE_TTL_MS, clock });
  const airCoalescer = new InFlightCoalescer<string, AirQualitySnapshot>();
  const geoCoalescer = new InFlightCoalescer<string, LocationPoint[]>();
  return {
    searchLocations: createLocationSearcher(deps, geoCache, geoCoalescer),
    getAirQualityForLocation: createSnapshotGetter(deps, clock, airCache, airCoalescer),
    getCacheStats: (): CacheStats => airCache.getStats(),
    clearCache: (): void => {
      airCache.clear();
      geoCache.clear();
    },
  };
}
