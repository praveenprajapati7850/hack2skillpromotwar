import type { WhatIfScenarioResult } from '@vayu/shared';

function MetricBox(p: { title: string; main: string; mainCls: string; sub: string }) {
  return (
    <div className="rounded-lg border border-slate-200 bg-slate-50/70 p-4">
      <p className="text-xs font-medium text-slate-600">{p.title}</p>
      <p className={`mt-1 font-mono text-2xl font-bold tabular-nums ${p.mainCls}`}>
        {p.main}
      </p>
      <p className="mt-1 font-mono text-xs text-slate-600 tabular-nums">{p.sub}</p>
    </div>
  );
}

function formatPmBox(sim: WhatIfScenarioResult) {
  const d = sim.weeklyInhaledPm25DeltaUg;
  if (d === null) {
    return {
      title: 'Weekly Modelled Inhaled PM2.5 Delta',
      main: 'Unavailable',
      mainCls: 'text-slate-600 text-sm',
      sub: sim.exposureUnavailableReason ?? '',
    };
  }
  const pct = sim.inhaledExposureChangePct;
  const pctSign = pct !== null && pct > 0 ? '+' : '';
  return {
    title: 'Weekly Modelled Inhaled PM2.5 Delta',
    main: `${d > 0 ? '+' : ''}${d} µg`,
    mainCls: d <= 0 ? 'text-teal-800' : 'text-amber-800',
    sub: `${pctSign}${pct}% vs baseline`,
  };
}

/** Three-column summary row for weekly CO₂, PM2.5 exposure, and travel time deltas. */
export function SimulatorMetricGrid({ sim }: { sim: WhatIfScenarioResult }) {
  const co2Save = sim.weeklyCo2SavedKg >= 0;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
      <MetricBox
        title="Weekly Operational CO₂ Delta"
        main={`${co2Save ? '-' : '+'}${Math.abs(sim.weeklyCo2SavedKg)} kg`}
        mainCls={co2Save ? 'text-teal-800' : 'text-amber-800'}
        sub={`${sim.monthlyCo2SavedKg} kg/mo · ${sim.annualCo2SavedKg} kg/yr saved`}
      />
      <MetricBox {...formatPmBox(sim)} />
      <MetricBox
        title="Weekly Travel Time Delta"
        main={`${sim.weeklyTimeDeltaMinutes > 0 ? '+' : ''}${sim.weeklyTimeDeltaMinutes} min`}
        mainCls="text-slate-900"
        sub={`${sim.baselineRow.durationMinutes}m → ${sim.targetRow.durationMinutes}m / trip`}
      />
    </div>
  );
}
