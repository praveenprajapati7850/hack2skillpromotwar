import { memo } from 'react';
import type { SensitivityGroup, SupportedLanguage } from '@vayu/shared';

const SENSITIVITY_OPTIONS: ReadonlyArray<{ id: SensitivityGroup; label: string }> = [
  { id: 'general-adult', label: 'General Adult' },
  { id: 'children', label: 'Children (< 12 yrs)' },
  { id: 'seniors', label: 'Older Adults (60+)' },
  { id: 'asthma-respiratory', label: 'Asthma / Respiratory Sensitivity' },
  { id: 'outdoor-runner', label: 'Outdoor Runner / Cyclist' },
  { id: 'remote-worker', label: 'Work From Home' },
];

/** Supported multilingual advisory languages. */
export const LANGUAGE_OPTIONS: ReadonlyArray<{ id: SupportedLanguage; label: string }> = [
  { id: 'en', label: 'English' },
  { id: 'hi', label: 'हिन्दी (Hindi)' },
  { id: 'mr', label: 'मराठी (Marathi)' },
  { id: 'ta', label: 'தமிழ் (Tamil)' },
  { id: 'bn', label: 'বাংলা (Bengali)' },
];

interface SensitivitySelectorProps {
  selected: readonly SensitivityGroup[];
  onToggle: (group: SensitivityGroup) => void;
}

const ITEM_BASE_CLS =
  'flex min-h-11 cursor-pointer items-center gap-2.5 rounded-lg border px-3 py-2 text-xs transition-colors';

/** Checkbox group allowing households to select one or more respiratory sensitivity profiles with 44px minimum touch targets. */
export const SensitivitySelector = memo(function SensitivitySelector(
  p: SensitivitySelectorProps,
) {
  return (
    <fieldset>
      <legend className="text-xs font-medium text-slate-800">
        Household Sensitivity Groups
      </legend>
      <div className="mt-2.5 grid grid-cols-1 gap-2 sm:grid-cols-2">
        {SENSITIVITY_OPTIONS.map((opt) => {
          const checked = p.selected.includes(opt.id);
          const stateCls = checked
            ? 'border-teal-700 bg-teal-50/60 font-medium text-slate-900'
            : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50';
          return (
            <label key={opt.id} className={`${ITEM_BASE_CLS} ${stateCls}`}>
              <input
                type="checkbox"
                checked={checked}
                onChange={() => p.onToggle(opt.id)}
                className="h-4 w-4 accent-teal-700"
              />
              <span>{opt.label}</span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
});
