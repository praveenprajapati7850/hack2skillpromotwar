import { useRef } from 'react';
import { X } from 'lucide-react';
import type { LocationPoint } from '@vayu/shared';
import { useAccessibleDialog } from '../../hooks/useAccessibleDialog';
import { useLocationSearch } from '../../hooks/useLocationSearch';
import { LocationModalBody } from './LocationModalBody';

interface LocationSelectorModalProps {
  isOpen: boolean;
  currentLocation: LocationPoint;
  onSelect: (loc: LocationPoint) => void;
  onClose: () => void;
}

const DIALOG_CLS =
  'fixed inset-0 z-50 m-auto w-full max-w-lg rounded-xl border border-slate-200 bg-white p-0 text-slate-900 shadow-xl backdrop:bg-slate-900/40 backdrop:backdrop-blur-xs';
const CLOSE_CLS =
  'inline-flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 hover:text-slate-800';

function ModalHeader({ onClose }: { onClose: () => void }) {
  return (
    <div className="flex items-center justify-between border-b border-slate-200 px-5 py-4">
      <div>
        <h2 id="location-modal-title" className="text-base font-semibold text-slate-900">
          Select Location
        </h2>
        <p id="location-modal-description" className="text-xs text-slate-600">
          Search any city globally via Open-Meteo geocoding or choose a major Indian city.
        </p>
      </div>
      <button
        type="button"
        onClick={onClose}
        aria-label="Close location selector"
        className={CLOSE_CLS}
      >
        <X aria-hidden="true" className="h-5 w-5" />
      </button>
    </div>
  );
}

function ModalBodyWrapper(p: {
  currentLocation: LocationPoint;
  onSelect: (loc: LocationPoint) => void;
  onClose: () => void;
  inputRef: React.RefObject<HTMLInputElement | null>;
  search: ReturnType<typeof useLocationSearch>;
}) {
  const onPick = (loc: LocationPoint) => {
    p.onSelect(loc);
    p.onClose();
  };
  return (
    <div className="w-full">
      <ModalHeader onClose={p.onClose} />
      <LocationModalBody
        inputRef={p.inputRef}
        list={p.search.displayedList}
        currentLocation={p.currentLocation}
        onChangeQuery={p.search.setQuery}
        onPick={onPick}
        {...p.search}
      />
    </div>
  );
}

/** Accessible city search and preset selector modal dialog. */
export function LocationSelectorModal(p: LocationSelectorModalProps) {
  const inputRef = useRef<HTMLInputElement | null>(null);
  const { dialogRef } = useAccessibleDialog({
    isOpen: p.isOpen,
    onClose: p.onClose,
    initialFocusRef: inputRef,
  });
  const search = useLocationSearch(p.isOpen);
  return (
    <dialog
      ref={dialogRef}
      aria-labelledby="location-modal-title"
      aria-describedby="location-modal-description"
      className={DIALOG_CLS}
    >
      {p.isOpen && (
        <ModalBodyWrapper
          currentLocation={p.currentLocation}
          onSelect={p.onSelect}
          onClose={p.onClose}
          inputRef={inputRef}
          search={search}
        />
      )}
    </dialog>
  );
}
