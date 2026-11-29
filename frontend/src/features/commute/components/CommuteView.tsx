import { useMemo, useState } from 'react';
import {
  CO2_ACCOUNTING_BOUNDARY,
  type CommuteComparisonRow,
  type TransportModeId,
} from '@vayu/shared';
import { useAppActions, useAppState } from '../../../context/AppContext';
import { useCommuteComparison } from '../../../hooks/useExposureComparison';
import { useAirAnalytics } from '../../dashboard/hooks/useAirAnalytics';
import { CommuteHeaderCard, type CategoryFilter } from './CommuteHeaderCard';
import { CommuteTableRow } from './CommuteTableRow';

const DEFAULT_WINDOW_HOURS = 2;
const COLUMNS = [
  ['Transport Mode', 'px-5 py-3.5'],
  ['Est. Time', 'px-4 py-3.5 text-right'],
  ['CO₂ / Trip', 'px-4 py-3.5 text-right'],
  ['CO₂ vs Solo Car', 'px-4 py-3.5 text-right'],
  ['Modelled Inhaled PM2.5', 'px-4 py-3.5 text-right'],
  ['What-If', 'px-5 py-3.5 text-right'],
] as const;

function CommuteTableHead() {
  return (
    <thead>
      <tr className="border-b border-slate-200 bg-slate-50/70 text-xs font-medium text-slate-600">
        {COLUMNS.map(([label, cls]) => (
          <th key={label} scope="col" className={cls}>
            {label}
          </th>
        ))}
      </tr>
    </thead>
  );
}

function CommuteTableSection(p: {
  rows: readonly CommuteComparisonRow[];
  soloCarCo2Kg: number | null;
  safeDistanceKm: number;
  onSimulate: (modeId: TransportModeId, distKm: number) => void;
}) {
  return (
    <section className="overflow-hidden rounded-xl border border-slate-200 bg-white">
      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <CommuteTableHead />
          <tbody className="divide-y divide-slate-100">
            {p.rows.map((row) => (
              <CommuteTableRow key={row.modeId} row={row} {...p} />
            ))}
          </tbody>
        </table>
      </div>
      <div className="border-t border-slate-200 bg-slate-50/50 px-5 py-3 text-xs text-slate-600">
        CO₂ Accounting Boundary: {CO2_ACCOUNTING_BOUNDARY}
      </div>
    </section>
  );
}

function useFilteredCommuteRows(
  distanceKm: number,
  ambientPm25: number | null,
  categoryFilter: CategoryFilter,
) {
  const { safeDistanceKm, rows } = useCommuteComparison(distanceKm, ambientPm25);
  const filteredRows = useMemo(
    () =>
      categoryFilter === 'All' ? rows : rows.filter((r) => r.category === categoryFilter),
    [categoryFilter, rows],
  );
  const soloCarCo2Kg = useMemo(
    () => rows.find((r) => r.modeId === 'solo-petrol-car')?.co2Kg ?? null,
    [rows],
  );
  return { safeDistanceKm, filteredRows, soloCarCo2Kg };
}

function useCommutePageState() {
  const { snapshot, profile, clock } = useAppState();
  const { compareInSimulator } = useAppActions();
  const { ambientPm25 } = useAirAnalytics(
    snapshot,
    profile.sensitivityGroups,
    DEFAULT_WINDOW_HOURS,
    clock,
  );
  const [distanceKm, setDistanceKm] = useState(profile.commuteDistanceKm);
  const [categoryFilter, setCategoryFilter] = useState<CategoryFilter>('All');
  const computed = useFilteredCommuteRows(distanceKm, ambientPm25, categoryFilter);
  return {
    cityName: snapshot?.location.name ?? 'current',
    ambientPm25,
    distanceKm,
    categoryFilter,
    setDistanceKm,
    setCategoryFilter,
    compareInSimulator,
    ...computed,
  };
}

/** Compares operational CO2 emissions against modelled PM2.5 inhalation across 8 modes. */
export function CommuteView() {
  const s = useCommutePageState();
  return (
    <div className="space-y-6">
      <CommuteHeaderCard
        cityName={s.cityName}
        ambientPm25={s.ambientPm25}
        distanceKm={s.distanceKm}
        categoryFilter={s.categoryFilter}
        onDistance={s.setDistanceKm}
        onFilter={s.setCategoryFilter}
      />
      <CommuteTableSection
        rows={s.filteredRows}
        soloCarCo2Kg={s.soloCarCo2Kg}
        safeDistanceKm={s.safeDistanceKm}
        onSimulate={s.compareInSimulator}
      />
    </div>
  );
}

export default CommuteView;
