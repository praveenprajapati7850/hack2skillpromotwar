import { memo, useMemo } from 'react';
import { Check } from 'lucide-react';
import type { HouseholdPledge } from '@vayu/shared';
import { SectionCard } from '../../../components/SectionCard';
import { AddPledgeForm } from './AddPledgeForm';

const BOX_BASE =
  'mt-0.5 flex h-5 w-5 shrink-0 items-center justify-center rounded border transition-colors';

interface PledgeTrackerCardProps {
  pledges: readonly HouseholdPledge[];
  onTogglePledge: (id: string) => void;
  onAddPledge: (title: string, category: HouseholdPledge['category']) => void;
}

function PledgeRow(p: { item: HouseholdPledge; onToggle: (id: string) => void }) {
  const { item, onToggle } = p;
  const boxCls = item.completed
    ? 'border-teal-700 bg-teal-700 text-white'
    : 'border-slate-300 bg-white';
  const titleCls = item.completed ? 'text-slate-500 line-through' : 'text-slate-900';
  return (
    <div className="flex items-start justify-between gap-4 py-3.5 first:pt-0">
      <button
        type="button"
        aria-pressed={item.completed}
        onClick={() => onToggle(item.id)}
        className="flex min-h-11 flex-1 items-start gap-3 text-left"
      >
        <span className={`${BOX_BASE} ${boxCls}`}>
          {item.completed && <Check aria-hidden="true" className="h-3.5 w-3.5" />}
        </span>
        <div>
          <p className={`text-sm font-medium ${titleCls}`}>{item.title}</p>
          <p className="mt-0.5 text-xs text-slate-600">
            {item.category} · {item.estimatedCo2Impact}
          </p>
        </div>
      </button>
    </div>
  );
}

/** Locally persisted household clean-air pledge tracker and custom pledge creation form. */
export const PledgeTrackerCard = memo(function PledgeTrackerCard(
  p: PledgeTrackerCardProps,
) {
  const count = useMemo(() => p.pledges.filter((x) => x.completed).length, [p.pledges]);
  return (
    <SectionCard className="space-y-5">
      <div className="flex flex-wrap items-baseline justify-between gap-2">
        <div>
          <h2 className="text-base font-semibold text-slate-900">
            Household Clean-Air Pledges
          </h2>
          <p className="mt-0.5 text-xs text-slate-600">
            Actionable habits stored locally on this device to reduce household emissions
            and daily exposure.
          </p>
        </div>
        <span className="font-mono text-xs font-medium text-teal-800 tabular-nums">
          {count} / {p.pledges.length} Active
        </span>
      </div>
      <div className="divide-y divide-slate-200">
        {p.pledges.map((item) => (
          <PledgeRow key={item.id} item={item} onToggle={p.onTogglePledge} />
        ))}
      </div>
      <AddPledgeForm onAdd={p.onAddPledge} />
    </SectionCard>
  );
});
