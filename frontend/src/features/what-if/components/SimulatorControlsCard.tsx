import { memo } from 'react';
import type { TransportModeId } from '@vayu/shared';
import {
  NumberField,
  SelectField,
  type SelectOption,
} from '../../../components/FormFields';
import { SectionCard } from '../../../components/SectionCard';
import {
  getTransportModeOptions,
  parseTransportModeId,
} from '../../../utils/formParsers';

const MIN_DISTANCE_KM = 0.5;
const MAX_DISTANCE_KM = 120;
const DISTANCE_STEP_KM = 0.5;
const MIN_WEEKLY_TRIPS = 1;
const MAX_WEEKLY_TRIPS = 28;
const WEEKLY_TRIPS_STEP = 1;

const MODE_OPTS: readonly SelectOption[] = getTransportModeOptions().map((o) => [
  o.id,
  o.label,
]);
const QUICK_SCENARIOS: ReadonlyArray<{
  label: string;
  baseline: TransportModeId;
  target: TransportModeId;
  trips: number;
}> = [
  {
    label: 'Solo Car → Metro (5 days)',
    baseline: 'solo-petrol-car',
    target: 'metro-rail',
    trips: 10,
  },
  {
    label: 'Solo Car → Carpool (3 riders)',
    baseline: 'solo-petrol-car',
    target: 'carpool-3',
    trips: 10,
  },
];
const QUICK_BTN_CLS =
  'min-h-11 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-800 hover:border-teal-700 hover:text-teal-800';

interface SimulatorControlsCardProps {
  simBaseline: TransportModeId;
  simTarget: TransportModeId;
  simDistanceKm: number;
  simTripsPerWeek: number;
  onChangeBaseline: (mode: TransportModeId) => void;
  onChangeTarget: (mode: TransportModeId) => void;
  onChangeDistanceKm: (km: number) => void;
  onChangeTripsPerWeek: (trips: number) => void;
}

function QuickScenarioButtons(p: SimulatorControlsCardProps) {
  return (
    <div className="border-t border-slate-100 pt-4">
      <p className="text-xs font-medium text-slate-700">Quick Scenarios</p>
      <div className="mt-2 flex flex-wrap gap-2">
        {QUICK_SCENARIOS.map((s) => {
          const apply = () => {
            p.onChangeBaseline(s.baseline);
            p.onChangeTarget(s.target);
            p.onChangeTripsPerWeek(s.trips);
          };
          return (
            <button key={s.label} type="button" onClick={apply} className={QUICK_BTN_CLS}>
              {s.label}
            </button>
          );
        })}
      </div>
    </div>
  );
}

function SimulatorNumericRow(p: SimulatorControlsCardProps) {
  return (
    <div className="grid grid-cols-2 gap-4">
      <NumberField
        id="sim-distance"
        label="One-Way Distance (km)"
        value={p.simDistanceKm}
        min={MIN_DISTANCE_KM}
        max={MAX_DISTANCE_KM}
        step={DISTANCE_STEP_KM}
        onChangeValue={(v) => v > 0 && p.onChangeDistanceKm(v)}
      />
      <NumberField
        id="sim-trips"
        label="One-Way Trips / Week"
        value={p.simTripsPerWeek}
        min={MIN_WEEKLY_TRIPS}
        max={MAX_WEEKLY_TRIPS}
        step={WEEKLY_TRIPS_STEP}
        inputMode="numeric"
        onChangeValue={(v) => v >= 1 && p.onChangeTripsPerWeek(Math.round(v))}
      />
    </div>
  );
}

function SimulatorIntro() {
  return (
    <div>
      <h2 className="text-base font-semibold text-slate-900">
        What-If Lifestyle Shift Scenario
      </h2>
      <p className="mt-1 text-xs text-slate-600">
        Quantify operational CO₂ deltas, modelled particulate exposure trade-offs, and
        travel time impact when switching transport modes.
      </p>
    </div>
  );
}

/** Baseline versus target commute scenario controls with quick presets. */
export const SimulatorControlsCard = memo(function SimulatorControlsCard(
  p: SimulatorControlsCardProps,
) {
  return (
    <SectionCard className="space-y-5 lg:col-span-5">
      <SimulatorIntro />
      <SelectField
        id="sim-baseline-mode"
        label="Current (Baseline) Mode"
        value={p.simBaseline}
        options={MODE_OPTS}
        onChange={(v) => p.onChangeBaseline(parseTransportModeId(v, p.simBaseline))}
      />
      <SelectField
        id="sim-target-mode"
        label="Alternative (Target) Mode"
        value={p.simTarget}
        options={MODE_OPTS}
        onChange={(v) => p.onChangeTarget(parseTransportModeId(v, p.simTarget))}
      />
      <SimulatorNumericRow {...p} />
      <QuickScenarioButtons {...p} />
    </SectionCard>
  );
});
