import { memo, useMemo, useState } from 'react';
import { ChevronLeft, ChevronRight, Table2 } from 'lucide-react';
import type { HourlyAirQualityPoint } from '@vayu/shared';
import { getCpcbStyle } from '../utils/aqiStyles';
import { buildChartBars, ForecastSvgBars } from './ForecastChartBars';
import { ForecastDataTable } from './ForecastDataTable';

interface ForecastChartSvgProps {
  hourly: readonly HourlyAirQualityPoint[];
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
}

const STEP_CLS =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg border border-slate-300 bg-white text-slate-700 hover:bg-slate-50 disabled:cursor-not-allowed disabled:opacity-50';
const TABLE_BTN_CLS =
  'inline-flex min-h-11 items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-700 hover:bg-slate-50';

function StepGroup(p: { idx: number; maxIdx: number; onSelect: (i: number) => void }) {
  return (
    <div className="flex items-center gap-1.5">
      <button
        type="button"
        disabled={p.idx <= 0}
        onClick={() => p.onSelect(Math.max(0, p.idx - 1))}
        aria-label="Inspect previous forecast hour"
        className={STEP_CLS}
      >
        <ChevronLeft aria-hidden="true" className="h-4 w-4" />
      </button>
      <button
        type="button"
        disabled={p.idx >= p.maxIdx}
        onClick={() => p.onSelect(Math.min(p.maxIdx, p.idx + 1))}
        aria-label="Inspect next forecast hour"
        className={STEP_CLS}
      >
        <ChevronRight aria-hidden="true" className="h-4 w-4" />
      </button>
    </div>
  );
}

function ChartToolbar(p: {
  idx: number;
  maxIdx: number;
  showTable: boolean;
  onSelect: (i: number) => void;
  onToggle: () => void;
}) {
  return (
    <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
      <StepGroup idx={p.idx} maxIdx={p.maxIdx} onSelect={p.onSelect} />
      <button
        type="button"
        aria-expanded={p.showTable}
        aria-controls="forecast-accessible-data-table"
        onClick={p.onToggle}
        className={TABLE_BTN_CLS}
      >
        <Table2 aria-hidden="true" className="h-4 w-4" />
        {p.showTable ? 'Hide Data Table' : 'Show Data Table'}
      </button>
    </div>
  );
}

function HourStrip(p: ForecastChartSvgProps) {
  return (
    <fieldset className="mt-2 border-0 p-0">
      <legend className="sr-only">Inspect forecast hour</legend>
      <div className="grid grid-cols-6 gap-1 sm:grid-cols-12">
        {p.hourly.map((pt, idx) => {
          const active = idx === p.selectedIndex;
          const style = getCpcbStyle(pt.category);
          const dotCls = active ? 'bg-slate-900' : 'bg-slate-300 hover:bg-slate-500';
          const label = `${pt.hourLabel}: PM2.5 ${pt.pm25 ?? 'unknown'} µg/m³, AQI ${pt.estimatedAqi ?? 'unknown'} (${style.symbol} ${pt.category})`;
          return (
            <button
              key={pt.timeIso}
              type="button"
              onClick={() => p.onSelectIndex(idx)}
              aria-pressed={active}
              aria-label={label}
              className="flex min-h-11 items-center justify-center rounded-sm py-3 transition-colors"
            >
              <span
                aria-hidden="true"
                className={`block h-2.5 w-full rounded-sm ${dotCls}`}
              />
            </button>
          );
        })}
      </div>
    </fieldset>
  );
}

function ChartAxisLabels({ hourly }: { hourly: ForecastChartSvgProps['hourly'] }) {
  const n = hourly.length;
  const ticks = Array.from(
    new Set([0, Math.floor(n / 3), Math.floor((n * 2) / 3), n - 1]),
  );
  return (
    <div className="flex justify-between font-mono text-xs text-slate-600 tabular-nums">
      {ticks.map((idx) => (
        <span key={idx}>{hourly[idx]?.hourLabel ?? ''}</span>
      ))}
    </div>
  );
}

/** Accessible SVG 24-hour PM2.5 and Indicative CPCB AQI bar chart with keyboard controls. */
export const ForecastChartSvg = memo(function ForecastChartSvg(p: ForecastChartSvgProps) {
  const [showTable, setShowTable] = useState(false);
  const { bars, summaryText } = useMemo(() => buildChartBars(p.hourly), [p.hourly]);
  const n = p.hourly.length;
  if (n === 0) {
    return (
      <div className="mt-6 rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-xs text-slate-600">
        No hourly forecast points were returned for this location.
      </div>
    );
  }
  return (
    <div className="mt-5">
      <ChartToolbar
        idx={p.selectedIndex}
        maxIdx={n - 1}
        showTable={showTable}
        onSelect={p.onSelectIndex}
        onToggle={() => setShowTable((v) => !v)}
      />
      <ForecastSvgBars bars={bars} summaryText={summaryText} {...p} />
      <HourStrip {...p} />
      <ChartAxisLabels hourly={p.hourly} />
      <ForecastDataTable {...p} visible={showTable} />
    </div>
  );
});
