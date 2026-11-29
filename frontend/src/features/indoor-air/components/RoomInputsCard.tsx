import { memo } from 'react';
import {
  INDOOR_MODEL_CONSTANTS,
  type CookingFuelType,
  type VentilationHabit,
} from '@vayu/shared';
import {
  NumberField,
  SelectField,
  type SelectOption,
} from '../../../components/FormFields';
import { SectionCard } from '../../../components/SectionCard';
import { parseCookingFuel, parseVentilationHabit } from '../../../utils/formParsers';
import { RoomDimensionsFields } from './RoomDimensionsFields';

interface RoomInputsCardProps {
  roomName: string;
  lengthFt: number;
  widthFt: number;
  heightFt: number;
  cookingFuel: CookingFuelType;
  ventilation: VentilationHabit;
  existingPurifierCadr: number;
  onChangeRoomName: (name: string) => void;
  onChangeLengthFt: (val: number) => void;
  onChangeWidthFt: (val: number) => void;
  onChangeHeightFt: (val: number) => void;
  onChangeCookingFuel: (fuel: CookingFuelType) => void;
  onChangeVentilation: (vent: VentilationHabit) => void;
  onChangeExistingPurifierCadr: (val: number) => void;
}

const CADR_STEP_M3H = 10;
const ROOM_PRESETS = [
  ['Master Bedroom', 15, 12, 10],
  ['Living Room', 20, 14, 10],
  ['Study / Kids Room', 11, 10, 9.5],
] as const;
const FUEL_OPTS: readonly SelectOption[] = [
  ['lpg', 'LPG Gas Stove'],
  ['induction', 'Electric / Induction'],
  ['biomass-kerosene', 'Biomass / Wood / Kerosene'],
];
const VENT_OPTS: readonly SelectOption[] = [
  ['closed-ac', 'Windows Closed / AC'],
  ['exhaust-only', 'Closed + Kitchen Exhaust'],
  ['cross-ventilation', 'Open Cross-Ventilation'],
];
const PRESET_BASE_CLS =
  'min-h-11 rounded-md border px-2.5 py-1.5 text-xs font-medium whitespace-nowrap transition-colors';

function RoomPresetButtons(p: RoomInputsCardProps) {
  return (
    <div className="flex flex-wrap gap-2">
      {ROOM_PRESETS.map(([name, l, w, h]) => {
        const activeCls =
          p.roomName === name
            ? 'border-teal-700 bg-teal-50 text-teal-900'
            : 'border-slate-300 bg-white text-slate-700 hover:bg-slate-50';
        const pick = () => {
          p.onChangeRoomName(name);
          p.onChangeLengthFt(l);
          p.onChangeWidthFt(w);
          p.onChangeHeightFt(h);
        };
        return (
          <button
            key={name}
            type="button"
            onClick={pick}
            className={`${PRESET_BASE_CLS} ${activeCls}`}
          >
            {name} ({l}×{w} ft)
          </button>
        );
      })}
    </div>
  );
}

function RoomSourceSelects(p: RoomInputsCardProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <SelectField
        id="indoor-cooking-fuel"
        label="Cooking Fuel"
        value={p.cookingFuel}
        options={FUEL_OPTS}
        onChange={(v) => p.onChangeCookingFuel(parseCookingFuel(v, p.cookingFuel))}
      />
      <SelectField
        id="indoor-ventilation-habit"
        label="Ventilation Mode"
        value={p.ventilation}
        options={VENT_OPTS}
        onChange={(v) => p.onChangeVentilation(parseVentilationHabit(v, p.ventilation))}
      />
    </div>
  );
}

/** Room geometry and indoor source form for CADR sizing and scenario evaluation. */
export const RoomInputsCard = memo(function RoomInputsCard(p: RoomInputsCardProps) {
  const c = INDOOR_MODEL_CONSTANTS;
  return (
    <SectionCard className="space-y-4 lg:col-span-5">
      <div>
        <h2 className="text-base font-semibold text-slate-900">
          Room &amp; Source Parameters
        </h2>
        <p className="mt-0.5 text-xs text-slate-600">
          Deterministic HEPA purifier CADR sizing and steady-state scenario inputs.
        </p>
      </div>
      <RoomPresetButtons {...p} />
      <RoomDimensionsFields {...p} />
      <RoomSourceSelects {...p} />
      <NumberField
        id="indoor-existing-cadr"
        label="Existing Purifier CADR (m³/h, 0 if none)"
        value={p.existingPurifierCadr}
        min={c.MIN_CADR_M3H}
        max={c.MAX_CADR_M3H}
        step={CADR_STEP_M3H}
        inputMode="numeric"
        onChangeValue={(v) => p.onChangeExistingPurifierCadr(Math.max(0, v))}
      />
    </SectionCard>
  );
});
