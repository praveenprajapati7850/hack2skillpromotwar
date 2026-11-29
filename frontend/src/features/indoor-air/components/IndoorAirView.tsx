import { useMemo, useState } from 'react';
import type { IndoorIntervention, RoomInput } from '@vayu/shared';
import { SectionCard } from '../../../components/SectionCard';
import { useAppState } from '../../../context/AppContext';
import { useIndoorExposureModel } from '../../../hooks/useExposureComparison';
import { useAirAnalytics } from '../../dashboard/hooks/useAirAnalytics';
import { CadrResultsCard } from './CadrResultsCard';
import { RoomInputsCard } from './RoomInputsCard';

const DEFAULT_WINDOW_HOURS = 2;
const INITIAL_ROOM: Omit<RoomInput, 'outdoorPm25'> = {
  roomName: 'Master Bedroom',
  lengthFt: 15,
  widthFt: 12,
  heightFt: 10,
  cookingFuel: 'lpg',
  ventilation: 'closed-ac',
  existingPurifierCadrM3h: 180,
};

function InterventionRow({ tip }: { tip: IndoorIntervention }) {
  return (
    <div className="grid grid-cols-1 gap-3 py-4 first:pt-0 last:pb-0 md:grid-cols-12">
      <div className="md:col-span-4">
        <p className="text-sm font-semibold text-slate-900">{tip.title}</p>
        <p className="mt-1 text-xs font-medium text-teal-800">
          {tip.costTier} · {tip.timingNote}
        </p>
      </div>
      <div className="md:col-span-4">
        <p className="text-xs font-medium text-slate-600">Mechanism &amp; Benefit</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-800">
          {tip.expectedImpact}
        </p>
      </div>
      <div className="md:col-span-4">
        <p className="text-xs font-medium text-slate-600">Why It Works</p>
        <p className="mt-1 text-xs leading-relaxed text-slate-700">{tip.whyItWorks}</p>
      </div>
    </div>
  );
}

function InterventionsList({ items }: { items: readonly IndoorIntervention[] }) {
  return (
    <SectionCard>
      <h2 className="text-base font-semibold text-slate-900">
        Affordable Indoor Air Improvements
      </h2>
      <p className="mt-0.5 text-xs text-slate-600">
        Practical zero-cost and low-cost source control steps tailored to your cooking
        fuel and local forecast.
      </p>
      <div className="mt-5 divide-y divide-slate-200">
        {items.map((tip) => (
          <InterventionRow key={tip.id} tip={tip} />
        ))}
      </div>
    </SectionCard>
  );
}

function useRoomFormState() {
  const [room, setRoom] = useState(INITIAL_ROOM);
  const setField =
    <K extends keyof typeof INITIAL_ROOM>(k: K) =>
    (val: (typeof INITIAL_ROOM)[K]) =>
      setRoom((prev) => ({ ...prev, [k]: val }));
  const inputProps = {
    ...room,
    existingPurifierCadr: room.existingPurifierCadrM3h,
    onChangeRoomName: setField('roomName'),
    onChangeLengthFt: setField('lengthFt'),
    onChangeWidthFt: setField('widthFt'),
    onChangeHeightFt: setField('heightFt'),
    onChangeCookingFuel: setField('cookingFuel'),
    onChangeVentilation: setField('ventilation'),
    onChangeExistingPurifierCadr: setField('existingPurifierCadrM3h'),
  };
  return { room, inputProps };
}

function useIndoorViewData() {
  const { snapshot, profile, clock } = useAppState();
  const { ambientPm25, windowAnalysis } = useAirAnalytics(
    snapshot,
    profile.sensitivityGroups,
    DEFAULT_WINDOW_HOURS,
    clock,
  );
  const { room, inputProps } = useRoomFormState();
  const rawRoomInput = useMemo<RoomInput>(
    () => ({ ...room, outdoorPm25: ambientPm25 }),
    [room, ambientPm25],
  );
  const model = useIndoorExposureModel(
    rawRoomInput,
    windowAnalysis?.cleanestHourLabel ?? null,
  );
  return { roomName: room.roomName, ambientPm25, inputProps, ...model };
}

/** Indoor Air module combining room geometry, CADR sizing, and low-cost source controls. */
export function IndoorAirView() {
  const d = useIndoorViewData();
  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 gap-8 lg:grid-cols-12">
        <RoomInputsCard {...d.inputProps} />
        <CadrResultsCard
          roomName={d.roomName}
          ambientPm25={d.ambientPm25}
          cadrResult={d.cadrResult}
        />
      </div>
      <InterventionsList items={d.interventions} />
    </div>
  );
}

export default IndoorAirView;
