import { useCallback, useMemo, useState, type ReactNode } from 'react';
import {
  systemClock,
  type AirQualitySnapshot,
  type Clock,
  type LocationPoint,
  type NavTabId,
} from '@vayu/shared';
import { useAirQualitySnapshot } from '../hooks/useAirQualitySnapshot';
import { useSimulatorState } from '../hooks/useSimulatorState';
import {
  AppActionsContext,
  useAppActions,
  type AppActionsValue,
} from './AppActionsContext';
import { AppStateContext, useAppState, type AppStateValue } from './AppStateContext';
import {
  useAirQualityState,
  useCurrentPm25,
  useSimulatorState as useSimSlice,
} from './selectors';
import { useHouseholdStorage } from './useHouseholdStorage';

export type { AppActionsValue, AppStateValue };
export type AppContextValue = AppStateValue & AppActionsValue;
export {
  useAirQualityState,
  useAppActions,
  useAppState,
  useCurrentPm25,
  useSimSlice as useSimulatorState,
};

/** Convenience hook combining read state and stable actions when both are needed. */
export function useAppContext(): AppContextValue {
  const state = useAppState();
  const actions = useAppActions();
  return useMemo(() => ({ ...state, ...actions }), [state, actions]);
}

export interface AppProviderProps {
  children: ReactNode;
  initialLocation?: LocationPoint;
  initialSnapshot?: AirQualitySnapshot | null;
  initialTab?: NavTabId;
  skipInitialFetch?: boolean;
  clock?: Clock;
}

function useUiNavState(initialTab: NavTabId = 'dashboard') {
  const [activeTab, setActiveTab] = useState<NavTabId>(initialTab);
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [locationModalOpen, setLocationModalOpen] = useState(false);
  const [statusAnnouncement, setStatusAnnouncement] = useState('');
  const announceStatus = useCallback((m: string) => setStatusAnnouncement(m), []);
  return {
    activeTab,
    setActiveTab,
    mobileMenuOpen,
    setMobileMenuOpen,
    locationModalOpen,
    setLocationModalOpen,
    statusAnnouncement,
    announceStatus,
  };
}

function useAirAndSimSlices(
  p: AppProviderProps,
  ui: ReturnType<typeof useUiNavState>,
  hh: ReturnType<typeof useHouseholdStorage>,
) {
  const air = useAirQualitySnapshot({
    location: hh.location,
    initialSnapshot: p.initialSnapshot ?? null,
    skipInitialFetch: p.skipInitialFetch ?? false,
    onAnnounce: ui.announceStatus,
  });
  const sim = useSimulatorState(
    hh.profile.commuteMode,
    hh.profile.commuteDistanceKm,
    ui.setActiveTab,
    ui.announceStatus,
  );
  const selectLocation = useCallback(
    (loc: LocationPoint) => {
      air.beginLocationTransition();
      hh.commitLocation(loc);
      ui.setLocationModalOpen(false);
    },
    [air, hh, ui],
  );
  return { air, sim, selectLocation };
}

function useProviderSlices(p: AppProviderProps) {
  const clock = p.clock ?? systemClock;
  const ui = useUiNavState(p.initialTab);
  const hh = useHouseholdStorage(p.initialLocation, ui.announceStatus, clock);
  const { air, sim, selectLocation } = useAirAndSimSlices(p, ui, hh);
  const stateVal = useMemo(
    () => ({
      ...ui,
      ...hh,
      ...sim,
      snapshot: air.snapshot,
      loading: air.isLoading,
      error: air.error,
      clock,
    }),
    [ui, hh, sim, air.snapshot, air.isLoading, air.error, clock],
  );
  const actionsVal = useMemo(
    () => ({
      ...ui,
      ...hh,
      ...sim,
      selectLocation,
      refreshSnapshot: air.refreshSnapshot,
    }),
    [ui, hh, sim, selectLocation, air.refreshSnapshot],
  );
  return { stateVal, actionsVal };
}

/** Root provider managing active location, live snapshot, household profile, pledges, and What-If state. */
export function AppProvider(p: AppProviderProps) {
  const { stateVal, actionsVal } = useProviderSlices(p);
  return (
    <AppActionsContext.Provider value={actionsVal}>
      <AppStateContext.Provider value={stateVal}>{p.children}</AppStateContext.Provider>
    </AppActionsContext.Provider>
  );
}
