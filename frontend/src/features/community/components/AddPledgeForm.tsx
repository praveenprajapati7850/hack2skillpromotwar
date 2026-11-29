import { useState, type FormEvent } from 'react';
import { Plus } from 'lucide-react';
import type { HouseholdPledge } from '@vayu/shared';
import { SelectField, type SelectOption } from '../../../components/FormFields';
import { parsePledgeCategory } from '../../../utils/formParsers';

const MIN_PLEDGE_TITLE_LENGTH = 5;
const CATEGORY_OPTS: readonly SelectOption[] = [
  ['Commute', 'Commute'],
  ['Indoor Air', 'Indoor Air'],
  ['Household Energy', 'Household Energy'],
  ['Community', 'Community'],
];
const INPUT_CLS =
  'mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-teal-700';
const ADD_BTN_CLS =
  'inline-flex min-h-11 w-full items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium whitespace-nowrap text-white hover:bg-teal-800';

function PledgeTitleInput({
  title,
  onTitle,
}: {
  title: string;
  onTitle: (v: string) => void;
}) {
  return (
    <div className="sm:col-span-6">
      <label
        htmlFor="new-pledge-input"
        className="block text-xs font-medium text-slate-800"
      >
        Add Household Pledge
      </label>
      <input
        id="new-pledge-input"
        type="text"
        value={title}
        onChange={(e) => onTitle(e.target.value)}
        placeholder="e.g., Carpool with office colleague twice a week"
        className={INPUT_CLS}
      />
    </div>
  );
}

function PledgeInputRow(p: {
  title: string;
  category: HouseholdPledge['category'];
  onTitle: (v: string) => void;
  onCategory: (c: HouseholdPledge['category']) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-12">
      <PledgeTitleInput title={p.title} onTitle={p.onTitle} />
      <div className="sm:col-span-4">
        <SelectField
          id="new-pledge-category"
          label="Category"
          value={p.category}
          options={CATEGORY_OPTS}
          onChange={(v) => p.onCategory(parsePledgeCategory(v, p.category))}
        />
      </div>
      <div className="flex items-end sm:col-span-2">
        <button type="submit" className={ADD_BTN_CLS}>
          <Plus aria-hidden="true" className="h-4 w-4" />
          Add
        </button>
      </div>
    </div>
  );
}

function useAddPledgeState(
  onAdd: (title: string, cat: HouseholdPledge['category']) => void,
) {
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<HouseholdPledge['category']>('Commute');
  const [error, setError] = useState<string | null>(null);
  const submit = (e: FormEvent) => {
    e.preventDefault();
    const trimmed = title.trim();
    if (trimmed.length < MIN_PLEDGE_TITLE_LENGTH) {
      setError(
        `Pledge title must be at least ${MIN_PLEDGE_TITLE_LENGTH} characters long.`,
      );
      return;
    }
    setError(null);
    onAdd(trimmed, category);
    setTitle('');
  };
  return { title, setTitle, category, setCategory, error, submit };
}

/** Form allowing users to validate and add a custom clean-air household pledge. */
export function AddPledgeForm(p: {
  onAdd: (title: string, cat: HouseholdPledge['category']) => void;
}) {
  const s = useAddPledgeState(p.onAdd);
  return (
    <form onSubmit={s.submit} className="border-t border-slate-200 pt-4">
      {s.error && (
        <p role="alert" className="mb-3 text-xs text-rose-700">
          {s.error}
        </p>
      )}
      <PledgeInputRow
        title={s.title}
        category={s.category}
        onTitle={s.setTitle}
        onCategory={s.setCategory}
      />
    </form>
  );
}
