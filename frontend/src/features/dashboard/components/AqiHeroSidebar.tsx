import { ArrowRight } from 'lucide-react';
import type { AirQualitySnapshot, WeatherContext } from '@vayu/shared';
import { formatReadableTimestamp } from '../../../utils/aqiStyles';

const PLAN_BTN_CLS =
  'inline-flex min-h-11 items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-teal-800';
const SIDEBAR_CLS =
  'flex flex-col justify-between gap-4 border-t border-slate-100 pt-4 lg:w-80 lg:border-t-0 lg:border-l lg:pt-0 lg:pl-6';

function WeatherMetricsGrid({ w }: { w: WeatherContext }) {
  const items = [
    ['Temp', w.temperatureC !== null ? `${w.temperatureC}°C` : '—'],
    ['Humidity', w.humidityPct !== null ? `${w.humidityPct}%` : '—'],
    ['Wind', w.windSpeedKmh !== null ? `${w.windSpeedKmh} km/h` : '—'],
  ] as const;
  return (
    <dl className="grid grid-cols-3 gap-3 text-center">
      {items.map(([label, val]) => (
        <div key={label}>
          <dt className="text-xs text-slate-600">{label}</dt>
          <dd className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
            {val}
          </dd>
        </div>
      ))}
    </dl>
  );
}

/** Displays surface weather metrics, provenance timestamp, and Daily Planner navigation CTA. */
export function HeroWeatherSidebar(p: {
  snapshot: AirQualitySnapshot;
  onNavigatePlanner: () => void;
}) {
  return (
    <div className={SIDEBAR_CLS}>
      <WeatherMetricsGrid w={p.snapshot.weather} />
      <div className="space-y-1 text-xs text-slate-600">
        <p className="truncate" title={p.snapshot.sourceLabel}>
          Source:{' '}
          <span className="font-medium text-slate-800">{p.snapshot.sourceLabel}</span>
        </p>
        <p>
          Updated:{' '}
          <span className="font-mono text-slate-800 tabular-nums">
            {formatReadableTimestamp(p.snapshot.fetchedAtIso)}
          </span>
        </p>
      </div>
      <button type="button" onClick={p.onNavigatePlanner} className={PLAN_BTN_CLS}>
        Generate Personalized Daily Plan{' '}
        <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
    </div>
  );
}
