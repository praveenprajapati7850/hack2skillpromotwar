import { Loader2, Search } from 'lucide-react';
import type { LocationPoint } from '@vayu/shared';
import { LocationListItem } from './LocationListItem';

const SEARCH_INPUT_CLS =
  'min-h-11 w-full rounded-lg border border-slate-300 bg-white py-2.5 pr-10 pl-10 text-sm text-slate-900 placeholder:text-slate-500 focus:border-teal-700';
const ICON_L_CLS =
  'pointer-events-none absolute top-1/2 left-3.5 h-4 w-4 -translate-y-1/2 text-slate-500';
const ICON_R_CLS =
  'absolute top-1/2 right-3.5 h-4 w-4 -translate-y-1/2 animate-spin text-teal-700';

function isSameCity(a: LocationPoint, b: LocationPoint): boolean {
  return a.id === b.id || (a.name === b.name && a.region === b.region);
}

function SearchInputRow(p: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  query: string;
  loading: boolean;
  onChange: (q: string) => void;
}) {
  return (
    <div className="relative">
      <Search aria-hidden="true" className={ICON_L_CLS} />
      <input
        ref={p.inputRef}
        id="location-search-input"
        type="search"
        value={p.query}
        onChange={(e) => p.onChange(e.target.value)}
        placeholder="Search city (e.g. Jaipur, Lucknow, Bengaluru, London)…"
        className={SEARCH_INPUT_CLS}
      />
      {p.loading && <Loader2 aria-hidden="true" className={ICON_R_CLS} />}
    </div>
  );
}

function SearchBox(p: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  query: string;
  loading: boolean;
  error: string | null;
  onChange: (q: string) => void;
}) {
  return (
    <>
      <label htmlFor="location-search-input" className="sr-only">
        Search city or locality
      </label>
      <SearchInputRow
        inputRef={p.inputRef}
        query={p.query}
        loading={p.loading}
        onChange={p.onChange}
      />
      {p.error && (
        <p role="alert" className="mt-2 text-xs text-rose-700">
          {p.error}
        </p>
      )}
    </>
  );
}

function ResultsList(p: {
  list: readonly LocationPoint[];
  currentLocation: LocationPoint;
  query: string;
  onPick: (loc: LocationPoint) => void;
}) {
  if (p.list.length === 0) {
    return (
      <div className="rounded-lg border border-slate-200 bg-slate-50 p-6 text-center text-sm text-slate-600">
        No matching cities found for &ldquo;{p.query}&rdquo;. Try another spelling.
      </div>
    );
  }
  return (
    <ul className="space-y-1">
      {p.list.map((loc) => (
        <LocationListItem
          key={loc.id}
          location={loc}
          isActive={isSameCity(loc, p.currentLocation)}
          onChoose={p.onPick}
        />
      ))}
    </ul>
  );
}

function ResultsSection(p: {
  statusText: string;
  list: readonly LocationPoint[];
  currentLocation: LocationPoint;
  query: string;
  onPick: (loc: LocationPoint) => void;
}) {
  return (
    <div className="mt-4">
      <p className="mb-2 text-xs font-medium text-slate-600" aria-live="polite">
        {p.statusText}
      </p>
      <div className="max-h-72 overflow-y-auto">
        <ResultsList
          list={p.list}
          currentLocation={p.currentLocation}
          query={p.query}
          onPick={p.onPick}
        />
      </div>
    </div>
  );
}

/** Search input and scrollable matching city list inside `LocationSelectorModal`. */
export function LocationModalBody(p: {
  inputRef: React.RefObject<HTMLInputElement | null>;
  query: string;
  loading: boolean;
  error: string | null;
  statusText: string;
  list: readonly LocationPoint[];
  currentLocation: LocationPoint;
  onChangeQuery: (q: string) => void;
  onPick: (loc: LocationPoint) => void;
}) {
  return (
    <div className="p-5">
      <SearchBox
        inputRef={p.inputRef}
        query={p.query}
        loading={p.loading}
        error={p.error}
        onChange={p.onChangeQuery}
      />
      <ResultsSection
        statusText={p.statusText}
        list={p.list}
        currentLocation={p.currentLocation}
        query={p.query}
        onPick={p.onPick}
      />
    </div>
  );
}
