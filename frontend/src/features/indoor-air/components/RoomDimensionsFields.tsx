import { memo } from 'react';
import { INDOOR_MODEL_CONSTANTS } from '@vayu/shared';
import { NumberField } from '../../../components/FormFields';

interface RoomDimensionsFieldsProps {
  lengthFt: number;
  widthFt: number;
  heightFt: number;
  onChangeLengthFt: (v: number) => void;
  onChangeWidthFt: (v: number) => void;
  onChangeHeightFt: (v: number) => void;
}

const { MIN_DIMENSION_FT, MAX_DIMENSION_FT, MIN_HEIGHT_FT, MAX_HEIGHT_FT } =
  INDOOR_MODEL_CONSTANTS;
const DIMENSION_STEP_FT = 0.5;

function buildFieldSpecs(p: RoomDimensionsFieldsProps) {
  return [
    [
      'indoor-length',
      'Length (ft)',
      p.lengthFt,
      MIN_DIMENSION_FT,
      MAX_DIMENSION_FT,
      p.onChangeLengthFt,
    ],
    [
      'indoor-width',
      'Width (ft)',
      p.widthFt,
      MIN_DIMENSION_FT,
      MAX_DIMENSION_FT,
      p.onChangeWidthFt,
    ],
    [
      'indoor-height',
      'Ceiling (ft)',
      p.heightFt,
      MIN_HEIGHT_FT,
      MAX_HEIGHT_FT,
      p.onChangeHeightFt,
    ],
  ] as const;
}

/** Three-column numeric room geometry inputs (length, width, ceiling height in feet). */
export const RoomDimensionsFields = memo(function RoomDimensionsFields(
  p: RoomDimensionsFieldsProps,
) {
  return (
    <div className="grid grid-cols-3 gap-3">
      {buildFieldSpecs(p).map(([id, label, value, min, max, onChangeValue]) => (
        <NumberField
          key={id}
          id={id}
          label={label}
          value={value}
          min={min}
          max={max}
          step={DIMENSION_STEP_FT}
          onChangeValue={onChangeValue}
        />
      ))}
    </div>
  );
});
