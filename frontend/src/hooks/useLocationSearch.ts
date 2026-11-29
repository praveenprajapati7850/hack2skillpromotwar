import { useEffect, useMemo, useState } from 'react';
import { PRESET_LOCATIONS, type LocationPoint } from '@vayu/shared';
import { searchLocationsApi } from '../services/apiClient';
import { useDebouncedValue } from './useDebouncedValue';

const SEARCH_DEBOUNCE_MS = 250;
const FALLBACK_SEARCH_ERR =
  'Location search is temporarily unavailable. Choose a preset city below.';

function filterPresets(items: readonly LocationPoint[], query: string): LocationPoint[] {
  const q = query.toLowerCase();
  return items.filter(
    (loc) =>
      loc.name.toLowerCase().startsWith(q) || loc.region.toLowerCase().startsWith(q),
  );
}

function mergeUniqueLocations(
  primary: readonly LocationPoint[],
  secondary: readonly LocationPoint[],
): LocationPoint[] {
  // Preserve primary ordering and deduplicate overlapping preset entries in one pass.
  const byId = new Map<string, LocationPoint>();
  for (const item of primary) byId.set(item.id, item);
  for (const item of secondary) if (!byId.has(item.id)) byId.set(item.id, item);
  return [...byId.values()];
}

function formatSearchStatus(trimmedLen: number, loading: boolean, count: number): string {
  if (trimmedLen < 2) return 'Major Indian Cities';
  if (loading) return 'Searching locations...';
  return `${count} matching location${count === 1 ? '' : 's'}`;
}

function useRemoteLocationFetch(isOpen: boolean, debounced: string) {
  const [remote, setRemote] = useState<LocationPoint[]>([]);
  const [presets, setPresets] = useState<readonly LocationPoint[]>(PRESET_LOCATIONS);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  useEffect(() => {
    if (!isOpen) return;
    const ctrl = new AbortController();
    queueMicrotask(() => {
      if (ctrl.signal.aborted) return;
      setLoading(true);
      setError(null);
    });
    searchLocationsApi(debounced.trim(), ctrl.signal)
      .then((res) => {
        if (ctrl.signal.aborted) return;
        setRemote(res.results);
        if (res.presets.length > 0) setPresets(res.presets);
      })
      .catch((err: unknown) => {
        if (ctrl.signal.aborted) return;
        setRemote([]);
        setError(err instanceof Error ? err.message : FALLBACK_SEARCH_ERR);
      })
      .finally(() => !ctrl.signal.aborted && setLoading(false));
    return () => ctrl.abort();
  }, [isOpen, debounced]);
  return { remote, presets, loading, error };
}

/** Return shape of `useLocationSearch`. */
export interface UseLocationSearchResult {
  query: string;
  setQuery: (next: string) => void;
  displayedList: readonly LocationPoint[];
  loading: boolean;
  error: string | null;
  statusText: string;
}

/** Filters preset cities locally and merges debounced remote geocoding results. */
export function useLocationSearch(isOpen: boolean): UseLocationSearchResult {
  const [query, setQuery] = useState('');
  const debounced = useDebouncedValue(query, SEARCH_DEBOUNCE_MS);
  const { remote, presets, loading, error } = useRemoteLocationFetch(isOpen, debounced);
  const trimmed = query.trim();
  const local = useMemo(
    () => (trimmed.length >= 1 ? filterPresets(presets, trimmed) : [...presets]),
    [presets, trimmed],
  );
  const displayedList = useMemo(
    () => (trimmed.length < 2 ? local : mergeUniqueLocations(remote, local)),
    [local, remote, trimmed.length],
  );
  const statusText = formatSearchStatus(trimmed.length, loading, displayedList.length);
  return { query, setQuery, displayedList, loading, error, statusText };
}
