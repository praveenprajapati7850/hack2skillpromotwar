import {
  extractValidAmbientPm25 as extractValidPm25FromPollutants,
  TIME_CONSTANTS,
  type ActivityWindowAnalysis,
  type AirQualitySnapshot,
  type HouseholdProfile,
  type RoutineGroundedFacts,
} from '@vayu/shared';
import { buildSha256CacheKey } from '../data-structures';
import { systemClock, type Clock } from '../utils/clock';
import { sanitizeFreeText, sanitizeGeminiErrorReason } from './routineSanitizer';

const DEFAULT_MAX_NOTE_LENGTH = 200;
const FORECAST_FINGERPRINT_HOURS = 24;
const COORDINATE_PRECISION = 3;

export { sanitizeFreeText, sanitizeGeminiErrorReason };

/** Extracts a fresh, finite ambient PM2.5 reading from a snapshot, or null if absent. */
export function extractValidAmbientPm25(snapshot: AirQualitySnapshot): number | null {
  return extractValidPm25FromPollutants(snapshot.currentPollutants);
}

/** Formats human-readable data freshness text using an injectable Clock. */
export function formatDataFreshnessNote(
  snapshot: AirQualitySnapshot,
  clock: Clock = systemClock,
): string {
  const ageMs = clock.nowMs() - Date.parse(snapshot.fetchedAtIso);
  const ageMin = Number.isFinite(ageMs)
    ? Math.max(0, Math.round(ageMs / TIME_CONSTANTS.MS_PER_MINUTE))
    : null;
  const cacheLabel = snapshot.cacheStatus === 'hit' ? 'cached' : 'freshly fetched';
  if (ageMin === null) return `${snapshot.sourceLabel} (${cacheLabel})`;
  return ageMin <= 1
    ? `${snapshot.sourceLabel} · Updated <1 min ago (${cacheLabel})`
    : `${snapshot.sourceLabel} · Updated ${ageMin} min ago (${cacheLabel})`;
}

/** Builds deterministic grounded environmental facts attached to every routine response. */
export function buildGroundedFacts(
  snapshot: AirQualitySnapshot,
  analysis: ActivityWindowAnalysis,
  currentPm25: number | null,
  clock: Clock = systemClock,
): RoutineGroundedFacts {
  const region = snapshot.location.region ? `, ${snapshot.location.region}` : '';
  return {
    locationName: `${snapshot.location.name}${region}`,
    aqi: snapshot.cpcb.aqi,
    category: snapshot.cpcb.category,
    classificationBasis: snapshot.cpcb.classificationBasis,
    classificationLabel: snapshot.cpcb.classificationLabel,
    sourceLabel: snapshot.sourceLabel,
    fetchedAtIso: snapshot.fetchedAtIso,
    dataFreshnessNote: formatDataFreshnessNote(snapshot, clock),
    dominantPollutant: snapshot.cpcb.dominantLabel,
    ambientPm25Available: currentPm25 !== null,
    bestWindowLabel: analysis.bestWindow
      ? `${analysis.bestWindow.startLabel}–${analysis.bestWindow.endLabel}`
      : null,
    hasLowerExposureOutdoorWindow: analysis.hasLowerExposureOutdoorWindow,
    exposureReductionPct: analysis.bestWindow?.exposureReductionVsWorstPct ?? null,
  };
}

function buildSnapshotFingerprints(snapshot: AirQualitySnapshot) {
  const { location: loc, cpcb, currentPollutants, hourlyForecast } = snapshot;
  return {
    location: {
      lat: loc.lat.toFixed(COORDINATE_PRECISION),
      lon: loc.lon.toFixed(COORDINATE_PRECISION),
      name: loc.name,
    },
    cpcbAqi: cpcb.aqi,
    cpcbCategory: cpcb.category,
    classificationBasis: cpcb.classificationBasis,
    pollutantFingerprint: currentPollutants.map((p) => [
      p.key,
      p.value,
      p.observationBasis,
      p.isStale ?? false,
    ]),
    forecastFingerprint: hourlyForecast
      .slice(0, FORECAST_FINGERPRINT_HOURS)
      .map((h) => [h.timeIso, h.estimatedAqi, h.pm25, h.dominantPollutant]),
  };
}

/** Builds a SHA-256 cache key over snapshot, forecast, and sanitized profile fields. */
export function buildRoutineCacheKey(
  snapshot: AirQualitySnapshot,
  profile: HouseholdProfile,
  modelName: string,
): string {
  return buildSha256CacheKey('gemini-routine', {
    model: modelName,
    ...buildSnapshotFingerprints(snapshot),
    profile: {
      ...profile,
      sensitivityGroups: [...profile.sensitivityGroups].sort(),
      customContext: sanitizeFreeText(profile.customContext, DEFAULT_MAX_NOTE_LENGTH),
    },
  });
}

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
  const commuteSummary = compareAllCommuteModes(
    profile.commuteDistanceKm,
    currentPm25,
  ).slice(0, MAX_PROMPT_COMMUTE_MODES);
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
