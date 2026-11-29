import {
  analyzeForecastActivityWindows,
  compareAllCommuteModes,
  type ActivityWindowAnalysis,
  type AirQualitySnapshot,
  type HouseholdProfile,
  type PersonalizedPlanResult,
  type SensitivityGroup,
} from '@vayu/shared';
import { extractValidAmbientPm25, sanitizeGeminiErrorReason } from './routineFacts';
import { buildFallbackWhyCards, type FallbackCardsContext } from './routineFallbackCards';
import {
  buildCommuteSlot,
  buildIndoorSlot,
  buildOutdoorSlot,
} from './routineFallbackSlots';

export { sanitizeGeminiErrorReason };

const DEFAULT_WINDOW_HOURS = 2;
const HIGH_SENS = new Set<SensitivityGroup>([
  'children',
  'seniors',
  'asthma-respiratory',
]);
const GROUP_LABELS: Readonly<Record<SensitivityGroup, string>> = {
  'general-adult': 'general adults',
  children: 'children',
  seniors: 'older adults',
  'asthma-respiratory': 'respiratory sensitivity',
  'outdoor-runner': 'outdoor exercisers',
  'remote-worker': 'work-from-home schedule',
};

function buildFallbackHeadline(
  city: string,
  hasAqi: boolean,
  aqiText: string,
  a: ActivityWindowAnalysis,
): string {
  const best = a.bestWindow;
  if (!hasAqi && !best) {
    return `${city}: Insufficient live air-quality data — follow precautionary low-emission habits`;
  }
  if (a.hasLowerExposureOutdoorWindow && best) {
    return `${city}: Lower-exposure forecast window is ${best.startLabel}–${best.endLabel} (Indicative AQI ${best.avgAqi})`;
  }
  return `${city}: Elevated pollution across forecast (${aqiText}) — prioritize indoor protection`;
}

function createFallbackCtx(
  snapshot: AirQualitySnapshot,
  profile: HouseholdProfile,
): FallbackCardsContext {
  const analysis = analyzeForecastActivityWindows(snapshot.hourlyForecast, {
    windowSizeHours: DEFAULT_WINDOW_HOURS,
    sensitivityGroups: profile.sensitivityGroups,
  });
  const currentPm25 = extractValidAmbientPm25(snapshot);
  const modes = compareAllCommuteModes(profile.commuteDistanceKm, currentPm25);
  const aqiText =
    snapshot.cpcb.aqi !== null
      ? `${snapshot.cpcb.classificationLabel} ${snapshot.cpcb.aqi} (${snapshot.cpcb.category})`
      : 'Insufficient valid pollutant data for CPCB AQI';
  return {
    snapshot,
    profile,
    analysis,
    aqiText,
    hasSensitive: profile.sensitivityGroups.some((g) => HIGH_SENS.has(g)),
    householdSummary: profile.sensitivityGroups.map((g) => GROUP_LABELS[g]).join(', '),
    currentPm25,
    userCommute: modes.find((c) => c.modeId === profile.commuteMode),
    metroOption: modes.find((c) => c.modeId === 'metro-rail'),
  };
}

/** Deterministic, forecast-grounded routine builder used when Gemini is unavailable. */
export function buildDeterministicFallbackPlan(
  snapshot: AirQualitySnapshot,
  profile: HouseholdProfile,
): PersonalizedPlanResult {
  const ctx = createFallbackCtx(snapshot, profile);
  const { analysis, aqiText, userCommute } = ctx;
  return {
    headline: buildFallbackHeadline(
      snapshot.location.name,
      snapshot.cpcb.aqi !== null,
      aqiText,
      analysis,
    ),
    language: profile.language,
    cautionNotice:
      'Informational environmental guidance grounded in deterministic calculations — not medical diagnosis, clinical clearance, or official regulatory advice.',
    whyThisWhyNowCards: buildFallbackWhyCards(ctx),
    scheduleSlots: [
      buildOutdoorSlot(analysis),
      buildCommuteSlot(snapshot, profile, analysis, userCommute),
      buildIndoorSlot(analysis),
    ],
    indoorPriorityTip: profile.hasPurifier
      ? 'Verify purifier CADR covers 4–5 ACH for your room volume in the Indoor Air module.'
      : 'Use the Indoor Air module to size a HEPA purifier (CADR m³/h) and review zero-cost ventilation steps.',
    commutePriorityTip:
      'Use the Sustainable Commute & What-If Simulator to inspect operational CO₂ savings versus modelled particulate exposure.',
  };
}
