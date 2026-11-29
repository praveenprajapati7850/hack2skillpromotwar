import { useCallback, useState } from 'react';
import {
  systemClock,
  type Clock,
  type HouseholdPledge,
  type HouseholdProfile,
  type LocationPoint,
} from '@vayu/shared';
import {
  loadSavedLocation,
  loadSavedPledges,
  loadSavedProfile,
  saveLocation,
  savePledges,
  saveProfile,
} from '../services/storage';
import { createCustomPledge, togglePledgeById } from './pledgeHelpers';

function usePledgeStorage(onAnnounce: (message: string) => void, clock: Clock) {
  const [pledges, setPledges] = useState<HouseholdPledge[]>(loadSavedPledges);
  const togglePledge = useCallback(
    (id: string) => {
      setPledges((prev) => {
        const next = togglePledgeById(prev, id, clock);
        savePledges(next);
        return next;
      });
    },
    [clock],
  );
  const addPledge = useCallback(
    (title: string, category: HouseholdPledge['category']) => {
      setPledges((prev) => {
        const next = [createCustomPledge(title, category, clock), ...prev];
        savePledges(next);
        return next;
      });
      onAnnounce(`Added household pledge: ${title}.`);
    },
    [clock, onAnnounce],
  );
  return { pledges, togglePledge, addPledge };
}

/** Manages persisted location, household profile, and clean-air pledges in `localStorage`. */
export function useHouseholdStorage(
  initialLocation: LocationPoint | undefined,
  onAnnounce: (message: string) => void,
  clock: Clock = systemClock,
) {
  const [location, setLocation] = useState<LocationPoint>(
    () => initialLocation ?? loadSavedLocation(),
  );
  const [profile, setProfile] = useState<HouseholdProfile>(loadSavedProfile);
  const commitLocation = useCallback((next: LocationPoint) => {
    setLocation(next);
    saveLocation(next);
  }, []);
  const updateProfile = useCallback((next: HouseholdProfile) => {
    setProfile(next);
    saveProfile(next);
  }, []);
  const pledgeStore = usePledgeStorage(onAnnounce, clock);
  return { location, profile, commitLocation, updateProfile, ...pledgeStore };
}
