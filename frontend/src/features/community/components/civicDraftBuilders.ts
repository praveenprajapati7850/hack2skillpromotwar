import type { AirQualitySnapshot } from '@vayu/shared';
import type { SelectOption } from '../../../components/FormFields';
import { formatReadableTimestamp } from '../../../utils/aqiStyles';

/** Select options for municipal air-pollution incident reporting templates. */
export const INCIDENT_OPTS: readonly SelectOption[] = [
  ['Open garbage / leaf burning', 'Open garbage / leaf burning'],
  ['Uncovered construction dust', 'Uncovered construction dust'],
  ['Unregulated diesel generator smoke', 'Unregulated diesel generator smoke'],
  ['Road dust / unpaved debris', 'Road dust / unpaved debris'],
  ['Industrial stack emission', 'Industrial stack emission'],
];

/** Formats a structured civic pollution incident report draft from snapshot context. */
export function buildIncidentDraft(
  snap: AirQualitySnapshot | null,
  type: string,
  loc: string,
  details: string,
): string {
  const coords = snap
    ? `${snap.location.lat.toFixed(4)}°N, ${snap.location.lon.toFixed(4)}°E`
    : 'Add GPS coordinates';
  const time = snap?.fetchedAtIso
    ? formatReadableTimestamp(snap.fetchedAtIso)
    : 'Current local date/time';
  const aqi = `CPCB AQI ${snap?.cpcb.aqi ?? 'N/A'} (${snap?.cpcb.category ?? 'Unknown'}) — ${snap?.sourceLabel ?? 'Reference forecast'}`;
  return [
    'POLLUTION INCIDENT REPORT — CPCB SAMEER / MUNICIPAL HELPLINE TEMPLATE',
    `Date & Time: ${time}`,
    `City / Locality: ${loc || snap?.location.name || 'Specify locality'}`,
    `Coordinates: ${coords}`,
    `Incident Category: ${type}`,
    `Ambient Context: ${aqi}`,
    `Observed Details: ${details.trim() || 'Describe smoke source, landmark, and duration.'}`,
    'Requested Action: On-site inspection under applicable municipal / GRAP rules.',
  ].join('\n');
}

/** Formats a shareable family or RWA air-quality advisory card from snapshot data. */
export function buildFamilyAdvisory(snap: AirQualitySnapshot | null): string {
  if (!snap) return 'Load a location snapshot to generate a shareable family advisory.';
  return [
    `VayuSaathi Air Advisory — ${snap.location.name}`,
    `CPCB AQI: ${snap.cpcb.aqi ?? 'N/A'} (${snap.cpcb.category}) · Dominant: ${snap.cpcb.dominantLabel ?? 'N/A'}`,
    `Source: ${snap.sourceLabel}`,
    `Guidance: ${snap.cpcb.healthAdvisory}`,
    `Timestamp: ${formatReadableTimestamp(snap.fetchedAtIso)}`,
  ].join('\n');
}
