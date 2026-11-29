import {
  DEFAULT_LOCATION,
  STORAGE_SCHEMA_VERSION,
  StoredLocationEnvelopeSchema,
  StoredPledgesEnvelopeSchema,
  StoredProfileEnvelopeSchema,
  type HouseholdPledge,
  type HouseholdProfile,
  type LocationPoint,
} from '@vayu/shared';

const [PROFILE_KEY, LOCATION_KEY, PLEDGES_KEY] = [
  'vayusaathi_profile_v1',
  'vayusaathi_location_v1',
  'vayusaathi_pledges_v1',
];
const SEED_ISO = '2026-01-01T00:00:00.000Z';

/** Default initial household profile when no valid saved state exists. */
export const DEFAULT_HOUSEHOLD_PROFILE: Readonly<HouseholdProfile> = {
  sensitivityGroups: ['general-adult'],
  commuteMode: 'solo-petrol-car',
  commuteDistanceKm: 12,
  preferredOutdoorWindow: 'early-morning',
  cookingFuel: 'lpg',
  hasPurifier: false,
  language: 'en',
  customContext: '',
};

/** Default clean-air household pledges seeded on first visit. */
export const DEFAULT_PLEDGES: readonly HouseholdPledge[] = [
  {
    id: 'pledge-transit-2d',
    title: 'Shift at least 2 weekly commutes from private motor to Metro/Bus',
    category: 'Commute',
    estimatedCo2Impact: 'Modeled operational CO₂ reduction depends on corridor distance',
    completed: false,
    updatedAtIso: SEED_ISO,
  },
  {
    id: 'pledge-kitchen-exhaust',
    title: 'Run kitchen chimney/exhaust during every cooking session + 15 min after',
    category: 'Indoor Air',
    estimatedCo2Impact: 'Reduces indoor cooking PM2.5 buildup at zero hardware cost',
    completed: true,
    updatedAtIso: SEED_ISO,
  },
  {
    id: 'pledge-no-dry-sweep',
    title: 'Switch from dry sweeping to damp mopping on Poor/Very Poor AQI days',
    category: 'Indoor Air',
    estimatedCo2Impact: 'Limits coarse dust & PM10 resuspension indoors',
    completed: false,
    updatedAtIso: SEED_ISO,
  },
  {
    id: 'pledge-no-open-burn',
    title: 'Never burn dry leaves or household waste; report local waste burning',
    category: 'Community',
    estimatedCo2Impact: 'Avoids acute neighborhood PM2.5 and dioxin plumes',
    completed: false,
    updatedAtIso: SEED_ISO,
  },
];

function getStorage(custom?: Storage): Storage | null {
  if (custom !== undefined) return custom;
  try {
    return typeof window !== 'undefined' ? window.localStorage : null;
  } catch {
    return null;
  }
}

function loadEnvelope<T>(
  key: string,
  schema: { safeParse: (v: unknown) => { success: boolean; data?: { data: T } } },
  fallback: () => T,
  custom?: Storage,
): T {
  const storage = getStorage(custom);
  if (!storage) return fallback();
  try {
    const raw = storage.getItem(key);
    const parsed = raw ? schema.safeParse(JSON.parse(raw)) : null;
    return parsed?.success && parsed.data ? parsed.data.data : fallback();
  } catch {
    return fallback();
  }
}

function writeEnvelope(key: string, data: unknown, custom?: Storage): boolean {
  const storage = getStorage(custom);
  if (!storage) return false;
  try {
    storage.setItem(key, JSON.stringify({ version: STORAGE_SCHEMA_VERSION, data }));
    return true;
  } catch {
    return false;
  }
}

/** Loads and validates the saved household profile, falling back on missing/corrupt data. */
export const loadSavedProfile = (s?: Storage): HouseholdProfile =>
  loadEnvelope(
    PROFILE_KEY,
    StoredProfileEnvelopeSchema,
    () => ({ ...DEFAULT_HOUSEHOLD_PROFILE }),
    s,
  );
/** Persists a household profile under a versioned storage envelope. */
export const saveProfile = (p: HouseholdProfile, s?: Storage): boolean =>
  writeEnvelope(PROFILE_KEY, p, s);
/** Loads and validates the saved active city, falling back to New Delhi. */
export const loadSavedLocation = (s?: Storage): LocationPoint =>
  loadEnvelope(
    LOCATION_KEY,
    StoredLocationEnvelopeSchema,
    () => ({ ...DEFAULT_LOCATION }),
    s,
  );
/** Persists the active city selection under a versioned storage envelope. */
export const saveLocation = (l: LocationPoint, s?: Storage): boolean =>
  writeEnvelope(LOCATION_KEY, l, s);
/** Loads and validates locally persisted household clean-air pledges. */
export const loadSavedPledges = (s?: Storage): HouseholdPledge[] =>
  loadEnvelope(PLEDGES_KEY, StoredPledgesEnvelopeSchema, () => [...DEFAULT_PLEDGES], s);
/** Persists household clean-air pledges under a versioned storage envelope. */
export const savePledges = (p: readonly HouseholdPledge[], s?: Storage): boolean =>
  writeEnvelope(PLEDGES_KEY, p, s);
