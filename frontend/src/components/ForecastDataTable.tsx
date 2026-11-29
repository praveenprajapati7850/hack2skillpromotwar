import { memo } from 'react';
import type { HourlyAirQualityPoint } from '@vayu/shared';
import { getCpcbStyle } from '../utils/aqiStyles';

interface ForecastDataTableProps {
  hourly: readonly HourlyAirQualityPoint[];
  selectedIndex: number;
  visible: boolean;
}

const COLS = [
  'Hour',
  'PM2.5 (µg/m³)',
  'Indicative CPCB AQI',
  'Category',
  'Wind (km/h)',
] as const;

const CAPTION_CLS =
  'border-b border-slate-200 bg-slate-50 px-3 py-2 text-left font-semibold text-slate-800';
const WRAP_CLS = 'mt-4 overflow-x-auto rounded-lg border border-slate-200';
const CELL_CLS = 'px-3 py-2 font-mono text-slate-800 tabular-nums';

function ForecastRow(p: { point: HourlyAirQualityPoint; selected: boolean }) {
  const { point, selected } = p;
  const style = getCpcbStyle(point.category);
  return (
    <tr className={selected ? 'bg-teal-50/70 font-medium' : 'bg-white'}>
      <td className="px-3 py-2 font-mono text-slate-900 tabular-nums">
        {point.hourLabel}
      </td>
      <td className={CELL_CLS}>{point.pm25 ?? 'Unavailable'}</td>
      <td className={CELL_CLS}>{point.estimatedAqi ?? 'Unavailable'}</td>
      <td className={`px-3 py-2 ${style.textClass}`}>
        <span aria-hidden="true" className="mr-1">
          {style.symbol}
        </span>
        {point.category}
      </td>
      <td className={CELL_CLS}>{point.windSpeedKmh ?? 'Unavailable'}</td>
    </tr>
  );
}

/** Accessible tabular representation of the 24-hour forecast. */
export const ForecastDataTable = memo(function ForecastDataTable(
  p: ForecastDataTableProps,
) {
  return (
    <div id="forecast-accessible-data-table" className={p.visible ? WRAP_CLS : 'sr-only'}>
      <table className="w-full text-left text-xs">
        <caption className={p.visible ? CAPTION_CLS : 'sr-only'}>
          24-hour air quality forecast values
        </caption>
        <thead className="border-b border-slate-200 bg-slate-50 text-slate-700">
          <tr>
            {COLS.map((c) => (
              <th key={c} scope="col" className="px-3 py-2 font-semibold">
                {c}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {p.hourly.map((pt, idx) => (
            <ForecastRow key={pt.timeIso} point={pt} selected={idx === p.selectedIndex} />
          ))}
        </tbody>
      </table>
    </div>
  );
});
