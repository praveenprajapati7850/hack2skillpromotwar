import { NumberField } from '../../../components/FormFields';
import { SectionCard } from '../../../components/SectionCard';

/** Supported commute mode category filter options. */
export type CategoryFilter = 'All' | 'Zero Tailpipe' | 'Shared Transit' | 'Private Motor';

const MIN_COMMUTE_DISTANCE_KM = 0.5;
const MAX_COMMUTE_DISTANCE_KM = 120;
const DISTANCE_STEP_KM = 0.5;
const CATEGORY_FILTERS: readonly CategoryFilter[] = [
  'All',
  'Zero Tailpipe',
  'Shared Transit',
  'Private Motor',
];

function CategoryFilterStrip(p: {
  active: CategoryFilter;
  onFilter: (cat: CategoryFilter) => void;
}) {
  return (
    <fieldset className="flex flex-wrap items-center gap-1 rounded-lg border-0 bg-slate-100 p-1">
      <legend className="sr-only">Filter transport categories</legend>
      {CATEGORY_FILTERS.map((cat) => {
        const isSel = p.active === cat;
        const cls = isSel
          ? 'bg-white text-slate-900 shadow-xs'
          : 'text-slate-700 hover:text-slate-900';
        return (
          <button
            key={cat}
            type="button"
            aria-pressed={isSel}
            onClick={() => p.onFilter(cat)}
            className={`min-h-11 rounded-md px-3 py-2 text-xs font-medium whitespace-nowrap transition-colors ${cls}`}
          >
            {cat}
          </button>
        );
      })}
    </fieldset>
  );
}

function CommuteIntro(p: { cityName: string; ambientPm25: number | null }) {
  const pmLabel = p.ambientPm25 !== null ? `${p.ambientPm25} µg/m³` : 'Unavailable';
  return (
    <div className="max-w-xl">
      <h2 className="text-base font-semibold text-slate-900">
        Sustainable Commute Comparison
      </h2>
      <p className="mt-1 text-xs leading-relaxed text-slate-600">
        Compares operational CO₂ emissions separately from modelled microenvironment PM2.5
        exposure using {p.cityName} ambient PM2.5 (
        <span className="font-mono tabular-nums">{pmLabel}</span>). Mode multipliers are
        illustrative estimates, not live roadway measurements.
      </p>
    </div>
  );
}

/** Header controls for commute distance and mode category filtering. */
export function CommuteHeaderCard(p: {
  cityName: string;
  ambientPm25: number | null;
  distanceKm: number;
  categoryFilter: CategoryFilter;
  onDistance: (km: number) => void;
  onFilter: (cat: CategoryFilter) => void;
}) {
  return (
    <SectionCard>
      <div className="flex flex-col justify-between gap-6 md:flex-row md:items-end">
        <CommuteIntro cityName={p.cityName} ambientPm25={p.ambientPm25} />
        <div className="flex flex-wrap items-end gap-4">
          <div className="w-40">
            <NumberField
              id="commute-distance-input"
              label="One-Way Trip Distance (km)"
              value={p.distanceKm}
              min={MIN_COMMUTE_DISTANCE_KM}
              max={MAX_COMMUTE_DISTANCE_KM}
              step={DISTANCE_STEP_KM}
              onChangeValue={(v) => v > 0 && p.onDistance(v)}
            />
          </div>
          <CategoryFilterStrip active={p.categoryFilter} onFilter={p.onFilter} />
        </div>
      </div>
    </SectionCard>
  );
}
