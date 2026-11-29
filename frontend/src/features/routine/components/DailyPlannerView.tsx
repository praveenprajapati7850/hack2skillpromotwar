import { useCallback, type FormEvent } from 'react';
import { SectionCard } from '../../../components/SectionCard';
import { useAppActions, useAppState } from '../../../context/AppContext';
import { useDailyRoutine } from '../hooks/useDailyRoutine';
import { PlannerProfileForm } from './PlannerProfileForm';
import { RoutinePlanOutput } from './RoutinePlanOutput';

const PILLARS = [
  [
    '1. Why This',
    'Cites the exact dominant pollutant and CPCB category affecting your area.',
  ],
  [
    '2. Why Now',
    'Ranks contiguous forecast hours using sensitivity-adjusted thresholds — never treats lower exposure as medical clearance.',
  ],
  [
    '3. Quantified Impact',
    'Reports modelled particulate differences and operational CO₂ deltas — omitting exposure numbers when ambient PM2.5 is missing.',
  ],
] as const;

function EmptyPlannerState(p: { cityName: string; aqiBadge: string }) {
  return (
    <SectionCard className="flex h-full flex-col justify-center p-8">
      <h2 className="text-lg font-semibold text-slate-900">
        Evidence-Backed Daily Routine &amp; &ldquo;Why This, Why Now?&rdquo;
      </h2>
      <p className="mt-2 max-w-xl text-sm leading-relaxed text-slate-700">
        Configure your household profile on the left and generate a forecast-grounded
        schedule for <span className="font-medium text-slate-900">{p.cityName}</span>
        {p.aqiBadge}.
      </p>
      <div className="mt-6 grid grid-cols-1 gap-4 border-t border-slate-100 pt-6 sm:grid-cols-3">
        {PILLARS.map(([title, body]) => (
          <div key={title}>
            <p className="text-xs font-semibold text-slate-900">{title}</p>
            <p className="mt-1 text-xs text-slate-600">{body}</p>
          </div>
        ))}
      </div>
    </SectionCard>
  );
}

function formatAqiBadge(
  aqi: number | null | undefined,
  category: string | undefined,
): string {
  if (aqi === null || aqi === undefined) return '';
  return ` (current CPCB AQI ${aqi} · ${category})`;
}

function usePlannerController() {
  const { location, snapshot, profile } = useAppState();
  const { updateProfile, announceStatus } = useAppActions();
  const routine = useDailyRoutine(location, profile, announceStatus);
  const onSubmit = useCallback(
    (e: FormEvent) => {
      e.preventDefault();
      void routine.generate();
    },
    [routine],
  );
  const aqiBadge = formatAqiBadge(snapshot?.cpcb.aqi, snapshot?.cpcb.category);
  return { location, profile, routine, updateProfile, onSubmit, aqiBadge };
}

/** Daily Planner view pairing the household profile form with the forecast-grounded schedule generator. */
export function DailyPlannerView() {
  const c = usePlannerController();
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
      <PlannerProfileForm
        locationName={c.location.name}
        profile={c.profile}
        loading={c.routine.loading}
        error={c.routine.error}
        onUpdateProfile={c.updateProfile}
        onSubmit={c.onSubmit}
      />
      <div className="space-y-6 lg:col-span-7" aria-busy={c.routine.loading}>
        {c.routine.result ? (
          <RoutinePlanOutput result={c.routine.result} />
        ) : (
          <EmptyPlannerState cityName={c.location.name} aqiBadge={c.aqiBadge} />
        )}
      </div>
    </div>
  );
}

export default DailyPlannerView;
