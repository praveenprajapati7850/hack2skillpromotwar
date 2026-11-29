import { memo, useEffect, useRef, useState } from 'react';

const CONTROL_CLS =
  'mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 focus:border-teal-700';

/** Option item passed to `SelectField`. */
export type SelectOption = readonly [value: string, label: string];

interface SelectFieldProps {
  id: string;
  label: string;
  value: string;
  options: readonly SelectOption[];
  onChange: (value: string) => void;
}

/** Accessible labeled select input with consistent spacing and focus styling. */
export const SelectField = memo(function SelectField(p: SelectFieldProps) {
  return (
    <div>
      <label htmlFor={p.id} className="block text-xs font-medium text-slate-800">
        {p.label}
      </label>
      <select
        id={p.id}
        value={p.value}
        onChange={(e) => p.onChange(e.target.value)}
        className={CONTROL_CLS}
      >
        {p.options.map(([val, text]) => (
          <option key={val} value={val}>
            {text}
          </option>
        ))}
      </select>
    </div>
  );
});

interface NumberFieldProps {
  id: string;
  label: string;
  value: number;
  min: number;
  max: number;
  step: number;
  inputMode?: 'decimal' | 'numeric';
  hint?: string;
  onChangeValue: (val: number) => void;
}

function commitNumericDraft(
  raw: string,
  min: number,
  lastRef: React.MutableRefObject<number>,
  onChangeValue: (val: number) => void,
) {
  if (raw.trim() === '') {
    if (min === 0) {
      lastRef.current = 0;
      onChangeValue(0);
    }
    return;
  }
  const parsed = Number(raw);
  if (Number.isFinite(parsed)) {
    lastRef.current = parsed;
    onChangeValue(parsed);
  }
}

function useNumericInputText(
  value: number,
  min: number,
  onChangeValue: (val: number) => void,
) {
  const [text, setText] = useState(String(value));
  const lastRef = useRef(value);
  useEffect(() => {
    if (value !== lastRef.current) {
      lastRef.current = value;
      setText(String(value));
    }
  }, [value]);
  const handleChange = (raw: string) => {
    setText(raw);
    commitNumericDraft(raw, min, lastRef, onChangeValue);
  };
  const handleBlur = () => {
    lastRef.current = value;
    setText(String(value));
  };
  return { text, handleChange, handleBlur };
}

/** Accessible labeled numeric input with tabular numerals and optional hint text. */
export const NumberField = memo(function NumberField(p: NumberFieldProps) {
  const hintId = p.hint ? `${p.id}-hint` : undefined;
  const num = useNumericInputText(p.value, p.min, p.onChangeValue);
  return (
    <div>
      <label htmlFor={p.id} className="block text-xs font-medium text-slate-800">
        {p.label}
      </label>
      <input
        id={p.id}
        type="number"
        inputMode={p.inputMode ?? 'decimal'}
        min={p.min}
        max={p.max}
        step={p.step}
        aria-describedby={hintId}
        value={num.text}
        onChange={(e) => num.handleChange(e.target.value)}
        onBlur={num.handleBlur}
        className={`${CONTROL_CLS} font-mono tabular-nums`}
      />
      {p.hint && (
        <p id={hintId} className="mt-1 text-xs text-slate-600">
          {p.hint}
        </p>
      )}
    </div>
  );
});
