import { memo } from 'react';
import { ArrowRight } from 'lucide-react';
import type { CommuteComparisonRow, TransportModeId } from '@vayu/shared';

interface CommuteTableRowProps {
  row: CommuteComparisonRow;
  soloCarCo2Kg: number | null;
  safeDistanceKm: number;
  onSimulate: (modeId: TransportModeId, distanceKm: number) => void;
}

const NUM_CLS =
  'px-4 py-4 text-right font-mono text-sm font-semibold whitespace-nowrap text-slate-900 tabular-nums';
const SIM_BTN_CLS =
  'inline-flex min-h-11 items-center gap-1 px-2 text-xs font-medium text-teal-800 hover:text-teal-950 hover:underline';

function getExposureTextColor(level: string): string {
  if (level === 'Lower') return 'text-emerald-800';
  if (level === 'Moderate') return 'text-amber-800';
  if (level === 'Elevated') return 'text-rose-800';
  return 'text-slate-600';
}

function ExposureCell({ row }: { row: CommuteComparisonRow }) {
  const label =
    row.exposureLevel === 'Unavailable'
      ? 'Ambient PM2.5 missing'
      : `${row.exposureLevel} (modelled)`;
  return (
    <td className="px-4 py-4 text-right whitespace-nowrap">
      <p className="font-mono text-sm font-semibold text-slate-900 tabular-nums">
        {row.inhaledPm25Ug !== null ? `${row.inhaledPm25Ug} µg` : '—'}
      </p>
      <p className={`text-xs font-medium ${getExposureTextColor(row.exposureLevel)}`}>
        {label}
      </p>
    </td>
  );
}

function Co2DeltaCell({ isBase, co2Saved }: { isBase: boolean; co2Saved: number }) {
  return (
    <td className="px-4 py-4 text-right font-mono text-xs whitespace-nowrap tabular-nums">
      <span className={isBase ? 'text-slate-600' : 'font-medium text-emerald-800'}>
        {isBase ? 'Baseline' : `−${co2Saved.toFixed(2)} kg`}
      </span>
    </td>
  );
}

function SimulateCell({
  modeId,
  label,
  distanceKm,
  onSimulate,
}: {
  modeId: TransportModeId;
  label: string;
  distanceKm: number;
  onSimulate: (modeId: TransportModeId, distanceKm: number) => void;
}) {
  return (
    <td className="px-5 py-4 text-right whitespace-nowrap">
      <button
        type="button"
        onClick={() => onSimulate(modeId, distanceKm)}
        aria-label={`Simulate switching to ${label}`}
        className={SIM_BTN_CLS}
      >
        Simulate <ArrowRight aria-hidden="true" className="h-3.5 w-3.5" />
      </button>
    </td>
  );
}

/** Single memoized table row comparing operational CO₂ and modelled PM2.5 inhalation for one transport mode. */
export const CommuteTableRow = memo(function CommuteTableRow(p: CommuteTableRowProps) {
  const { row, soloCarCo2Kg, safeDistanceKm, onSimulate } = p;
  const co2Saved =
    soloCarCo2Kg !== null ? Math.round((soloCarCo2Kg - row.co2Kg) * 100) / 100 : 0;
  return (
    <tr className="hover:bg-slate-50/60">
      <td className="px-5 py-4">
        <p className="font-medium text-slate-900">{row.label}</p>
        <p className="mt-0.5 text-xs text-slate-600">
          {row.category} · {row.assumptionsNote}
        </p>
      </td>
      <td className="px-4 py-4 text-right font-mono text-xs whitespace-nowrap text-slate-700 tabular-nums">
        {row.durationMinutes} min
      </td>
      <td className={NUM_CLS}>{row.co2Kg.toFixed(2)} kg</td>
      <Co2DeltaCell isBase={row.modeId === 'solo-petrol-car'} co2Saved={co2Saved} />
      <ExposureCell row={row} />
      <SimulateCell
        modeId={row.modeId}
        label={row.label}
        distanceKm={safeDistanceKm}
        onSimulate={onSimulate}
      />
    </tr>
  );
});
