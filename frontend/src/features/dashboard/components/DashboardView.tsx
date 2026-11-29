import { useCallback, useState } from 'react';
import type {
  ActivityWindowAnalysis,
  AirQualitySnapshot,
  AtmosphericStagnationAssessment,
} from '@vayu/shared';
import { useAppActions, useAppState } from '../../../context/AppContext';
import { useAirAnalytics } from '../hooks/useAirAnalytics';
import { AqiHeroCard } from './AqiHeroCard';
import {
  DashboardErrorState,
  DashboardSkeleton,
  DashboardWarnings,
} from './DashboardStates';
import { ForecastSectionCard } from './ForecastSectionCard';
import { PollutantTable } from './PollutantTable';
import { SourceTransparencyCard } from './SourceTransparencyCard';
import { StagnationCard } from './StagnationCard';

const DEFAULT_WINDOW_HOURS = 2;

function DashboardGrid(p: {
  snapshot: AirQualitySnapshot;
  selectedIdx: number;
  onSelectIndex: (idx: number) => void;
  onIndoor: () => void;
  onCommute: () => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-8 xl:grid-cols-12">
      <ForecastSectionCard
        hourly={p.snapshot.hourlyForecast}
        selectedIndex={p.selectedIdx}
        onSelectIndex={p.onSelectIndex}
      />
      <PollutantTable
        pollutants={p.snapshot.currentPollutants}
        cpcb={p.snapshot.cpcb}
        onNavigateIndoor={p.onIndoor}
        onNavigateCommute={p.onCommute}
      />
    </div>
  );
}

function useDashboardNav() {
  const { setActiveTab } = useAppActions();
  const goIndoor = useCallback(() => setActiveTab('indoor'), [setActiveTab]);
  const goCommute = useCallback(() => setActiveTab('commute'), [setActiveTab]);
  const goPlanner = useCallback(() => setActiveTab('planner'), [setActiveTab]);
  return { goIndoor, goCommute, goPlanner };
}

interface DashboardContentProps {
  snapshot: AirQualitySnapshot;
  loading: boolean;
  error: string | null;
  snapshotIsStale: boolean;
  windowAnalysis: ActivityWindowAnalysis | null;
  stagnation: AtmosphericStagnationAssessment | null;
  selectedIdx: number;
  onSelectIndex: (idx: number) => void;
}

function DashboardHeaderCards(p: DashboardContentProps & { onPlanner: () => void }) {
  return (
    <>
      <DashboardWarnings
        error={p.error}
        snapshot={p.snapshot}
        stale={p.snapshotIsStale}
      />
      <AqiHeroCard
        snapshot={p.snapshot}
        windowAnalysis={p.windowAnalysis}
        onNavigatePlanner={p.onPlanner}
      />
    </>
  );
}

function DashboardContent(p: DashboardContentProps) {
  const nav = useDashboardNav();
  return (
    <div className="space-y-8" aria-busy={p.loading}>
      <DashboardHeaderCards {...p} onPlanner={nav.goPlanner} />
      <DashboardGrid
        snapshot={p.snapshot}
        selectedIdx={p.selectedIdx}
        onSelectIndex={p.onSelectIndex}
        onIndoor={nav.goIndoor}
        onCommute={nav.goCommute}
      />
      {p.stagnation && <StagnationCard stagnation={p.stagnation} />}
      <SourceTransparencyCard snapshot={p.snapshot} />
    </div>
  );
}

function useDashboardData() {
  const { snapshot, loading, error, profile, clock } = useAppState();
  const { refreshSnapshot, setLocationModalOpen } = useAppActions();
  const [selectedIdx, setSelectedIdx] = useState(0);
  const analytics = useAirAnalytics(
    snapshot,
    profile.sensitivityGroups,
    DEFAULT_WINDOW_HOURS,
    clock,
  );
  return {
    snapshot,
    loading,
    error,
    refreshSnapshot,
    setLocationModalOpen,
    selectedIdx,
    setSelectedIdx,
    analytics,
  };
}

/** Air Quality overview dashboard showing CPCB AQI, 24h forecast, pollutants, and stagnation. */
export function DashboardView() {
  const d = useDashboardData();
  if (d.loading && !d.snapshot) return <DashboardSkeleton />;
  if (d.error && !d.snapshot) {
    return (
      <DashboardErrorState
        error={d.error}
        onRetry={() => void d.refreshSnapshot(true)}
        onSwitchCity={() => d.setLocationModalOpen(true)}
      />
    );
  }
  if (!d.snapshot) return null;
  return (
    <DashboardContent
      snapshot={d.snapshot}
      loading={d.loading}
      error={d.error}
      selectedIdx={d.selectedIdx}
      onSelectIndex={d.setSelectedIdx}
      {...d.analytics}
    />
  );
}

export default DashboardView;
