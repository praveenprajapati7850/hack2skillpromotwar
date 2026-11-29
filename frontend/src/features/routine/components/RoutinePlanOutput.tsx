import { memo } from 'react';
import type { RoutineGenerationResponse, RoutineScheduleSlot } from '@vayu/shared';
import { SectionCard } from '../../../components/SectionCard';
import { RoutineDecisionCard } from './RoutineDecisionCard';
import { RoutinePlanHeader } from './RoutinePlanHeader';

function ScheduleSlotRow({ slot: s }: { slot: RoutineScheduleSlot }) {
  return (
    <div className="grid grid-cols-1 gap-2 py-4 first:pt-0 last:pb-0 sm:grid-cols-12">
      <div className="sm:col-span-4">
        <p className="font-mono text-xs font-semibold text-slate-900 tabular-nums">
          {s.timeWindow}
        </p>
        <p className="mt-0.5 text-xs text-slate-600">{s.indoorOutdoor}</p>
      </div>
      <div className="sm:col-span-8">
        <p className="text-sm font-medium text-slate-900">{s.activity}</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-700">{s.guidance}</p>
        <p className="mt-1 font-mono text-xs text-teal-800 tabular-nums">
          {s.exposureNote}
        </p>
      </div>
    </div>
  );
}

function DecisionCardsSection({ plan }: { plan: RoutineGenerationResponse['plan'] }) {
  return (
    <SectionCard>
      <h3 className="text-base font-semibold text-slate-900">Why This, Why Now?</h3>
      <p className="mt-0.5 text-xs text-slate-600">
        Each recommendation states its trigger, timing rationale, household fit, impact,
        assumptions, confidence, and limitations.
      </p>
      <div lang={plan.language} className="mt-5 divide-y divide-slate-200">
        {plan.whyThisWhyNowCards.map((c, i) => (
          <RoutineDecisionCard key={c.id || c.actionTitle} card={c} index={i} />
        ))}
      </div>
    </SectionCard>
  );
}

/** Renders the generated personalized daily routine, decision cards, and schedule slots. */
export const RoutinePlanOutput = memo(function RoutinePlanOutput(p: {
  result: RoutineGenerationResponse;
}) {
  const { plan } = p.result;
  return (
    <div className="space-y-6">
      <RoutinePlanHeader result={p.result} />
      <DecisionCardsSection plan={plan} />
      <SectionCard>
        <h3 className="text-base font-semibold text-slate-900">
          Recommended Daily Schedule
        </h3>
        <div lang={plan.language} className="mt-4 divide-y divide-slate-100">
          {plan.scheduleSlots.map((s) => (
            <ScheduleSlotRow key={s.timeWindow} slot={s} />
          ))}
        </div>
      </SectionCard>
    </div>
  );
});
