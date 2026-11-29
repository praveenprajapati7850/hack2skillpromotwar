import type {
  AirQualitySnapshot,
  HouseholdProfile,
  RoutineGenerationResponse,
} from '@vayu/shared';
import {
  DEFAULT_MAX_CACHE_ENTRIES,
  InFlightCoalescer,
  LruTtlCache,
  type CacheStats,
} from '../data-structures';
import type { RoutineGenerator } from '../providers/types';
import { systemClock, type Clock } from '../utils/clock';
import {
  buildFallbackResponse,
  runGeminiRoutineAttempt,
  type GeminiAttemptInput,
} from './routineExecutor';
import { buildRoutineCacheKey } from './routineFacts';
import { prepareRoutineInputs } from './routineInputPrep';

const ROUTINE_CACHE_TTL_MS = 15 * 60 * 1000;
const DEFAULT_ROUTINE_TIMEOUT_MS = 25_000;
const UNCONFIGURED_MSG =
  'AI personalization is not configured on this server; showing the deterministic forecast-grounded routine.';

/** Service contract for personalized daily routine generation. */
export interface RoutineService {
  generateRoutine(
    snapshot: AirQualitySnapshot,
    profile: HouseholdProfile,
    options?: { readonly bypassCache?: boolean },
  ): Promise<RoutineGenerationResponse>;
  getCacheStats(): CacheStats;
  clearCache(): void;
}

/** Injectable dependencies for `createRoutineService`. */
export interface RoutineServiceDeps {
  readonly generator: RoutineGenerator;
  readonly clock?: Clock;
  readonly timeoutMs?: number;
  readonly cache?: LruTtlCache<string, RoutineGenerationResponse>;
}

export { buildRoutineCacheKey };

interface HandlerDeps {
  generator: RoutineGenerator;
  clock: Clock;
  timeoutMs: number;
  cache: LruTtlCache<string, RoutineGenerationResponse>;
  coalescer: InFlightCoalescer<string, RoutineGenerationResponse>;
}

async function runUncachedRoutine(
  d: HandlerDeps,
  prep: ReturnType<typeof prepareRoutineInputs>,
  snapshot: AirQualitySnapshot,
  profile: HouseholdProfile,
  bypass: boolean,
): Promise<RoutineGenerationResponse> {
  const attempt: GeminiAttemptInput = {
    generator: d.generator,
    prompt: prep.prompt,
    timeoutMs: d.timeoutMs,
    snapshot,
    profile,
    groundedFacts: prep.groundedFacts,
  };
  const res = await runGeminiRoutineAttempt(attempt);
  if (res.generationMode === 'gemini-structured' && !bypass)
    d.cache.set(prep.cacheKey, res);
  return res;
}

async function executeRoutine(
  d: HandlerDeps,
  snapshot: AirQualitySnapshot,
  profile: HouseholdProfile,
  bypass: boolean,
): Promise<RoutineGenerationResponse> {
  const prep = prepareRoutineInputs(snapshot, profile, d.generator.modelName, d.clock);
  if (!bypass) {
    const hit = d.cache.get(prep.cacheKey);
    if (hit !== undefined) return hit;
  }
  if (!d.generator.isConfigured) {
    return buildFallbackResponse(
      snapshot,
      profile,
      null,
      UNCONFIGURED_MSG,
      prep.groundedFacts,
    );
  }
  const task = () => runUncachedRoutine(d, prep, snapshot, profile, bypass);
  return bypass ? task() : d.coalescer.run(prep.cacheKey, task);
}

/** Creates an isolated routine service with LRU+TTL caching and request coalescing. */
export function createRoutineService(deps: RoutineServiceDeps): RoutineService {
  const clock = deps.clock ?? systemClock;
  const cache =
    deps.cache ??
    new LruTtlCache({
      maxEntries: DEFAULT_MAX_CACHE_ENTRIES,
      defaultTtlMs: ROUTINE_CACHE_TTL_MS,
      clock,
    });
  const handlerDeps: HandlerDeps = {
    generator: deps.generator,
    clock,
    timeoutMs: deps.timeoutMs ?? DEFAULT_ROUTINE_TIMEOUT_MS,
    cache,
    coalescer: new InFlightCoalescer<string, RoutineGenerationResponse>(),
  };
  return {
    generateRoutine: (snapshot, profile, options = {}) =>
      executeRoutine(handlerDeps, snapshot, profile, options.bypassCache ?? false),
    getCacheStats: (): CacheStats => cache.getStats(),
    clearCache: (): void => cache.clear(),
  };
}
