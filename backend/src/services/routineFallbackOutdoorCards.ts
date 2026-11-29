import type {
  ActivityWindowAnalysis,
  AirQualitySnapshot,
  CommuteComparisonRow,
  HouseholdProfile,
  WhyThisWhyNowItem,
} from '@vayu/shared';

/** Input context for deterministic "Why This, Why Now?" card generation. */
export interface FallbackCardsContext {
  readonly snapshot: AirQualitySnapshot;
  readonly profile: HouseholdProfile;
  readonly analysis: ActivityWindowAnalysis;
  readonly aqiText: string;
  readonly hasSensitive: boolean;
  readonly householdSummary: string;
  readonly currentPm25: number | null;
  readonly userCommute: CommuteComparisonRow | undefined;
  readonly metroOption: CommuteComparisonRow | undefined;
}

function buildMissingOutdoorCard(s: AirQualitySnapshot, hh: string): WhyThisWhyNowItem {
  return {
    id: 'insufficient-forecast-data',
    actionTitle: 'Verify local air quality before outdoor exertion',
    whyThis: `${s.location.name} lacks enough contiguous valid forecast hours.`,
    whyNow: 'VayuSaathi AI never substitutes assumed PM2.5 or fixed templates.',
    whatIsImpact: 'Prevents unverified claims; check CPCB bulletins before exercise.',
    evidenceBasis: `${s.sourceLabel} · Insufficient-data safeguard`,
    householdFit: `Precautionary guidance for ${hh}.`,
    assumptions: 'Requires ≥2 contiguous validated 60-minute forecast points.',
    confidenceLevel: 'Low',
    limitations: 'Hourly series incomplete; relative reduction unavailable.',
    priority: 'High',
  };
}

function buildIndoorShiftCard(
  ctx: FallbackCardsContext,
  avgAqi: number,
): WhyThisWhyNowItem {
  const { snapshot: s, analysis: a, hasSensitive, householdSummary: hh } = ctx;
  const lim = a.appliedAqiThreshold;
  return {
    id: 'indoor-shift',
    actionTitle: 'Move outdoor exercise and errands indoors today',
    whyThis: `All 24h windows exceed AQI ≤ ${lim}; lowest block averages AQI ${avgAqi}.`,
    whyNow: hasSensitive
      ? 'Household includes higher-sensitivity members impacted at lower thresholds.'
      : 'Sustained elevated concentrations raise inhaled outdoor dose.',
    whatIsImpact: 'Avoids high-ventilation inhalation; keep windows shut at peak.',
    evidenceBasis: `${s.sourceLabel} · Threshold AQI ≤ ${lim}`,
    householdFit: `Enforces AQI ≤ ${lim} for ${hh}.`,
    assumptions: 'Compares 2h CPCB-breakpoint averages against sensitivity limits.',
    confidenceLevel: 'Moderate',
    limitations:
      'Indoor air depends on sealing, exhaust, and filtration; not medical advice.',
    priority: 'High',
  };
}

/** Builds the primary outdoor timing or indoor-shift fallback card from window analysis. */
export function buildOutdoorFallbackCard(ctx: FallbackCardsContext): WhyThisWhyNowItem {
  const { snapshot: s, profile: p, analysis: a, aqiText, householdSummary: hh } = ctx;
  const best = a.bestWindow;
  if (!best) return buildMissingOutdoorCard(s, hh);
  if (!a.hasLowerExposureOutdoorWindow) return buildIndoorShiftCard(ctx, best.avgAqi);
  const pm25 = best.avgPm25 !== null ? `, PM2.5 ${best.avgPm25} µg/m³` : '';
  const pct = best.exposureReductionVsWorstPct;
  const dom = s.cpcb.dominantLabel ? ` (${s.cpcb.dominantLabel})` : '';
  const peak = `${a.worstWindow?.startLabel}–${a.worstWindow?.endLabel}`;
  const isOfficial = s.cpcb.classificationBasis === 'official-cpcb-measured';
  return {
    id: 'window-shift',
    actionTitle: `Prefer ${best.startLabel}–${best.endLabel} for outdoor tasks`,
    whyThis: `${s.location.name} is at ${aqiText}${dom}.`,
    whyNow: `Lowest contiguous forecast AQI (${best.avgAqi} · ${best.category}${pm25}) occurs ${best.startLabel}–${best.endLabel}.`,
    whatIsImpact:
      pct && pct > 0
        ? `${pct}% lower indicative index than peak (${peak}); not medical clearance.`
        : 'Forecast exposure stays steady across contiguous windows.',
    evidenceBasis: `${s.sourceLabel} · 24h forecast`,
    householdFit: `AQI ≤ ${a.appliedAqiThreshold} for ${hh} (${p.preferredOutdoorWindow}).`,
    assumptions: '2-hour contiguous Open-Meteo CAMS hourly average.',
    confidenceLevel: isOfficial ? 'High' : 'Moderate',
    limitations: 'Regional grid (~40–45 km) misses roadside plumes; not clinical safety.',
    priority: 'High',
  };
}
