import {
  systemClock,
  type CpcbCategory,
  type DataSourceKind,
  type ObservationBasis,
} from '@vayu/shared';

/** Semantic Tailwind classes, color-blind-safe glyph, and bar hex for a CPCB band. */
export interface CpcbVisualStyle {
  textClass: string;
  barClass: string;
  surfaceClass: string;
  symbol: string;
  rangeLabel: string;
  barHex: string;
}

const DEFAULT_SNAPSHOT_STALE_MS = 20 * 60 * 1000;

const style = (
  textClass: string,
  barClass: string,
  surfaceClass: string,
  symbol: string,
  rangeLabel: string,
  barHex: string,
): CpcbVisualStyle => ({ textClass, barClass, surfaceClass, symbol, rangeLabel, barHex });

/** WCAG 2.2 AA/AAA-verified color palette for all CPCB categories. */
export const CPCB_VISUAL_STYLES: Readonly<Record<CpcbCategory, CpcbVisualStyle>> = {
  Good: style(
    'text-emerald-800',
    'bg-emerald-700',
    'bg-emerald-50 border-emerald-300',
    '●',
    '0–50',
    '#047857',
  ),
  Satisfactory: style(
    'text-teal-800',
    'bg-teal-700',
    'bg-teal-50 border-teal-300',
    '◐',
    '51–100',
    '#0f766e',
  ),
  Moderate: style(
    'text-amber-800',
    'bg-amber-700',
    'bg-amber-50 border-amber-300',
    '▲',
    '101–200',
    '#b45309',
  ),
  Poor: style(
    'text-orange-800',
    'bg-orange-700',
    'bg-orange-50 border-orange-300',
    '▲',
    '201–300',
    '#c2410c',
  ),
  'Very Poor': style(
    'text-rose-800',
    'bg-rose-700',
    'bg-rose-50 border-rose-300',
    '◆',
    '301–400',
    '#be123c',
  ),
  Severe: style(
    'text-red-900',
    'bg-red-800',
    'bg-red-50 border-red-300',
    '✖',
    '401–500',
    '#991b1b',
  ),
  'Insufficient Data': style(
    'text-slate-700',
    'bg-slate-600',
    'bg-slate-100 border-slate-300',
    '○',
    'N/A',
    '#475569',
  ),
};

const SOURCE_LABELS: Readonly<Record<DataSourceKind, string>> = {
  'openaq-station': 'OpenAQ station snapshot',
  'openmeteo-model': 'Modelled estimate (Open-Meteo CAMS)',
  'blended-station-model': 'OpenAQ snapshot + Open-Meteo CAMS model',
};

const BASIS_LABELS: Readonly<
  Record<Exclude<ObservationBasis, 'rolling-model-average'>, string>
> = {
  '24h-verified-average': '24h verified station avg',
  '8h-verified-average': '8h verified station avg',
  '1h-verified-average': '1h verified station avg',
  'hourly-model-point': '1h modelled point (unaveraged)',
  'instantaneous-snapshot': 'Latest sensor snapshot (not 24h avg)',
};

/** Returns color-blind-safe semantic tokens paired with glyphs and range labels. */
export const getCpcbStyle = (category: CpcbCategory): CpcbVisualStyle =>
  CPCB_VISUAL_STYLES[category];

/** Formats a data-source provenance key into a concise human-readable label. */
export const formatSourceShortLabel = (source: DataSourceKind): string =>
  SOURCE_LABELS[source];

/** Formats a pollutant observation basis and required averaging period into a label. */
export function formatObservationBasisLabel(
  basis: ObservationBasis,
  cpcbRequiredPeriod: '24h' | '8h' | '1h',
): string {
  return basis === 'rolling-model-average'
    ? `${cpcbRequiredPeriod} modelled rolling avg`
    : BASIS_LABELS[basis];
}

/** Returns true when a snapshot fetch timestamp is missing, invalid, or older than maxAgeMs. */
export function isSnapshotStale(
  fetchedAtIso: string | undefined,
  maxAgeMs = DEFAULT_SNAPSHOT_STALE_MS,
  nowMs = systemClock.nowMs(),
): boolean {
  if (!fetchedAtIso) return true;
  const parsed = Date.parse(fetchedAtIso);
  return !Number.isFinite(parsed) || nowMs - parsed > maxAgeMs;
}

/** Formats an ISO-8601 timestamp into an Indian English short date/time string. */
export function formatReadableTimestamp(iso: string | undefined): string {
  if (!iso) return 'Timestamp unavailable';
  const parsed = new Date(iso);
  if (Number.isNaN(parsed.getTime())) return iso;
  return parsed.toLocaleString('en-IN', {
    day: '2-digit',
    month: 'short',
    hour: '2-digit',
    minute: '2-digit',
    hour12: true,
  });
}
