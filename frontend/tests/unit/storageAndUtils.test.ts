import { PRESET_LOCATIONS } from '@vayu/shared';
import { describe, expect, it } from 'vitest';
import { createCustomPledge, togglePledgeById } from '../../src/context/pledgeHelpers';
import { DEFAULT_LOCATION } from '../../src/services/apiClient';
import {
  DEFAULT_HOUSEHOLD_PROFILE,
  DEFAULT_PLEDGES,
  loadSavedLocation,
  loadSavedPledges,
  loadSavedProfile,
  saveLocation,
  savePledges,
  saveProfile,
} from '../../src/services/storage';
import {
  formatObservationBasisLabel,
  formatReadableTimestamp,
  formatSourceShortLabel,
  getCpcbStyle,
  isSnapshotStale,
} from '../../src/utils/aqiStyles';
import {
  getTransportModeOptions,
  parseCookingFuel,
  parseOutdoorWindow,
  parsePledgeCategory,
  parseSupportedLanguage,
  parseTransportModeId,
  parseVentilationHabit,
} from '../../src/utils/formParsers';

function createMemoryStorage(shouldThrow = false): Storage {
  const map = new Map<string, string>();
  return {
    get length() {
      return map.size;
    },
    clear: () => map.clear(),
    key: (i: number) => Array.from(map.keys())[i] ?? null,
    removeItem: (k: string) => map.delete(k),
    getItem: (k: string) => {
      if (shouldThrow) throw new Error('Storage denied');
      return map.get(k) ?? null;
    },
    setItem: (k: string, v: string) => {
      if (shouldThrow) throw new DOMException('QuotaExceededError');
      map.set(k, v);
    },
  };
}

describe('storage', () => {
  it('persists validated envelopes and falls back cleanly on corrupt or failing storage', () => {
    const storage = createMemoryStorage();
    expect(loadSavedProfile(storage).commuteMode).toBe(
      DEFAULT_HOUSEHOLD_PROFILE.commuteMode,
    );
    expect(loadSavedLocation(storage).id).toBe(DEFAULT_LOCATION.id);
    expect(loadSavedPledges(storage).length).toBe(DEFAULT_PLEDGES.length);

    const customProfile = { ...DEFAULT_HOUSEHOLD_PROFILE, commuteDistanceKm: 25 };
    expect(saveProfile(customProfile, storage)).toBe(true);
    expect(loadSavedProfile(storage).commuteDistanceKm).toBe(25);

    const mumbai = PRESET_LOCATIONS[1] ?? DEFAULT_LOCATION;
    expect(saveLocation(mumbai, storage)).toBe(true);
    expect(loadSavedLocation(storage).name).toBe(mumbai.name);

    const firstId = DEFAULT_PLEDGES[0]?.id ?? 'pledge-1';
    const updated = [
      ...togglePledgeById(DEFAULT_PLEDGES, firstId),
      createCustomPledge('Check HEPA filter weekly', 'Indoor Air'),
    ];
    expect(savePledges(updated, storage)).toBe(true);
    expect(loadSavedPledges(storage).length).toBe(DEFAULT_PLEDGES.length + 1);

    storage.setItem('vayusaathi_profile_v1', '{broken-json');
    expect(loadSavedProfile(storage)).toEqual(DEFAULT_HOUSEHOLD_PROFILE);
    storage.setItem('vayusaathi_location_v1', JSON.stringify({ version: 999, data: {} }));
    expect(loadSavedLocation(storage)).toEqual(DEFAULT_LOCATION);

    const throwing = createMemoryStorage(true);
    expect(saveProfile(customProfile, throwing)).toBe(false);
    expect(loadSavedProfile(throwing)).toEqual(DEFAULT_HOUSEHOLD_PROFILE);
  });
});

describe('aqiStyles & formParsers', () => {
  it('formats CPCB styles, sources, observation bases, timestamps, and parses form enums', () => {
    expect(getCpcbStyle('Good').symbol).toBe('●');
    expect(getCpcbStyle('Severe').rangeLabel).toBe('401–500');
    expect(getCpcbStyle('Insufficient Data').rangeLabel).toBe('N/A');

    expect(formatSourceShortLabel('openaq-station')).toContain('OpenAQ');
    expect(formatSourceShortLabel('openmeteo-model')).toContain('Open-Meteo');
    expect(formatSourceShortLabel('blended-station-model')).toContain('OpenAQ');

    expect(formatObservationBasisLabel('24h-verified-average', '24h')).toContain('24h');
    expect(formatObservationBasisLabel('8h-verified-average', '8h')).toContain('8h');
    expect(formatObservationBasisLabel('1h-verified-average', '1h')).toContain('1h');
    expect(formatObservationBasisLabel('rolling-model-average', '24h')).toContain('24h');
    expect(formatObservationBasisLabel('hourly-model-point', '1h')).toContain(
      'unaveraged',
    );
    expect(formatObservationBasisLabel('instantaneous-snapshot', '24h')).toContain(
      'not 24h avg',
    );

    expect(isSnapshotStale(undefined)).toBe(true);
    expect(isSnapshotStale('not-a-date')).toBe(true);
    expect(
      isSnapshotStale(
        '2026-11-28T11:55:00Z',
        20 * 60_000,
        Date.parse('2026-11-28T12:00:00Z'),
      ),
    ).toBe(false);
    expect(
      isSnapshotStale(
        '2026-11-28T10:00:00Z',
        20 * 60_000,
        Date.parse('2026-11-28T12:00:00Z'),
      ),
    ).toBe(true);

    expect(formatReadableTimestamp(undefined)).toBe('Timestamp unavailable');
    expect(formatReadableTimestamp('invalid')).toBe('invalid');
    expect(formatReadableTimestamp('2026-11-28T12:00:00Z')).toContain('28');

    expect(getTransportModeOptions().length).toBeGreaterThanOrEqual(8);
    expect(parseTransportModeId('metro-rail', 'city-bus')).toBe('metro-rail');
    expect(parseTransportModeId('unknown', 'city-bus')).toBe('city-bus');
    expect(parseCookingFuel('induction', 'lpg')).toBe('induction');
    expect(parseCookingFuel('unknown', 'lpg')).toBe('lpg');
    expect(parseVentilationHabit('cross-ventilation', 'closed-ac')).toBe(
      'cross-ventilation',
    );
    expect(parseVentilationHabit('unknown', 'closed-ac')).toBe('closed-ac');
    expect(parseSupportedLanguage('hi', 'en')).toBe('hi');
    expect(parseSupportedLanguage('xx', 'en')).toBe('en');
    expect(parseOutdoorWindow('midday', 'early-morning')).toBe('midday');
    expect(parseOutdoorWindow('xx', 'early-morning')).toBe('early-morning');
    expect(parsePledgeCategory('Community', 'Commute')).toBe('Community');
    expect(parsePledgeCategory('xx', 'Commute')).toBe('Commute');
  });
});
