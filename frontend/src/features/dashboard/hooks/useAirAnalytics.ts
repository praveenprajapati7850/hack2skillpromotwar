import { useMemo } from 'react';
import {
  analyzeForecastActivityWindows,
  assessAtmosphericStagnation,
  extractValidAmbientPm25,
  systemClock,
  type ActivityWindowAnalysis,
  type AirQualitySnapshot,
  type AtmosphericStagnationAssessment,
  type Clock,
  type SensitivityGroup,
} from '@vayu/shared';
import { isSnapshotStale } from '../../../utils/aqiStyles';

/** Memoized analytics derived from a single `AirQualitySnapshot`. */
export interface AirAnalyticsResult {
  ambientPm25: number | null;
  windowAnalysis: ActivityWindowAnalysis | null;
  stagnation: AtmosphericStagnationAssessment | null;
  snapshotIsStale: boolean;
}

function useForecastInsights(
  snapshot: AirQualitySnapshot | null,
  groups: readonly SensitivityGroup[],
  windowSizeHours: number,
) {
  const windowAnalysis = useMemo(
    () =>
      snapshot
        ? analyzeForecastActivityWindows(snapshot.hourlyForecast, {
            windowSizeHours,
            sensitivityGroups: [...groups],
          })
        : null,
    [snapshot, groups, windowSizeHours],
  );
  const stagnation = useMemo(
    () =>
      snapshot
        ? assessAtmosphericStagnation(snapshot.weather, snapshot.hourlyForecast)
        : null,
    [snapshot],
  );
  return { windowAnalysis, stagnation };
}

/** Derives memoized PM2.5, activity windows, stagnation risk, and staleness from a snapshot. */
export function useAirAnalytics(
  snapshot: AirQualitySnapshot | null,
  sensitivityGroups: readonly SensitivityGroup[] = [],
  windowSizeHours = 2,
  clock: Clock = systemClock,
): AirAnalyticsResult {
  const ambientPm25 = useMemo(
    () => (snapshot ? extractValidAmbientPm25(snapshot.currentPollutants) : null),
    [snapshot],
  );
  const { windowAnalysis, stagnation } = useForecastInsights(
    snapshot,
    sensitivityGroups,
    windowSizeHours,
  );
  const snapshotIsStale = useMemo(
    () =>
      snapshot ? isSnapshotStale(snapshot.fetchedAtIso, undefined, clock.nowMs()) : false,
    [clock, snapshot],
  );
  return { ambientPm25, windowAnalysis, stagnation, snapshotIsStale };
}
