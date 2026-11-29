import type { RoutineGenerationResponse } from '@vayu/shared';

const DEFAULT_FETCHED_ISO = '2026-11-28T06:00:00.000Z';

const DEFAULT_FACTS: RoutineGenerationResponse['groundedFacts'] = {
  locationName: 'New Delhi',
  aqi: 315,
  category: 'Very Poor',
  classificationBasis: 'indicative-modelled-estimate',
  classificationLabel: 'Indicative CPCB-Breakpoint Estimate (Modelled)',
  dominantPollutant: 'PM2.5',
  ambientPm25Available: true,
  bestWindowLabel: '14:00 – 16:00',
  hasLowerExposureOutdoorWindow: true,
  exposureReductionPct: 55,
  sourceLabel: 'Open-Meteo CAMS Atmospheric Model',
  fetchedAtIso: DEFAULT_FETCHED_ISO,
  dataFreshnessNote: 'Fetched just now',
};

const DEFAULT_PLAN: RoutineGenerationResponse['plan'] = {
  headline: 'Shift outdoor movement to 14:00–16:00 and run HEPA filtration indoors',
  language: 'en',
  cautionNotice:
    'Informational environmental guidance only — not a substitute for medical advice.',
  indoorPriorityTip: 'Run HEPA filtration continuously at >= 4 ACH.',
  commutePriorityTip: 'Prefer enclosed metro rail over open two-wheelers.',
  whyThisWhyNowCards: [
    {
      id: 'card-1',
      actionTitle: 'Schedule brief errands during 14:00–16:00',
      priority: 'High',
      whyThis: 'PM2.5 is currently Very Poor (AQI 315).',
      whyNow: 'Afternoon dispersion lowers forecast AQI to 96.',
      whatIsImpact: 'Reduces modelled outdoor PM2.5 dose by ~55%.',
      householdFit: 'Tailored to general-adult household profile.',
      assumptions: 'Assumes forecast wind speeds hold through afternoon.',
      confidenceLevel: 'Moderate',
      evidenceBasis: 'Open-Meteo CAMS 24h forecast + CPCB breakpoints.',
      limitations: 'Grid-level forecast cannot detect localized roadway plumes.',
    },
  ],
  scheduleSlots: [
    {
      timeWindow: '14:00 – 16:00',
      activity: 'Short outdoor errands',
      indoorOutdoor: 'Outdoor',
      guidance: 'Use lower-traffic side streets when walking.',
      exposureNote: 'Forecast AQI ~96 (Satisfactory)',
    },
  ],
};

/** Creates a deterministic `RoutineGenerationResponse` fixture for routine tests. */
export function buildRoutineResponse(
  overrides: Partial<RoutineGenerationResponse> = {},
): RoutineGenerationResponse {
  return {
    generationMode: 'deterministic-fallback',
    modelUsed: 'rule-based-v1',
    fallbackReason: 'Gemini API key unavailable; using deterministic fallback.',
    groundedFacts: DEFAULT_FACTS,
    plan: DEFAULT_PLAN,
    ...overrides,
  };
}
