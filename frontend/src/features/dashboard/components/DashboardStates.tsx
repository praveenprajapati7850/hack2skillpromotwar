import { RefreshCw } from 'lucide-react';
import type { AirQualitySnapshot } from '@vayu/shared';
import { StatusBanner } from '../../../components/StatusBanner';
import { formatReadableTimestamp } from '../../../utils/aqiStyles';

const RETRY_BTN_CLS =
  'inline-flex min-h-11 items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium whitespace-nowrap text-white hover:bg-teal-800';
const SWITCH_BTN_CLS =
  'min-h-11 rounded-lg border border-slate-300 bg-white px-4 py-2 text-sm font-medium whitespace-nowrap text-slate-700 hover:bg-slate-50';
const STALE_SNAP_MSG =
  'This snapshot was fetched more than 20 minutes ago. Click Refresh to check for updated atmospheric data.';

/** Loading placeholder skeleton displayed while initial air-quality data loads. */
export function DashboardSkeleton() {
  return (
    <output
      className="block space-y-6"
      aria-busy="true"
      aria-label="Loading air quality data"
    >
      <div className="h-52 animate-pulse rounded-xl border border-slate-200 bg-white" />
      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white lg:col-span-2" />
        <div className="h-64 animate-pulse rounded-xl border border-slate-200 bg-white" />
      </div>
    </output>
  );
}

/** Error fallback card displayed when no air-quality snapshot is available. */
export function DashboardErrorState(p: {
  error: string;
  onRetry: () => void;
  onSwitchCity: () => void;
}) {
  return (
    <section className="rounded-xl border border-rose-200 bg-white p-8" role="alert">
      <h2 className="text-lg font-semibold text-slate-900">
        Unable to load air-quality forecast
      </h2>
      <p className="mt-2 max-w-2xl text-sm text-slate-700">{p.error}</p>
      <p className="mt-2 text-xs text-slate-600">
        VayuSaathi AI never substitutes fabricated live AQI values when upstream providers
        are unreachable.
      </p>
      <div className="mt-5 flex flex-wrap gap-3">
        <button type="button" onClick={p.onRetry} className={RETRY_BTN_CLS}>
          <RefreshCw aria-hidden="true" className="h-4 w-4" />
          Retry Data Fetch
        </button>
        <button type="button" onClick={p.onSwitchCity} className={SWITCH_BTN_CLS}>
          Switch City
        </button>
      </div>
    </section>
  );
}

/** Displays refresh failure alerts and stale-sensor warnings above the dashboard. */
export function DashboardWarnings(p: {
  error: string | null;
  snapshot: AirQualitySnapshot;
  stale: boolean;
}) {
  const warnings = [
    ...(p.stale ? [STALE_SNAP_MSG] : []),
    ...p.snapshot.staleDataWarnings,
  ];
  const ts = formatReadableTimestamp(p.snapshot.fetchedAtIso);
  return (
    <>
      {p.error && (
        <StatusBanner variant="warning" urgent>
          Refresh could not complete ({p.error}). Showing last validated snapshot from{' '}
          <span className="font-mono">{ts}</span>.
        </StatusBanner>
      )}
      {warnings.length > 0 && (
        <StatusBanner variant="warning">
          {warnings.map((w) => (
            <p key={w} className="mt-1 first:mt-0">
              {w}
            </p>
          ))}
        </StatusBanner>
      )}
    </>
  );
}
