import {
  analyzeForecastActivityWindows,
  compareAllCommuteModes,
  type AirQualitySnapshot,
  type HouseholdProfile,
} from '@vayu/shared';
import type { Clock } from '../utils/clock';
import {
  buildGroundedFacts,
  buildRoutineCacheKey,
  extractValidAmbientPm25,
} from './routineFacts';
import { buildRoutinePrompt } from './routinePromptBuilder';

const DEFAULT_WINDOW_HOURS = 2;
const MAX_PROMPT_COMMUTE_MODES = 5;

/** Precomputes grounded facts, prompt text, and deterministic cache key for one request. */
export function prepareRoutineInputs(
  snapshot: AirQualitySnapshot,
  profile: HouseholdProfile,
  modelName: string,
  clock: Clock,
) {
  const analysis = analyzeForecastActivityWindows(snapshot.hourlyForecast, {
    windowSizeHours: DEFAULT_WINDOW_HOURS,
    sensitivityGroups: profile.sensitivityGroups,
  });
  const currentPm25 = extractValidAmbientPm25(snapshot);
  const commuteSummary = compareAllCommuteModes(profile.commuteDistanceKm, currentPm25).slice(
    0,
    MAX_PROMPT_COMMUTE_MODES,
  );
  const groundedFacts = buildGroundedFacts(snapshot, analysis, currentPm25, clock);
  const cacheKey = buildRoutineCacheKey(snapshot, profile, modelName);
  const prompt = buildRoutinePrompt({
    snapshot,
    profile,
    analysis,
    groundedFacts,
    commuteSummary,
    currentPm25,
  });
  return { groundedFacts, cacheKey, prompt };
}
