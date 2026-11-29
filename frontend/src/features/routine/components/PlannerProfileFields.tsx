import { memo } from 'react';
import type { HouseholdProfile } from '@vayu/shared';
import {
  NumberField,
  SelectField,
  type SelectOption,
} from '../../../components/FormFields';
import {
  getTransportModeOptions,
  parseCookingFuel,
  parseOutdoorWindow,
  parseSupportedLanguage,
  parseTransportModeId,
} from '../../../utils/formParsers';
import { LANGUAGE_OPTIONS } from './SensitivitySelector';

interface PlannerProfileFieldsProps {
  profile: HouseholdProfile;
  onUpdateProfile: (next: HouseholdProfile) => void;
}

const MIN_COMMUTE_KM = 0.5;
const MAX_COMMUTE_KM = 120;
const COMMUTE_STEP_KM = 0.5;
const MODE_OPTS: readonly SelectOption[] = getTransportModeOptions().map((o) => [
  o.id,
  o.label,
]);
const LANG_OPTS: readonly SelectOption[] = LANGUAGE_OPTIONS.map((l) => [l.id, l.label]);
const COOK_OPTS: readonly SelectOption[] = [
  ['lpg', 'LPG / Piped Gas'],
  ['induction', 'Electric / Induction'],
  ['biomass-kerosene', 'Biomass / Kerosene'],
];
const WINDOW_OPTS: readonly SelectOption[] = [
  ['early-morning', 'Morning (6–9 AM)'],
  ['midday', 'Midday (12–4 PM)'],
  ['evening', 'Evening (5–8 PM)'],
];

function PurifierCheckbox(p: PlannerProfileFieldsProps) {
  return (
    <div className="flex items-end pb-1">
      <label className="flex min-h-11 cursor-pointer items-center gap-2.5 text-sm text-slate-800">
        <input
          type="checkbox"
          checked={p.profile.hasPurifier}
          onChange={(e) =>
            p.onUpdateProfile({ ...p.profile, hasPurifier: e.target.checked })
          }
          className="h-4 w-4 accent-teal-700"
        />
        <span>HEPA air purifier at home</span>
      </label>
    </div>
  );
}

function CommutePairFields({
  profile: pr,
  onUpdateProfile: set,
}: PlannerProfileFieldsProps) {
  return (
    <>
      <SelectField
        id="planner-commute-mode"
        label="Primary Commute Mode"
        value={pr.commuteMode}
        options={MODE_OPTS}
        onChange={(v) =>
          set({ ...pr, commuteMode: parseTransportModeId(v, pr.commuteMode) })
        }
      />
      <NumberField
        id="planner-commute-dist"
        label="One-Way Distance (km)"
        value={pr.commuteDistanceKm}
        min={MIN_COMMUTE_KM}
        max={MAX_COMMUTE_KM}
        step={COMMUTE_STEP_KM}
        hint="0.5 to 120 km one-way"
        onChangeValue={(v) => v > 0 && set({ ...pr, commuteDistanceKm: v })}
      />
    </>
  );
}

function CookingAndLanguageFields({
  profile: pr,
  onUpdateProfile: set,
}: PlannerProfileFieldsProps) {
  return (
    <>
      <SelectField
        id="planner-cooking-fuel"
        label="Primary Cooking Fuel"
        value={pr.cookingFuel}
        options={COOK_OPTS}
        onChange={(v) => set({ ...pr, cookingFuel: parseCookingFuel(v, pr.cookingFuel) })}
      />
      <SelectField
        id="planner-language"
        label="Advisory Language"
        value={pr.language}
        options={LANG_OPTS}
        onChange={(v) => set({ ...pr, language: parseSupportedLanguage(v, pr.language) })}
      />
    </>
  );
}

/** Household commute, cooking fuel, language, outdoor slot, and HEPA purifier controls. */
export const PlannerProfileFields = memo(function PlannerProfileFields(
  p: PlannerProfileFieldsProps,
) {
  const { profile: pr, onUpdateProfile: set } = p;
  return (
    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
      <CommutePairFields {...p} />
      <CookingAndLanguageFields {...p} />
      <SelectField
        id="planner-outdoor-pref"
        label="Preferred Outdoor Slot"
        value={pr.preferredOutdoorWindow}
        options={WINDOW_OPTS}
        onChange={(v) =>
          set({
            ...pr,
            preferredOutdoorWindow: parseOutdoorWindow(v, pr.preferredOutdoorWindow),
          })
        }
      />
      <PurifierCheckbox {...p} />
    </div>
  );
});
