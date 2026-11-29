import { memo } from 'react';
import type { HourlyAirQualityPoint } from '@vayu/shared';
import { ForecastChartSvg } from '../../../components/ForecastChartSvg';
import { getCpcbStyle } from '../../../utils/aqiStyles';

interface ForecastSectionCardProps {
  hourly: readonly HourlyAirQualityPoint[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
}

const SECTION_CLS =
  'min-w-0 rounded-xl border border-slate-200 bg-white p-6 xl:col-span-7';

function ForecastHeader(p: { hour: HourlyAirQualityPoint | undefined }) {
  const { hour } = p;
  return (
    <div className="flex flex-wrap items-baseline justify-between gap-3">
      <div>
        <h2 id="forecast-heading" className="text-base font-semibold text-slate-900">
          24-Hour PM2.5 &amp; Indicative CPCB AQI Trajectory
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Select any hour bar, use the stepper buttons, or open the data table to inspect
          predicted concentration and wind dispersion.
        </p>
      </div>
      {hour && (
        <div className="text-right font-mono text-xs text-slate-700 tabular-nums">
          <span className="font-semibold text-slate-900">{hour.hourLabel}</span> · PM2.5{' '}
          {hour.pm25 ?? '—'} µg/m³ · AQI {hour.estimatedAqi ?? '—'} ({hour.category})
        </div>
      )}
    </div>
  );
}

function ForecastHourMetrics(p: { hour: HourlyAirQualityPoint }) {
  const { hour } = p;
  const metrics = [
    ['PM2.5', hour.pm25 ?? '—', 'µg/m³'],
    ['PM10', hour.pm10 ?? '—', 'µg/m³'],
    ['Wind Dispersion', hour.windSpeedKmh ?? '—', 'km/h'],
  ] as const;
  const style = getCpcbStyle(hour.category);
  return (
    <div className="mt-5 grid grid-cols-2 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-4">
      {metrics.map(([label, val, unit]) => (
        <div key={label}>
          <p className="text-xs text-slate-600">{label}</p>
          <p className="mt-0.5 font-mono text-sm font-semibold text-slate-900 tabular-nums">
            {val} <span className="text-xs font-normal text-slate-600">{unit}</span>
          </p>
        </div>
      ))}
      <div>
        <p className="text-xs text-slate-600">CPCB Category</p>
        <p className={`mt-0.5 text-sm font-semibold ${style.textClass}`}>
          <span aria-hidden="true">{style.symbol} </span>
          {hour.category}
        </p>
      </div>
    </div>
  );
}

/** Interactive 24-hour PM2.5 and Indicative CPCB AQI trajectory section. */
export const ForecastSectionCard = memo(function ForecastSectionCard(
  p: ForecastSectionCardProps,
) {
  const clampedIndex = Math.min(p.selectedIndex, Math.max(0, p.hourly.length - 1));
  const hour = p.hourly[clampedIndex];
  return (
    <section aria-labelledby="forecast-heading" className={SECTION_CLS}>
      <ForecastHeader hour={hour} />
      <ForecastChartSvg
        hourly={p.hourly}
        selectedIndex={clampedIndex}
        onSelectIndex={p.onSelectIndex}
      />
      {hour && <ForecastHourMetrics hour={hour} />}
    </section>
  );
});
