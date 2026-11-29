import type { IndoorConcentrationScenario } from '@vayu/shared';

function ScenarioGrid({ s }: { s: IndoorConcentrationScenario }) {
  const curSub = `Outdoor ${s.outdoorReferencePm25} µg/m³ × ${s.infiltrationFactorUsed} infiltration + ${s.cookingContributionPm25} µg/m³ cooking`;
  const cols = [
    [
      'Modelled Steady-State (Current Setup)',
      `~${s.estimatedIndoorPm25} µg/m³ PM2.5`,
      'text-slate-900',
      curSub,
    ],
    [
      'Modelled With 5 ACH HEPA Filtration',
      `~${s.estimatedWithRecommendedPurifierPm25} µg/m³ PM2.5`,
      'text-teal-800',
      'Assumes sealed room & clean H13 filter',
    ],
  ] as const;
  return (
    <div className="mt-3 grid grid-cols-1 gap-4 sm:grid-cols-2">
      {cols.map(([label, val, cls, sub]) => (
        <div key={label}>
          <p className="text-xs text-slate-600">{label}</p>
          <p className={`mt-0.5 font-mono text-lg font-bold tabular-nums ${cls}`}>
            {val}
          </p>
          <p className="text-xs text-slate-600">{sub}</p>
        </div>
      ))}
    </div>
  );
}

/** Displays modelled steady-state indoor PM2.5 baseline versus 5 ACH HEPA filtration. */
export function IndoorScenarioBox({ s }: { s: IndoorConcentrationScenario }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50 p-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <h3 className="text-xs font-semibold text-slate-900">
          Modelled Indoor Concentration Scenario (Not a Sensor Reading)
        </h3>
        <span className="rounded bg-slate-200 px-2 py-0.5 text-xs font-medium text-slate-800">
          Single-Zone Mass-Balance Model
        </span>
      </div>
      <ScenarioGrid s={s} />
      <p className="mt-3 text-xs text-slate-600">{s.disclaimer}</p>
    </div>
  );
}
