import { useAppActions, useAppState } from '../../../context/AppContext';
import { useWhatIfComparison } from '../../../hooks/useExposureComparison';
import { useAirAnalytics } from '../../dashboard/hooks/useAirAnalytics';
import { SimulatorControlsCard } from './SimulatorControlsCard';
import { SimulatorImpactCard } from './SimulatorImpactCard';

const DEFAULT_WINDOW_HOURS = 2;

function useSimulatorViewProps() {
  const s = useAppState();
  const a = useAppActions();
  const { ambientPm25 } = useAirAnalytics(
    s.snapshot,
    s.profile.sensitivityGroups,
    DEFAULT_WINDOW_HOURS,
    s.clock,
  );
  const sim = useWhatIfComparison({
    distanceKm: s.simDistanceKm,
    tripsPerWeek: s.simTripsPerWeek,
    baselineMode: s.simBaseline,
    targetMode: s.simTarget,
    ambientPm25,
  });
  return { s, a, ambientPm25, sim };
}

/** Interactive What-If Lifestyle Shift Simulator comparing baseline and alternative commute modes. */
export function WhatIfSimulatorView() {
  const { s, a, ambientPm25, sim } = useSimulatorViewProps();
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <SimulatorControlsCard
          {...s}
          onChangeBaseline={a.setSimBaseline}
          onChangeTarget={a.setSimTarget}
          onChangeDistanceKm={a.setSimDistanceKm}
          onChangeTripsPerWeek={a.setSimTripsPerWeek}
        />
        <SimulatorImpactCard
          locationName={s.snapshot?.location.name ?? 'Selected Location'}
          ambientPm25={ambientPm25}
          sim={sim}
        />
      </div>
    </div>
  );
}

export default WhatIfSimulatorView;
