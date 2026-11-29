import type { RoutineGenerationResponse } from '@vayu/shared';

type DecisionCardItem = RoutineGenerationResponse['plan']['whyThisWhyNowCards'][number];

const DL_BOX =
  'mt-3 grid grid-cols-1 gap-3 rounded-lg border border-slate-200 bg-slate-50 p-3 text-xs sm:grid-cols-3';

function FieldGrid(p: {
  items: readonly (readonly [string, string, boolean?])[];
  boxed?: boolean;
}) {
  return (
    <dl className={p.boxed ? DL_BOX : 'mt-3 grid grid-cols-1 gap-4 sm:grid-cols-3'}>
      {p.items.map(([label, text, hi]) => {
        const dtCls = p.boxed
          ? 'font-semibold text-slate-800'
          : `text-xs font-medium ${hi ? 'text-teal-800' : 'text-slate-700'}`;
        const ddCls = p.boxed
          ? 'mt-0.5 leading-relaxed text-slate-700'
          : `mt-1 text-xs leading-relaxed ${hi ? 'font-medium text-slate-900' : 'text-slate-800'}`;
        return (
          <div key={label}>
            <dt className={dtCls}>{label}</dt>
            <dd className={ddCls}>{text}</dd>
          </div>
        );
      })}
    </dl>
  );
}

/** Single "Why This, Why Now?" decision card displaying evidence, fit, and limitations. */
export function RoutineDecisionCard(p: { card: DecisionCardItem; index: number }) {
  const { card: c, index } = p;
  const top: readonly (readonly [string, string, boolean?])[] = [
    ['Why this?', c.whyThis],
    ['Why now?', c.whyNow],
    ['What is the impact?', c.whatIsImpact, true],
  ];
  const meta: readonly (readonly [string, string])[] = [
    ['Household Fit', c.householdFit],
    ['Assumptions', c.assumptions],
    ['Uncertainty & Limitations', c.limitations],
  ];
  return (
    <article className="py-5 first:pt-0 last:pb-0">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <h4 className="text-sm font-semibold text-slate-900">
          {String(index + 1).padStart(2, '0')}. {c.actionTitle}
        </h4>
        <span className="text-xs font-medium text-slate-700">
          Priority: {c.priority} · Confidence: {c.confidenceLevel} · {c.evidenceBasis}
        </span>
      </div>
      <FieldGrid items={top} />
      <FieldGrid boxed items={meta} />
    </article>
  );
}
