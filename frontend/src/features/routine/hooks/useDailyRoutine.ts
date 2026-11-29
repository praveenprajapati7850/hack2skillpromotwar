import { useCallback, useEffect, useRef, useState } from 'react';
import type {
  HouseholdProfile,
  LocationPoint,
  RoutineGenerationResponse,
} from '@vayu/shared';
import { generateRoutineApi } from '../../../services/apiClient';

/** Return value of `useDailyRoutine`. */
export interface DailyRoutineState {
  result: RoutineGenerationResponse | null;
  loading: boolean;
  error: string | null;
  generate: () => Promise<void>;
  reset: () => void;
}

interface ScopedRoutineState {
  locationKey: string;
  result: RoutineGenerationResponse | null;
  loading: boolean;
  error: string | null;
}

const makeEmptyState = (locationKey: string, loading = false): ScopedRoutineState => ({
  locationKey,
  result: null,
  loading,
  error: null,
});

async function runRoutineRequest(p: {
  location: LocationPoint;
  locationKey: string;
  profile: HouseholdProfile;
  signal: AbortSignal;
  setState: (s: ScopedRoutineState) => void;
  onStatusMessage?: ((msg: string) => void) | undefined;
}) {
  try {
    const res = await generateRoutineApi(p.location, p.profile, p.signal);
    if (p.signal.aborted) return;
    p.setState({ locationKey: p.locationKey, result: res, loading: false, error: null });
    p.onStatusMessage?.(
      `Generated personalized routine for ${res.groundedFacts.locationName}.`,
    );
  } catch (err) {
    if (p.signal.aborted) return;
    const msg = err instanceof Error ? err.message : 'Unable to generate daily routine.';
    p.setState({ locationKey: p.locationKey, result: null, loading: false, error: msg });
    p.onStatusMessage?.(`Routine generation failed: ${msg}`);
  }
}

function readScopedState(state: ScopedRoutineState, locationKey: string) {
  const cur = state.locationKey === locationKey;
  return {
    result: cur ? state.result : null,
    loading: cur ? state.loading : false,
    error: cur ? state.error : null,
  };
}

function useAbortControllerRef() {
  const ref = useRef<AbortController | null>(null);
  useEffect(() => () => ref.current?.abort(), []);
  const abort = useCallback(() => ref.current?.abort(), []);
  const next = useCallback(() => {
    ref.current?.abort();
    const ctrl = new AbortController();
    ref.current = ctrl;
    return ctrl;
  }, []);
  return { abort, next };
}

/** Manages abort-safe daily routine generation and invalidates plans on city change. */
export function useDailyRoutine(
  location: LocationPoint,
  profile: HouseholdProfile,
  onStatusMessage?: (msg: string) => void,
): DailyRoutineState {
  const locationKey = `${location.id}:${location.lat}:${location.lon}`;
  const [state, setState] = useState<ScopedRoutineState>(() =>
    makeEmptyState(locationKey),
  );
  const { abort, next } = useAbortControllerRef();
  const reset = useCallback(() => {
    abort();
    setState(makeEmptyState(locationKey));
  }, [abort, locationKey]);
  const generate = useCallback(async () => {
    const ctrl = next();
    setState(makeEmptyState(locationKey, true));
    await runRoutineRequest({
      location,
      locationKey,
      profile,
      signal: ctrl.signal,
      setState,
      onStatusMessage,
    });
  }, [location, locationKey, next, onStatusMessage, profile]);
  return { ...readScopedState(state, locationKey), generate, reset };
}
