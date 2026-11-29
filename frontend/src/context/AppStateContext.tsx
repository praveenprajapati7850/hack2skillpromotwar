import { createContext, useContext } from 'react';
import type {
  AirQualitySnapshot,
  Clock,
  HouseholdPledge,
  HouseholdProfile,
  LocationPoint,
  NavTabId,
  TransportModeId,
} from '@vayu/shared';

/** Read-only slice of global application state exposed via `AppStateContext`. */
export interface AppStateValue {
  readonly activeTab: NavTabId;
  readonly mobileMenuOpen: boolean;
  readonly locationModalOpen: boolean;
  readonly location: LocationPoint;
  readonly profile: HouseholdProfile;
  readonly pledges: readonly HouseholdPledge[];
  readonly snapshot: AirQualitySnapshot | null;
  readonly loading: boolean;
  readonly error: string | null;
  readonly statusAnnouncement: string;
  readonly simBaseline: TransportModeId;
  readonly simTarget: TransportModeId;
  readonly simDistanceKm: number;
  readonly simTripsPerWeek: number;
  readonly clock: Clock;
}

/** React context holding immutable application state values. */
export const AppStateContext = createContext<AppStateValue | null>(null);

/** Reads the current global application state slice. */
export function useAppState(): AppStateValue {
  const ctx = useContext(AppStateContext);
  if (!ctx) {
    throw new Error('useAppState must be used inside an AppProvider.');
  }
  return ctx;
}
