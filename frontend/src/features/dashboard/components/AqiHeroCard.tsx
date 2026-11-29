import { memo } from 'react';
import type { ActivityWindowAnalysis, AirQualitySnapshot } from '@vayu/shared';
import { SectionCard } from '../../../components/SectionCard';
import { getCpcbStyle } from '../../../utils/aqiStyles';
import { HeroWeatherSidebar } from './AqiHeroSidebar';

interface AqiHeroCardProps {
  snapshot: AirQualitySnapshot;
  windowAnalysis: ActivityWindowAnalysis | null;
  onNavigatePlanner: () => void;
}

function WindowBanner({ analysis: a }: { analysis: ActivityWindowAnalysis }) {
  const best = a.bestWindow;
  const ok = a.hasLowerExposureOutdoorWindow;
  const boxCls = ok
    ? 'border-teal-200 bg-teal-50/60 text-slate-800'
    : 'border-amber-300 bg-amber-50/70 text-amber-950';
  const title =
    ok && best
      ? `Lowest Forecast Exposure Window: ${best.startLabel} – ${best.endLabel} (Indicative AQI ${best.avgAqi}, ${best.category})`
      : `No Low-Exposure Outdoor Window Below AQI ${a.appliedAqiThreshold}`;
  const reduction = best?.exposureReductionVsWorstPct;
  return (
    <div className={`mt-5 rounded-lg border p-3.5 text-xs ${boxCls}`}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="font-semibold text-slate-900">{title}</span>
        {reduction !== null && reduction !== undefined && reduction > 0 && (
          <span className="font-mono font-medium text-teal-900 tabular-nums">
            {reduction}% lower than peak hour
          </span>
        )}
      </div>
      <p className="mt-1 text-slate-700">{a.summaryReason}</p>
      {a.pollutantConflictNote && (
        <p className="mt-1 text-amber-900">{a.pollutantConflictNote}</p>
      )}
      <p className="mt-1 text-slate-600">{a.medicalSafetyDisclaimer}</p>
    </div>
  );
}

function HeroBadgeRow({ cpcb }: { cpcb: AirQualitySnapshot['cpcb'] }) {
  const s = getCpcbStyle(cpcb.category);
  const badgeCls = `inline-flex items-center gap-1.5 rounded-md border px-2.5 py-0.5 text-xs font-semibold ${s.surfaceClass} ${s.textClass}`;
  return (
    <div className="flex flex-wrap items-center gap-2">
      <span className={badgeCls}>
        <span aria-hidden="true">{s.symbol}</span>
        {cpcb.category} ({s.rangeLabel})
      </span>
      <span className="text-xs font-medium text-slate-700">
        {cpcb.classificationLabel}
      </span>
      {cpcb.dominantLabel && (
        <span className="text-xs text-slate-600">
          · Dominant:{' '}
          <strong className="font-semibold text-slate-900">{cpcb.dominantLabel}</strong>
        </span>
      )}
    </div>
  );
}

function HeroValueBlock({
  cpcb,
  textClass,
}: {
  cpcb: AirQualitySnapshot['cpcb'];
  textClass: string;
}) {
  return (
    <div className="mt-4 flex flex-wrap items-baseline gap-4">
      <div
        className={`font-mono text-5xl font-bold tracking-tight tabular-nums ${textClass}`}
      >
        {cpcb.aqi ?? 'N/A'}
      </div>
      <div className="max-w-xl">
        <p className="text-sm font-medium text-slate-900">{cpcb.healthAdvisory}</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-600">
          {cpcb.methodologyNote}
        </p>
      </div>
    </div>
  );
}

function HeroMainSummary(p: {
  snapshot: AirQualitySnapshot;
  windowAnalysis: ActivityWindowAnalysis | null;
}) {
  const { cpcb } = p.snapshot;
  const s = getCpcbStyle(cpcb.category);
  return (
    <div className="min-w-0 flex-1">
      <HeroBadgeRow cpcb={cpcb} />
      <HeroValueBlock cpcb={cpcb} textClass={s.textClass} />
      {cpcb.severeScaleNote && (
        <p className="mt-3 rounded-lg border border-rose-200 bg-rose-50 px-3 py-2 text-xs text-rose-900">
          {cpcb.severeScaleNote}
        </p>
      )}
      {p.windowAnalysis && <WindowBanner analysis={p.windowAnalysis} />}
    </div>
  );
}

/** Primary CPCB NAQI hero card displaying composite AQI, classification basis, and weather. */
export const AqiHeroCard = memo(function AqiHeroCard(p: AqiHeroCardProps) {
  return (
    <SectionCard>
      <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-start">
        <HeroMainSummary snapshot={p.snapshot} windowAnalysis={p.windowAnalysis} />
        <HeroWeatherSidebar {...p} />
      </div>
    </SectionCard>
  );
});
