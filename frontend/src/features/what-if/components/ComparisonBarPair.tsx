import { memo } from 'react';

interface ComparisonBarPairProps {
  title: string;
  summaryText: string;
  baselineLabel: string;
  baselinePct: number;
  targetLabel: string;
  targetPct: number;
  targetFillHex: string;
}

function clampBar(pct: number): number {
  return Math.min(100, Math.max(2, Math.round(pct)));
}

function BarRow(p: { label: string; width: number; fill: string; cls: string }) {
  return (
    <div className="flex items-center gap-3">
      <span className={`w-32 truncate text-xs ${p.cls}`}>{p.label}</span>
      <svg
        aria-hidden="true"
        viewBox="0 0 100 10"
        preserveAspectRatio="none"
        className="h-2.5 flex-1 rounded"
      >
        <rect x={0} y={0} width={100} height={10} rx={3} fill="#e2e8f0" />
        <rect x={0} y={0} width={p.width} height={10} rx={3} fill={p.fill} />
      </svg>
    </div>
  );
}

/** Accessible decorative SVG horizontal comparison bar pair avoiding inline CSS styles. */
export const ComparisonBarPair = memo(function ComparisonBarPair(
  p: ComparisonBarPairProps,
) {
  return (
    <div>
      <div className="flex justify-between text-xs text-slate-700">
        <span>{p.title}</span>
        <span className="font-mono tabular-nums">{p.summaryText}</span>
      </div>
      <div className="mt-2 space-y-2">
        <BarRow
          label={p.baselineLabel}
          width={clampBar(p.baselinePct)}
          fill="#475569"
          cls="text-slate-600"
        />
        <BarRow
          label={p.targetLabel}
          width={clampBar(p.targetPct)}
          fill={p.targetFillHex}
          cls="font-medium text-slate-900"
        />
      </div>
    </div>
  );
});
