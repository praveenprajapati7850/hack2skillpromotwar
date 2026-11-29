import { memo } from 'react';
import { MapPin, Menu, RefreshCw } from 'lucide-react';
import type { LocationPoint } from '@vayu/shared';

interface TopBarProps {
  activeLabel: string;
  location: LocationPoint;
  loading: boolean;
  onOpenMobileMenu: () => void;
  onOpenLocationModal: () => void;
  onRefresh: () => void;
}

const HEADER_CLS =
  'sticky top-0 z-20 flex h-16 items-center justify-between gap-4 border-b border-slate-200 bg-white px-4 sm:px-6 lg:px-8';
const LOC_BTN_CLS =
  'inline-flex min-h-11 shrink-0 items-center gap-2 rounded-lg border border-slate-300 bg-white px-3 py-2 text-xs font-medium whitespace-nowrap text-slate-800 transition-colors hover:bg-slate-50';
const REFRESH_BTN_CLS =
  'inline-flex min-h-11 min-w-11 shrink-0 items-center justify-center gap-1.5 rounded-lg bg-teal-700 px-3 py-2 text-xs font-medium whitespace-nowrap text-white transition-colors hover:bg-teal-800 disabled:opacity-60';

function TopBarActions(p: TopBarProps) {
  return (
    <div className="flex shrink-0 items-center gap-2">
      <button
        type="button"
        onClick={p.onOpenLocationModal}
        aria-label={`Change location, currently ${p.location.name}`}
        className={LOC_BTN_CLS}
      >
        <MapPin aria-hidden="true" className="h-3.5 w-3.5 text-teal-700" />
        <span className="max-w-[110px] truncate sm:max-w-[140px]">{p.location.name}</span>
      </button>
      <button
        type="button"
        onClick={p.onRefresh}
        disabled={p.loading}
        aria-label="Refresh air quality data"
        className={REFRESH_BTN_CLS}
      >
        <RefreshCw
          aria-hidden="true"
          className={`h-3.5 w-3.5 ${p.loading ? 'animate-spin' : ''}`}
        />
        <span className="hidden sm:inline">Refresh</span>
      </button>
    </div>
  );
}

/** Sticky application header displaying current section breadcrumb, city picker trigger, and refresh button. */
export const TopBar = memo(function TopBar(p: TopBarProps) {
  const regionSuffix = p.location.region ? `, ${p.location.region}` : '';
  return (
    <header className={HEADER_CLS}>
      <div className="flex min-w-0 items-center gap-3">
        <button
          type="button"
          onClick={p.onOpenMobileMenu}
          aria-label="Open navigation menu"
          className="flex min-h-11 min-w-11 items-center justify-center rounded-lg text-slate-700 hover:bg-slate-100 lg:hidden"
        >
          <Menu aria-hidden="true" className="h-5 w-5" />
        </button>
        <div className="flex min-w-0 items-center gap-2 text-sm text-slate-600">
          <span className="truncate font-semibold text-slate-900">{p.activeLabel}</span>
          <span aria-hidden="true" className="hidden sm:inline">
            /
          </span>
          <span className="hidden truncate sm:inline">
            {p.location.name}
            {regionSuffix}
          </span>
        </div>
      </div>
      <TopBarActions {...p} />
    </header>
  );
});
