import type { AirQualitySnapshot, LocationPoint } from '@vayu/shared';
import { useCallback, useEffect, useRef, useState } from 'react';
import { fetchAirQualityApi } from '@/services/apiClient';

function formatLoadedAnnouncement(data: AirQualitySnapshot): string {
  const index =
    data.cpcb.aqi !== null
      ? `AQI ${data.cpcb.aqi}, ${data.cpcb.category}`
      : data.cpcb.category;
  return `Loaded ${data.location.name} air quality: ${index}.`;
}

/** Options configuring `useAirQualitySnapshot`. */
export interface UseAirQualitySnapshotOptions {
  readonly location: LocationPoint;
  readonly initialSnapshot: AirQualitySnapshot | null;
  readonly skipInitialFetch: boolean;
  readonly onAnnounce: (message: string) => void;
}

/** Return contract of `useAirQualitySnapshot`. */
export interface UseAirQualitySnapshotResult {
  readonly snapshot: AirQualitySnapshot | null;
  readonly isLoading: boolean;
  readonly error: string | null;
  readonly beginLocationTransition: () => void;
  readonly refreshSnapshot: (bypassCache?: boolean) => Promise<void>;
}

async function runAirFetch(p: {
  target: LocationPoint;
  bypassCache: boolean;
  signal: AbortSignal;
  isCurrent: () => boolean;
  onSuccess: (data: AirQualitySnapshot) => void;
  onError: (msg: string) => void;
}) {
  try {
    const data = await fetchAirQualityApi(p.target, p.bypassCache, p.signal);
    if (!p.signal.aborted && p.isCurrent()) p.onSuccess(data);
  } catch (err: unknown) {
    if (p.signal.aborted || !p.isCurrent()) return;
    p.onError(
      err instanceof Error
        ? err.message
        : 'Unable to reach air-quality forecast service.',
    );
  }
}

function useAirFetcher(
  onSuccess: (d: AirQualitySnapshot) => void,
  onError: (m: string) => void,
) {
  const activeRef = useRef<AbortController | null>(null);
  const seqRef = useRef(0);
  return useCallback(
    (target: LocationPoint, bypassCache: boolean) => {
      activeRef.current?.abort();
      const ctrl = new AbortController();
      activeRef.current = ctrl;
      const reqId = ++seqRef.current;
      const promise = runAirFetch({
        target,
        bypassCache,
        signal: ctrl.signal,
        isCurrent: () => reqId === seqRef.current,
        onSuccess,
        onError,
      });
      return { ctrl, promise };
    },
    [onError, onSuccess],
  );
}

function useSnapshotCallbacks(
  onAnnounce: (msg: string) => void,
  setSnapshot: (d: AirQualitySnapshot) => void,
  setIsLoading: (v: boolean) => void,
  setError: (e: string | null) => void,
) {
  const onSuccess = useCallback(
    (d: AirQualitySnapshot) => {
      setSnapshot(d);
      setError(null);
      setIsLoading(false);
      onAnnounce(formatLoadedAnnouncement(d));
    },
    [onAnnounce, setError, setIsLoading, setSnapshot],
  );
  const onError = useCallback(
    (m: string) => {
      setError(m);
      setIsLoading(false);
      onAnnounce(`Air quality update failed: ${m}`);
    },
    [onAnnounce, setError, setIsLoading],
  );
  return { onSuccess, onError };
}

function useSnapshotState(p: UseAirQualitySnapshotOptions) {
  const [snapshot, setSnapshot] = useState<AirQualitySnapshot | null>(p.initialSnapshot);
  const [isLoading, setIsLoading] = useState(
    !p.skipInitialFetch && p.initialSnapshot === null,
  );
  const [error, setError] = useState<string | null>(null);
  const beginLocationTransition = useCallback(() => {
    setIsLoading(true);
    setError(null);
  }, []);
  const callbacks = useSnapshotCallbacks(
    p.onAnnounce,
    setSnapshot,
    setIsLoading,
    setError,
  );
  return { snapshot, isLoading, error, beginLocationTransition, ...callbacks };
}

/** Fetches live air-quality snapshots with AbortController cancellation and sequence guards. */
export function useAirQualitySnapshot(
  p: UseAirQualitySnapshotOptions,
): UseAirQualitySnapshotResult {
  const st = useSnapshotState(p);
  const executeFetch = useAirFetcher(st.onSuccess, st.onError);
  useEffect(() => {
    if (p.skipInitialFetch) return;
    const { ctrl } = executeFetch(p.location, false);
    return () => ctrl.abort();
  }, [executeFetch, p.location, p.skipInitialFetch]);
  const refreshSnapshot = useCallback(
    async (bypass = true) => {
      st.beginLocationTransition();
      await executeFetch(p.location, bypass).promise;
    },
    [executeFetch, p.location, st],
  );
  return {
    snapshot: st.snapshot,
    isLoading: st.isLoading,
    error: st.error,
    beginLocationTransition: st.beginLocationTransition,
    refreshSnapshot,
  };
}
