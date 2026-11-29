import type { CommuteComparisonRow, WhyThisWhyNowItem } from '@vayu/shared';
import {
  buildOutdoorFallbackCard,
  type FallbackCardsContext,
} from './routineFallbackOutdoorCards';

export type { FallbackCardsContext };

const HIGH_CO2_SAVINGS_KG = 0.4;
const CO2_ROUND_FACTOR = 100;
const WEEKLY_TRIPS_ESTIMATE = 10;

function buildMetroSwitchCard(
  dist: number,
  pm: number | null,
  cur: CommuteComparisonRow,
  m: CommuteComparisonRow,
): WhyThisWhyNowItem {
  const dCo2 =
    Math.max(0, Math.round((cur.co2Kg - m.co2Kg) * CO2_ROUND_FACTOR)) / CO2_ROUND_FACTOR;
  const hasDose = cur.inhaledPm25Ug !== null && m.inhaledPm25Ug !== null;
  const weeklyKg = Math.round(dCo2 * WEEKLY_TRIPS_ESTIMATE * 10) / 10;
  return {
    id: 'commute-switch',
    actionTitle: `Evaluate shifting ${dist} km ${cur.label} trip to ${m.label}`,
    whyThis: `${cur.label} emits ~${cur.co2Kg} kg operational CO₂ per trip.`,
    whyNow: hasDose
      ? `Modelled inhaled PM2.5: ${cur.inhaledPm25Ug} µg vs ${m.inhaledPm25Ug} µg on rail (ambient ${pm} µg/m³).`
      : 'Ambient PM2.5 unavailable; inhaled dose omitted.',
    whatIsImpact: `Saves ~${dCo2} kg CO₂/trip (${weeklyKg} kg across ${WEEKLY_TRIPS_ESTIMATE} weekly trips).`,
    evidenceBasis: 'Operational CO₂ & microenvironment exposure model',
    householdFit: `From your ${dist} km ${cur.label} profile.`,
    assumptions: `India GHG factors (${cur.assumptionsNote}).`,
    confidenceLevel: pm !== null ? 'Moderate' : 'Low',
    limitations: 'Literature multipliers, not personal monitors; corridor access varies.',
    priority: dCo2 > HIGH_CO2_SAVINGS_KG ? 'High' : 'Medium',
  };
}

function buildCommuteCard(ctx: FallbackCardsContext): WhyThisWhyNowItem | null {
  const { profile, currentPm25: pm, userCommute: cur, metroOption: m } = ctx;
  if (!cur) return null;
  const dist = profile.commuteDistanceKm;
  if (m && cur.modeId !== 'metro-rail') return buildMetroSwitchCard(dist, pm, cur, m);
  return {
    id: 'commute-protect',
    actionTitle: `Maintain lower-emission ${cur.label} travel with protection`,
    whyThis: `${cur.label} keeps operational CO₂ at ${cur.co2Kg} kg per ${dist} km trip.`,
    whyNow:
      pm !== null && cur.inhaledPm25Ug !== null
        ? `At ${pm} µg/m³ ambient PM2.5, modelled dose is ${cur.inhaledPm25Ug} µg/trip.`
        : 'Ambient PM2.5 unavailable; check air quality before unmasked travel.',
    whatIsImpact: 'Preserves low carbon footprint; fitted N95/FFP2 cuts inhalation.',
    evidenceBasis: 'Operational transport emission model',
    householdFit: `Matches your ${dist} km ${cur.label} routine.`,
    assumptions: `Passenger-km CO₂ factors (${cur.assumptionsNote}).`,
    confidenceLevel: pm !== null ? 'Moderate' : 'Low',
    limitations: 'Access walks may raise short-term exposure above cabin averages.',
    priority: 'Medium',
  };
}

function buildIndoorCard(ctx: FallbackCardsContext): WhyThisWhyNowItem {
  const { profile: p, analysis: a, currentPm25: pm } = ctx;
  const isBio = p.cookingFuel === 'biomass-kerosene';
  const actionTitle = isBio
    ? 'Ventilate cooking zone immediately to limit smoke buildup'
    : p.hasPurifier
      ? 'Run HEPA purifier continuously in primary room with doors shut'
      : 'Ventilate during lower-AQI hours and damp-mop indoor dust';
  return {
    id: 'indoor-source-control',
    actionTitle,
    whyThis:
      pm !== null
        ? `Indoor air mixes outdoor PM2.5 (${pm} µg/m³) with ${p.cookingFuel} cooking and dust.`
        : `Indoor air reflects infiltration plus ${p.cookingFuel} cooking and dust.`,
    whyNow: a.cleanestHourLabel
      ? `Lowest hour near ${a.cleanestHourLabel}; seal windows near ${a.peakHourLabel ?? 'peak hours'}.`
      : 'Controlled ventilation limits indoor particulate spikes.',
    whatIsImpact: p.hasPurifier
      ? 'Sizing CADR to 4–5 ACH in a sealed room sustains particulate dilution.'
      : 'Cooking exhaust and damp mopping cut indoor spikes at zero cost.',
    evidenceBasis: 'ASHRAE/EPA CADR sizing & source control',
    householdFit: `${p.cookingFuel.toUpperCase()} cooking · ${p.hasPurifier ? 'HEPA purifier' : 'zero-cost steps'}.`,
    assumptions: 'Single-zone room mixing during peak outdoor PM2.5.',
    confidenceLevel: 'Moderate',
    limitations:
      'Actual PM2.5 varies with leakage and filter wear; verify with a monitor.',
    priority: 'Medium',
  };
}

/** Builds deterministic "Why This, Why Now?" cards grounded in forecast and commute math. */
export function buildFallbackWhyCards(ctx: FallbackCardsContext): WhyThisWhyNowItem[] {
  const commute = buildCommuteCard(ctx);
  return [
    buildOutdoorFallbackCard(ctx),
    ...(commute ? [commute] : []),
    buildIndoorCard(ctx),
  ];
}
