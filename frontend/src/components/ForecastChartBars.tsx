import { memo } from 'react';
import type { HourlyAirQualityPoint } from '@vayu/shared';
import { CPCB_VISUAL_STYLES } from '../utils/aqiStyles';

const CHART_W = 640;
const CHART_H = 190;
const PLOT_TOP_PAD = 12;
const PLOT_BOTTOM_PAD = 6;
const PLOT_H = CHART_H - 18;
const MIN_AXIS_PM25 = 60;
const MIN_BAR_FRACTION = 0.08;
const MIN_BAR_WIDTH_PX = 8;
const BAR_GAP_PX = 6;
const GRID_FRACTIONS = [0.25, 0.5, 0.75] as const;

/** Builds normalized SVG bar coordinates and screen-reader summary text from hourly points. */
export function buildChartBars(hourly: readonly HourlyAirQualityPoint[]) {
  const peak = hourly.reduce((max, p) => Math.max(max, p.pm25 ?? 0), 0);
  const maxPm25 = Math.max(MIN_AXIS_PM25, peak);
  const slotW = CHART_W / Math.max(1, hourly.length);
  const width = Math.max(MIN_BAR_WIDTH_PX, slotW - BAR_GAP_PX);
  const bars = hourly.map((point, idx) => {
    const height = Math.round(
      Math.max(MIN_BAR_FRACTION, (point.pm25 ?? 0) / maxPm25) * PLOT_H,
    );
    const x = Math.round(idx * slotW + (slotW - width) / 2);
    return { point, idx, x, y: CHART_H - PLOT_BOTTOM_PAD - height, width, height };
  });
  const first = hourly[0]?.hourLabel ?? '';
  const last = hourly.at(-1)?.hourLabel ?? '';
  const summaryText = `24-hour PM2.5 forecast spanning ${first} to ${last}, peaking at ${peak} micrograms per cubic meter.`;
  return { bars, summaryText };
}

type ChartBarItem = ReturnType<typeof buildChartBars>['bars'][number];

function ChartBarRect(p: {
  bar: ChartBarItem;
  selected: boolean;
  onSelect: (index: number) => void;
}) {
  const { point, idx, x, y, width, height } = p.bar;
  return (
    <rect
      x={x}
      y={y}
      width={width}
      height={height}
      rx={3}
      fill={CPCB_VISUAL_STYLES[point.category].barHex}
      opacity={p.selected ? 1 : 0.82}
      stroke={p.selected ? '#0f172a' : 'none'}
      strokeWidth={p.selected ? 2 : 0}
      className="cursor-pointer transition-opacity hover:opacity-100"
      onClick={() => p.onSelect(idx)}
    />
  );
}

interface ForecastSvgBarsProps {
  bars: ReturnType<typeof buildChartBars>['bars'];
  summaryText: string;
  selectedIndex: number;
  onSelectIndex: (index: number) => void;
}

/** Accessible SVG bars and horizontal reference gridlines for the 24h forecast. */
export const ForecastSvgBars = memo(function ForecastSvgBars(p: ForecastSvgBarsProps) {
  return (
    <svg
      role="img"
      aria-labelledby="forecast-svg-title forecast-svg-desc"
      viewBox={`0 0 ${CHART_W} ${CHART_H}`}
      className="h-48 w-full border-b border-slate-200"
      preserveAspectRatio="none"
    >
      <title id="forecast-svg-title">24-Hour PM2.5 &amp; Indicative CPCB AQI</title>
      <desc id="forecast-svg-desc">{p.summaryText}</desc>
      {GRID_FRACTIONS.map((f) => {
        const y = PLOT_TOP_PAD + PLOT_H * f;
        return <line key={f} x1={0} y1={y} x2={CHART_W} y2={y} stroke="#e2e8f0" />;
      })}
      {p.bars.map((bar) => (
        <ChartBarRect
          key={bar.point.timeIso}
          bar={bar}
          selected={bar.idx === p.selectedIndex}
          onSelect={p.onSelectIndex}
        />
      ))}
    </svg>
  );
});
