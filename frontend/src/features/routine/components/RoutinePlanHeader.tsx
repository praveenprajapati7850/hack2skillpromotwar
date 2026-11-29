import { useMemo } from 'react';
import type { RoutineGenerationResponse } from '@vayu/shared';
import { CopyButton } from '../../../components/CopyButton';
import { SectionCard } from '../../../components/SectionCard';

const FALLBACK_BANNER_CLS =
  'mt-3 rounded-lg border border-amber-300 bg-amber-50 px-3.5 py-2 text-xs text-amber-900';

function buildCopyablePlanText(res: RoutineGenerationResponse): string {
  const { groundedFacts: f, plan } = res;
  const cards = plan.whyThisWhyNowCards.map(
    (c, i) =>
      `${i + 1}. ${c.actionTitle}\n   Why this: ${c.whyThis}\n   Why now: ${c.whyNow}\n   Impact: ${c.whatIsImpact}`,
  );
  const slots = plan.scheduleSlots.map(
    (s) => `- ${s.timeWindow} (${s.indoorOutdoor}): ${s.activity} — ${s.guidance}`,
  );
  return [
    `VayuSaathi AI Action Plan — ${f.locationName}`,
    `CPCB AQI: ${f.aqi ?? 'N/A'} (${f.category})`,
    `Headline: ${plan.headline}`,
    '',
    'WHY THIS, WHY NOW:',
    ...cards,
    '',
    'DAILY SCHEDULE:',
    ...slots,
    '',
    `Note: ${plan.cautionNotice}`,
  ].join('\n');
}

function PlanProvenanceLine({ result }: { result: RoutineGenerationResponse }) {
  const { groundedFacts: f, generationMode, modelUsed } = result;
  const mode =
    generationMode === 'gemini-structured'
      ? `Gemini Structured Plan (${modelUsed})`
      : 'Deterministic Rule-Based Plan (Fallback)';
  return (
    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-xs text-slate-600">
      <span>{mode}</span>·
      <span className="font-mono tabular-nums">
        CPCB AQI {f.aqi ?? 'N/A'} ({f.category})
      </span>
      ·<span>{f.classificationLabel}</span>
    </p>
  );
}

/** Header summary card for a generated routine plan with provenance and copy action. */
export function RoutinePlanHeader(p: { result: RoutineGenerationResponse }) {
  const copyText = useMemo(() => buildCopyablePlanText(p.result), [p.result]);
  const { groundedFacts: f, plan, fallbackReason } = p.result;
  return (
    <SectionCard>
      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0 flex-1">
          <PlanProvenanceLine result={p.result} />
          <p className="mt-1 text-xs text-slate-600">
            Data freshness: {f.dataFreshnessNote}
          </p>
          <h2 lang={plan.language} className="mt-2 text-lg font-semibold text-slate-900">
            {plan.headline}
          </h2>
        </div>
        <CopyButton text={copyText} label="Copy Action Plan" copiedLabel="Copied Plan" />
      </div>
      {fallbackReason && <p className={FALLBACK_BANNER_CLS}>{fallbackReason}</p>}
      <p lang={plan.language} className="mt-3 text-xs text-slate-700">
        {plan.cautionNotice}
      </p>
    </SectionCard>
  );
}
