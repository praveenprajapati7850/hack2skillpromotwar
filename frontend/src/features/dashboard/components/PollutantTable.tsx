import { memo } from 'react';
import type { CpcbAqiResult, PollutantConcentration } from '@vayu/shared';
import { formatObservationBasisLabel, getCpcbStyle } from '../../../utils/aqiStyles';

interface PollutantTableProps {
  pollutants: readonly PollutantConcentration[];
  cpcb: CpcbAqiResult;
  onNavigateIndoor: () => void;
  onNavigateCommute: () => void;
}

const HEADERS = [
  ['Pollutant', 'py-2.5 pr-3'],
  ['Conc.', 'py-2.5 pr-3 text-right'],
  ['Sub-Index', 'py-2.5 pr-3 text-right'],
  ['Status', 'py-2.5 text-right'],
] as const;

const SECTION_CLS =
  'min-w-0 rounded-xl border border-slate-200 bg-white p-6 xl:col-span-5';
const LINK_BTN_CLS =
  'inline-flex min-h-11 items-center rounded-md px-1 text-xs font-medium text-teal-800 hover:text-teal-950 hover:underline';

function PollutantRow(p: { item: PollutantConcentration; cpcb: CpcbAqiResult }) {
  const { item, cpcb } = p;
  const sub = cpcb.subIndices.find((s) => s.key === item.key);
  const style = getCpcbStyle(sub?.category ?? 'Insufficient Data');
  const basis = formatObservationBasisLabel(
    item.observationBasis,
    item.cpcbRequiredAveragingPeriod,
  );
  return (
    <tr className="hover:bg-slate-50/70">
      <td className="py-3 pr-3">
        <div className="font-medium text-slate-900">{item.label}</div>
        <div className="text-[11px] text-slate-600">{basis}</div>
      </td>
      <td className="py-3 pr-3 text-right font-mono text-xs text-slate-800 tabular-nums">
        {item.value ?? '—'} <span className="text-slate-600">{item.unit}</span>
      </td>
      <td className="py-3 pr-3 text-right font-mono text-sm font-semibold text-slate-900 tabular-nums">
        {sub ? sub.subIndex : '—'}
      </td>
      <td className={`py-3 text-right text-xs font-medium ${style.textClass}`}>
        {sub ? `${style.symbol} ${sub.category}` : '—'}
      </td>
    </tr>
  );
}

function PollutantTableBody({
  pollutants,
  cpcb,
}: {
  pollutants: readonly PollutantConcentration[];
  cpcb: CpcbAqiResult;
}) {
  return (
    <div className="mt-4 overflow-x-auto">
      <table className="w-full text-left text-sm">
        <thead>
          <tr className="border-b border-slate-200 text-xs font-medium text-slate-600">
            {HEADERS.map(([label, cls]) => (
              <th key={label} scope="col" className={cls}>
                {label}
              </th>
            ))}
          </tr>
        </thead>
        <tbody className="divide-y divide-slate-100">
          {pollutants.map((item) => (
            <PollutantRow key={item.key} item={item} cpcb={cpcb} />
          ))}
        </tbody>
      </table>
    </div>
  );
}

/** Tabular display of individual pollutant concentrations and CPCB sub-indices. */
export const PollutantTable = memo(function PollutantTable(p: PollutantTableProps) {
  return (
    <section aria-labelledby="pollutant-table-heading" className={SECTION_CLS}>
      <h2 id="pollutant-table-heading" className="text-base font-semibold text-slate-900">
        Pollutant Sub-Indices (CPCB Breakpoints)
      </h2>
      <p className="mt-0.5 text-xs text-slate-600">
        Overall index equals the highest individual pollutant sub-index. Observation basis
        is shown per pollutant.
      </p>
      <PollutantTableBody pollutants={p.pollutants} cpcb={p.cpcb} />
      <div className="mt-4 flex flex-wrap items-center gap-3 border-t border-slate-100 pt-3">
        <button type="button" onClick={p.onNavigateIndoor} className={LINK_BTN_CLS}>
          Calculate Indoor CADR →
        </button>
        <span aria-hidden="true" className="text-slate-400">
          ·
        </span>
        <button type="button" onClick={p.onNavigateCommute} className={LINK_BTN_CLS}>
          Compare Commute Exposure →
        </button>
      </div>
    </section>
  );
});
