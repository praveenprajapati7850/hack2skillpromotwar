import { memo } from 'react';
import type { CadrRecommendation } from '@vayu/shared';
import { SectionCard } from '../../../components/SectionCard';
import { IndoorScenarioBox } from './IndoorScenarioBox';

interface CadrResultsCardProps {
  roomName: string;
  ambientPm25: number | null;
  cadrResult: CadrRecommendation;
}

const BASE_CLS = {
  boxCls: 'border-slate-200 bg-slate-50/70',
  titleCls: 'text-slate-600',
  valCls: 'text-2xl text-slate-900',
  subCls: 'text-slate-600',
};
const TEAL_CLS = {
  boxCls: 'border-teal-200 bg-teal-50/50',
  titleCls: 'text-teal-900',
  valCls: 'text-2xl text-teal-900',
  subCls: 'text-teal-800',
};

function SizingMetricCard(p: {
  boxCls: string;
  titleCls: string;
  valCls: string;
  subCls: string;
  title: string;
  main: string;
  unit?: string;
  sub: string;
}) {
  return (
    <div className={`rounded-lg border p-4 ${p.boxCls}`}>
      <p className={`text-xs font-medium ${p.titleCls}`}>{p.title}</p>
      <p className={`mt-1 font-mono font-bold tabular-nums ${p.valCls}`}>
        {p.main}{' '}
        {p.unit && <span className={`text-xs font-normal ${p.subCls}`}>{p.unit}</span>}
      </p>
      <p className={`mt-1 text-xs ${p.subCls}`}>{p.sub}</p>
    </div>
  );
}

function buildSizingCards(s: CadrRecommendation['sizing']) {
  return [
    {
      ...BASE_CLS,
      title: `Baseline CADR (${s.targetAchBaseline} ACH)`,
      main: String(s.requiredCadrBaselineM3h),
      unit: 'm³/h',
      sub: 'Everyday urban maintenance',
    },
    {
      ...TEAL_CLS,
      title: `Severe Smog CADR (${s.targetAchHighPollution} ACH)`,
      main: String(s.requiredCadrHighPollutionM3h),
      unit: 'm³/h',
      sub: 'Recommended for Poor–Severe episodes',
    },
    {
      ...BASE_CLS,
      valCls: 'text-xl text-slate-900',
      title: 'Current Setup Adequacy',
      main: s.purifierAdequacy,
      sub: `${s.currentAch} ACH delivered`,
    },
  ];
}

function SizingMetricGrid({ s }: { s: CadrRecommendation['sizing'] }) {
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      {buildSizingCards(s).map((c) => (
        <SizingMetricCard key={c.title} {...c} />
      ))}
    </div>
  );
}

function AssumptionsSection({ assumptions }: { assumptions: readonly string[] }) {
  return (
    <div className="border-t border-slate-100 pt-3">
      <p className="text-xs font-semibold text-slate-700">
        Explicit Physical Assumptions
      </p>
      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600">
        {assumptions.map((n) => (
          <li key={n}>{n}</li>
        ))}
      </ul>
    </div>
  );
}

function CadrHeader({
  roomName,
  sizing,
  outdoor,
}: {
  roomName: string;
  sizing: CadrRecommendation['sizing'];
  outdoor: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <div>
        <h2 className="text-base font-semibold text-slate-900">
          Deterministic HEPA CADR Sizing — {roomName}
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Floor area: {sizing.areaSqFt} sq ft · Volume: {sizing.volumeFt3} ft³ (
          {sizing.volumeM3} m³)
        </p>
      </div>
      <span className="font-mono text-xs text-slate-600 tabular-nums">
        Outdoor PM2.5: {outdoor}
      </span>
    </div>
  );
}

/** Displays deterministic HEPA CADR sizing metrics and the modelled indoor PM2.5 scenario. */
export const CadrResultsCard = memo(function CadrResultsCard(p: CadrResultsCardProps) {
  const {
    sizing,
    concentrationScenario: s,
    scenarioUnavailableReason,
    assumptions,
  } = p.cadrResult;
  const outdoor = p.ambientPm25 !== null ? `${p.ambientPm25} µg/m³` : 'Unavailable';
  return (
    <SectionCard className="space-y-5 lg:col-span-7">
      <CadrHeader roomName={p.roomName} sizing={sizing} outdoor={outdoor} />
      <SizingMetricGrid s={sizing} />
      {s ? (
        <IndoorScenarioBox s={s} />
      ) : (
        <div className="rounded-lg border border-amber-200 bg-amber-50/70 p-4 text-xs text-amber-950">
          {scenarioUnavailableReason}
        </div>
      )}
      <AssumptionsSection assumptions={assumptions} />
    </SectionCard>
  );
});
