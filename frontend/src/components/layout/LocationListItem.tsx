import { memo } from 'react';
import { MapPin } from 'lucide-react';
import type { LocationPoint } from '@vayu/shared';

interface LocationListItemProps {
  location: LocationPoint;
  isActive: boolean;
  onChoose: (loc: LocationPoint) => void;
}

const ITEM_BTN_CLS =
  'flex min-h-11 w-full items-center justify-between px-4 py-3 text-left transition-colors hover:bg-slate-50 focus-visible:bg-slate-50';

/** Single selectable city row inside the location picker modal. */
export const LocationListItem = memo(function LocationListItem(p: LocationListItemProps) {
  const { location, isActive, onChoose } = p;
  const sub = [location.region, location.country].filter(Boolean).join(', ');
  return (
    <li>
      <button
        type="button"
        onClick={() => onChoose(location)}
        className={`${ITEM_BTN_CLS} ${isActive ? 'bg-teal-50/50' : ''}`}
      >
        <div className="min-w-0 pr-3">
          <div className="flex items-center gap-2">
            <MapPin aria-hidden="true" className="h-3.5 w-3.5 shrink-0 text-teal-700" />
            <span className="truncate text-sm font-medium text-slate-900">
              {location.name}
            </span>
            {isActive && (
              <span className="text-xs font-medium text-teal-800">· Active</span>
            )}
          </div>
          <p className="mt-0.5 truncate pl-5 text-xs text-slate-600">{sub}</p>
        </div>
        <span className="shrink-0 font-mono text-xs text-slate-500 tabular-nums">
          {location.lat.toFixed(2)}°, {location.lon.toFixed(2)}°
        </span>
      </button>
    </li>
  );
});
