import { memo, useMemo } from 'react';
import type { AirQualitySnapshot } from '@vayu/shared';
import { CopyButton } from '../../../components/CopyButton';
import { SectionCard } from '../../../components/SectionCard';
import { buildFamilyAdvisory } from './civicDraftBuilders';

const PRE_CLS =
  'overflow-x-auto rounded-lg border border-slate-200 bg-slate-50 p-3.5 font-mono text-xs leading-relaxed whitespace-pre-wrap text-slate-800';

function AdvisoryBody({ text }: { text: string }) {
  return (
    <div className="space-y-4">
      <h2 className="text-base font-semibold text-slate-900">
        Shareable Family &amp; RWA Air Advisory
      </h2>
      <p className="mt-0.5 text-xs text-slate-600">
        Text card grounded in the active location&rsquo;s CPCB AQI, source label, and
        health advisory for WhatsApp or family groups.
      </p>
      <pre className={PRE_CLS}>{text}</pre>
      <p className="text-xs leading-relaxed text-slate-600">
        <strong className="font-medium text-slate-800">
          Civic Escalation Channels (India):{' '}
        </strong>
        CPCB Sameer Portal &amp; App · State PCB Grievances · Municipal 311 / Green Delhi
        / Swachhata Helplines.
      </p>
    </div>
  );
}

/** Shareable family and RWA air-quality advisory card for neighbourhood messaging. */
export const CivicAdvisoryCard = memo(function CivicAdvisoryCard(p: {
  snapshot: AirQualitySnapshot | null;
}) {
  const text = useMemo(() => buildFamilyAdvisory(p.snapshot), [p.snapshot]);
  return (
    <SectionCard className="flex flex-col justify-between space-y-4">
      <AdvisoryBody text={text} />
      <CopyButton
        text={text}
        label="Copy Family Advisory"
        copiedLabel="Copied Family Advisory"
        variant="primary"
      />
    </SectionCard>
  );
});
