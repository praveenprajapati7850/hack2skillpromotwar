import { memo } from 'react';
import type { WhatIfScenarioResult } from '@vayu/shared';
import { SectionCard } from '../../../components/SectionCard';
import { ComparisonBarPair } from './ComparisonBarPair';
import { SimulatorMetricGrid } from './SimulatorMetricCards';

interface SimulatorImpactCardProps {
  locationName: string;
  ambientPm25: number | null;
  sim: WhatIfScenarioResult;
}

const MIN_AXIS_CO2 = 0.1;
const MIN_AXIS_PM25 = 1;

function ImpactBarSection({ sim }: { sim: WhatIfScenarioResult }) {
  const [b, t] = [sim.baselineRow, sim.targetRow];
  const maxCo2 = Math.max(b.co2Kg, t.co2Kg, MIN_AXIS_CO2);
  const [bPm, tPm] = [b.inhaledPm25Ug, t.inhaledPm25Ug];
  const maxPm = Math.max(bPm ?? 0, tPm ?? 0, MIN_AXIS_PM25);
  return (
    <div className="space-y-5 border-t border-slate-200 pt-5">
      <ComparisonBarPair
        title="Per-Trip Operational CO₂ (kg)"
        summaryText={`${b.co2Kg} kg → ${t.co2Kg} kg`}
        baselineLabel={b.label}
        targetLabel={t.label}
        baselinePct={(b.co2Kg / maxCo2) * 100}
        targetPct={(t.co2Kg / maxCo2) * 100}
        targetFillHex="#0f766e"
      />
      {bPm !== null && tPm !== null && (
        <ComparisonBarPair
          title="Per-Trip Modelled Inhaled PM2.5 (µg)"
          summaryText={`${bPm} µg → ${tPm} µg`}
          baselineLabel={b.label}
          targetLabel={t.label}
          baselinePct={(bPm / maxPm) * 100}
          targetPct={(tPm / maxPm) * 100}
          targetFillHex={tPm <= bPm ? '#0f766e' : '#b45309'}
        />
      )}
    </div>
  );
}

function ImpactHeader({
  sim,
  locationName,
  pmLabel,
}: {
  sim: WhatIfScenarioResult;
  locationName: string;
  pmLabel: string;
}) {
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-2">
      <div>
        <h2 className="text-base font-semibold text-slate-900">
          Quantified Shift Trade-Offs
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Comparing <strong className="text-slate-800">{sim.baselineRow.label}</strong> →{' '}
          <strong className="text-slate-800">{sim.targetRow.label}</strong>
        </p>
      </div>
      <span className="font-mono text-xs text-slate-600 tabular-nums">
        {locationName} PM2.5: {pmLabel}
      </span>
    </div>
  );
}

function ImpactAssumptions({ assumptions }: { assumptions: readonly string[] }) {
  return (
    <div className="border-t border-slate-100 pt-3">
      <p className="text-xs font-semibold text-slate-700">
        Accounting Boundary &amp; Assumptions
      </p>
      <ul className="mt-1.5 list-disc space-y-1 pl-4 text-xs text-slate-600">
        {assumptions.map((note) => (
          <li key={note}>{note}</li>
        ))}
      </ul>
    </div>
  );
}

/** Displays quantified weekly, monthly, and annual CO₂, PM2.5, and travel-time deltas. */
export const SimulatorImpactCard = memo(function SimulatorImpactCard(
  p: SimulatorImpactCardProps,
) {
  const { sim } = p;
  const pmLabel = p.ambientPm25 !== null ? `${p.ambientPm25} µg/m³` : 'Unavailable';
  return (
    <SectionCard className="space-y-6 lg:col-span-7">
      <ImpactHeader sim={sim} locationName={p.locationName} pmLabel={pmLabel} />
      <SimulatorMetricGrid sim={sim} />
      <ImpactBarSection sim={sim} />
      <ImpactAssumptions assumptions={sim.assumptions} />
    </SectionCard>
  );
});
