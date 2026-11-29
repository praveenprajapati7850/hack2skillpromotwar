import { useCallback, useState } from 'react';
import type { NavTabId, TransportModeId } from '@vayu/shared';

const DEFAULT_TRIPS_PER_WEEK = 10;

/** State and actions managing the What-If Commute Simulator controls. */
export interface SimulatorState {
  simBaseline: TransportModeId;
  simTarget: TransportModeId;
  simDistanceKm: number;
  simTripsPerWeek: number;
  setSimBaseline: (mode: TransportModeId) => void;
  setSimTarget: (mode: TransportModeId) => void;
  setSimDistanceKm: (km: number) => void;
  setSimTripsPerWeek: (trips: number) => void;
  compareInSimulator: (targetMode: TransportModeId, distKm: number) => void;
}

function useSimulatorFields(initialBaseline: TransportModeId, initialDistanceKm: number) {
  const [simBaseline, setSimBaseline] = useState<TransportModeId>(initialBaseline);
  const [simTarget, setSimTarget] = useState<TransportModeId>('metro-rail');
  const [simDistanceKm, setSimDistanceKm] = useState<number>(initialDistanceKm);
  const [simTripsPerWeek, setSimTripsPerWeek] = useState<number>(DEFAULT_TRIPS_PER_WEEK);
  return {
    simBaseline,
    simTarget,
    simDistanceKm,
    simTripsPerWeek,
    setSimBaseline,
    setSimTarget,
    setSimDistanceKm,
    setSimTripsPerWeek,
  };
}

/** Encapsulates What-If simulator parameters and the deep-link transition action. */
export function useSimulatorState(
  initialBaseline: TransportModeId,
  initialDistanceKm: number,
  onNavigateTab: (tab: NavTabId) => void,
  onAnnounce?: (message: string) => void,
): SimulatorState {
  const fields = useSimulatorFields(initialBaseline, initialDistanceKm);
  const { setSimTarget, setSimDistanceKm } = fields;
  const compareInSimulator = useCallback(
    (targetMode: TransportModeId, distKm: number) => {
      setSimTarget(targetMode);
      if (distKm > 0) setSimDistanceKm(distKm);
      onNavigateTab('simulator');
      onAnnounce?.('Opened What-If Simulator with selected transport mode.');
    },
    [onAnnounce, onNavigateTab, setSimDistanceKm, setSimTarget],
  );
  return { ...fields, compareInSimulator };
}
