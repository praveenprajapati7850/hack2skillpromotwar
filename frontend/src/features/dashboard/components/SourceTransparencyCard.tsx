import { memo } from 'react';
import { Wind } from 'lucide-react';
import type { AirQualitySnapshot } from '@vayu/shared';
import { formatSourceShortLabel } from '../../../utils/aqiStyles';

interface SourceTransparencyCardProps {
  snapshot: AirQualitySnapshot;
}

function formatStationNote(st: AirQualitySnapshot['stationDetails']): string {
  if (!st) return '';
  const dist = st.distanceKm !== null ? ` (${st.distanceKm} km away)` : '';
  const stale = st.isStale ? ' (stale — excluded)' : '';
  return ` · Nearest station: ${st.stationName}${dist}${stale}`;
}

function ProvenanceBody({ s }: { s: AirQualitySnapshot }) {
  const cacheLabel =
    s.cacheStatus === 'hit' ? 'Served from TTL cache' : 'Fresh upstream fetch';
  return (
    <div className="space-y-2">
      <h2 id="provenance-heading" className="text-sm font-semibold text-slate-900">
        Data Source &amp; Methodology Transparency
      </h2>
      <p className="text-xs text-slate-700">
        Classification:{' '}
        <span className="font-medium text-slate-900">{s.cpcb.classificationLabel}</span> ·
        Primary source:{' '}
        <span className="font-medium text-slate-900">
          {formatSourceShortLabel(s.primarySource)}
        </span>
        {formatStationNote(s.stationDetails)} · Cache status: {cacheLabel}
      </p>
      <p className="text-xs text-slate-700">{s.cpcb.methodologyNote}</p>
      <ul className="list-disc space-y-1 pl-4 text-xs text-slate-600">
        {s.sourceLimitations.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  );
}

/** Displays CPCB classification basis, upstream provider provenance, and methodology notes. */
export const SourceTransparencyCard = memo(function SourceTransparencyCard(
  p: SourceTransparencyCardProps,
) {
  return (
    <section
      aria-labelledby="provenance-heading"
      className="rounded-xl border border-slate-200 bg-white p-6"
    >
      <div className="flex items-start gap-3">
        <Wind aria-hidden="true" className="mt-0.5 h-4 w-4 shrink-0 text-teal-700" />
        <ProvenanceBody s={p.snapshot} />
      </div>
    </section>
  );
});
