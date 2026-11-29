import { memo, useMemo, useState } from 'react';
import type { AirQualitySnapshot } from '@vayu/shared';
import { CopyButton } from '../../../components/CopyButton';
import { SelectField } from '../../../components/FormFields';
import { SectionCard } from '../../../components/SectionCard';
import { CivicAdvisoryCard } from './CivicAdvisoryCard';
import { buildIncidentDraft, INCIDENT_OPTS } from './civicDraftBuilders';

const FIELD_CLS =
  'mt-1.5 min-h-11 w-full rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm text-slate-900 placeholder:text-slate-500 focus:border-teal-700';
const PRE_CLS =
  'overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-800';

function LocalityField({
  locality,
  onLocality,
}: {
  locality: string;
  onLocality: (v: string) => void;
}) {
  return (
    <label
      htmlFor="incident-locality"
      className="block text-xs font-medium text-slate-800"
    >
      Locality / Landmark
      <input
        id="incident-locality"
        type="text"
        autoComplete="address-level2"
        value={locality}
        onChange={(e) => onLocality(e.target.value)}
        placeholder="Ward / sector / street"
        className={FIELD_CLS}
      />
    </label>
  );
}

function ObservationDetailsField({
  details,
  onDetails,
}: {
  details: string;
  onDetails: (v: string) => void;
}) {
  return (
    <label
      htmlFor="incident-details"
      className="block text-xs font-medium text-slate-800"
    >
      Observation Details
      <textarea
        id="incident-details"
        rows={2}
        value={details}
        onChange={(e) => onDetails(e.target.value)}
        placeholder="e.g., Burning dry leaves near Sector 14 park gate since 6:30 PM..."
        className={FIELD_CLS}
      />
    </label>
  );
}

function IncidentTopRow(p: {
  type: string;
  locality: string;
  onType: (v: string) => void;
  onLocality: (v: string) => void;
}) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
      <SelectField
        id="incident-type"
        label="Incident Type"
        value={p.type}
        options={INCIDENT_OPTS}
        onChange={p.onType}
      />
      <LocalityField locality={p.locality} onLocality={p.onLocality} />
    </div>
  );
}

function IncidentCardHeader() {
  return (
    <>
      <h2 className="text-base font-semibold text-slate-900">
        Neighbourhood Pollution Report Template
      </h2>
      <p className="mt-0.5 text-xs text-slate-600">
        Structured incident summary ready for the CPCB Sameer app, state PCB portal, or
        municipal helpline.
      </p>
    </>
  );
}

function IncidentReportCard(p: { snapshot: AirQualitySnapshot | null }) {
  const [type, setType] = useState<string>(INCIDENT_OPTS[0]?.[0] ?? '');
  const [locality, setLocality] = useState(p.snapshot?.location.name ?? '');
  const [details, setDetails] = useState('');
  const draft = useMemo(
    () => buildIncidentDraft(p.snapshot, type, locality, details),
    [details, type, locality, p.snapshot],
  );
  return (
    <SectionCard className="space-y-4">
      <IncidentCardHeader />
      <IncidentTopRow
        type={type}
        locality={locality}
        onType={setType}
        onLocality={setLocality}
      />
      <ObservationDetailsField details={details} onDetails={setDetails} />
      <pre className={PRE_CLS}>{draft}</pre>
      <CopyButton
        text={draft}
        label="Copy Report Template"
        copiedLabel="Copied Report Template"
      />
    </SectionCard>
  );
}

/** Civic pollution incident report template paired with a shareable family advisory card. */
export const CivicReportingPanels = memo(function CivicReportingPanels(p: {
  snapshot: AirQualitySnapshot | null;
}) {
  return (
    <div className="grid grid-cols-1 gap-8 lg:grid-cols-2">
      <IncidentReportCard snapshot={p.snapshot} />
      <CivicAdvisoryCard snapshot={p.snapshot} />
    </div>
  );
});
