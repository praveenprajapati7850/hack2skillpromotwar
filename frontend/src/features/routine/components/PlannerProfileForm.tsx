import { memo, useCallback, type FormEvent } from 'react';
import { Sparkles } from 'lucide-react';
import type { HouseholdProfile, SensitivityGroup } from '@vayu/shared';
import { PlannerProfileFields } from './PlannerProfileFields';
import { SensitivitySelector } from './SensitivitySelector';

interface PlannerProfileFormProps {
  locationName: string;
  profile: HouseholdProfile;
  loading: boolean;
  error: string | null;
  onUpdateProfile: (next: HouseholdProfile) => void;
  onSubmit: (e: FormEvent) => void;
}

const MAX_CONTEXT_LENGTH = 200;
const TEXTAREA_CLS =
  'mt-1.5 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-teal-700';
const SUBMIT_BTN_CLS =
  'inline-flex min-h-11 w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-4 py-2.5 text-sm font-medium whitespace-nowrap text-white transition-colors hover:bg-teal-800 disabled:cursor-not-allowed disabled:opacity-60';
const FORM_CLS =
  'space-y-6 rounded-xl border border-slate-200 bg-white p-6 lg:col-span-5';

function FormIntro({ locationName }: { locationName: string }) {
  return (
    <div>
      <h2 className="text-base font-semibold text-slate-900">
        Household &amp; Lifestyle Profile
      </h2>
      <p className="mt-1 text-xs text-slate-600">
        Your routine is grounded strictly in {locationName}&rsquo;s validated 24-hour
        forecast and deterministic exposure math.
      </p>
    </div>
  );
}

function ContextTextarea({
  text,
  onChange,
}: {
  text: string;
  onChange: (value: string) => void;
}) {
  return (
    <textarea
      id="planner-custom-context"
      rows={2}
      maxLength={MAX_CONTEXT_LENGTH}
      aria-describedby="planner-context-hint"
      value={text}
      onChange={(e) => onChange(e.target.value)}
      placeholder="e.g., School drop-off at 7:45 AM, evening walk with grandfather..."
      className={TEXTAREA_CLS}
    />
  );
}

function CustomContextField({
  profile,
  onUpdateProfile,
}: {
  profile: HouseholdProfile;
  onUpdateProfile: (next: HouseholdProfile) => void;
}) {
  const text = profile.customContext ?? '';
  return (
    <div>
      <label
        htmlFor="planner-custom-context"
        className="block text-xs font-medium text-slate-800"
      >
        Optional Routine Context (max {MAX_CONTEXT_LENGTH} chars)
      </label>
      <ContextTextarea
        text={text}
        onChange={(customContext) => onUpdateProfile({ ...profile, customContext })}
      />
      <p id="planner-context-hint" className="mt-1 text-xs text-slate-600">
        {text.length}/{MAX_CONTEXT_LENGTH} characters
      </p>
    </div>
  );
}

function FormActionsFooter({
  loading,
  error,
}: {
  loading: boolean;
  error: string | null;
}) {
  return (
    <>
      <button type="submit" disabled={loading} className={SUBMIT_BTN_CLS}>
        <Sparkles aria-hidden="true" className="h-4 w-4" />
        {loading ? 'Generating Grounded Routine...' : 'Generate Personalized Plan'}
      </button>
      {error && (
        <p className="text-xs text-rose-800" role="alert">
          {error}
        </p>
      )}
    </>
  );
}

/** Accessible household and commute profile form for daily routine generation. */
export const PlannerProfileForm = memo(function PlannerProfileForm(
  p: PlannerProfileFormProps,
) {
  const { profile, onUpdateProfile } = p;
  const toggleSensitivity = useCallback(
    (group: SensitivityGroup) => {
      const has = profile.sensitivityGroups.includes(group);
      const next = has
        ? profile.sensitivityGroups.filter((g) => g !== group)
        : [...profile.sensitivityGroups, group];
      if (next.length > 0) onUpdateProfile({ ...profile, sensitivityGroups: next });
    },
    [profile, onUpdateProfile],
  );
  return (
    <form onSubmit={p.onSubmit} className={FORM_CLS}>
      <FormIntro locationName={p.locationName} />
      <SensitivitySelector
        selected={profile.sensitivityGroups}
        onToggle={toggleSensitivity}
      />
      <PlannerProfileFields profile={profile} onUpdateProfile={onUpdateProfile} />
      <CustomContextField profile={profile} onUpdateProfile={onUpdateProfile} />
      <FormActionsFooter loading={p.loading} error={p.error} />
    </form>
  );
});
