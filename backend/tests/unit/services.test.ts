import { describe, expect, it } from 'vitest';
import { createAirQualityService } from '../../src/services/airQualityService';
import {
  buildGroundedFacts,
  extractValidAmbientPm25,
  formatDataFreshnessNote,
  sanitizeFreeText,
  sanitizeGeminiErrorReason,
} from '../../src/services/routineFacts';
import { buildDeterministicFallbackPlan } from '../../src/services/routineFallbackBuilder';
import {
  buildRoutineCacheKey,
  createRoutineService,
} from '../../src/services/routineService';
import {
  FakeAirQualityProvider,
  FakeClock,
  FakeGeocodingProvider,
  FakeRoutineGenerator,
  FakeStationProvider,
} from '../fakes';

const DELHI = {
  id: 'delhi',
  name: 'New Delhi',
  region: 'Delhi NCR',
  country: 'India',
  lat: 28.6139,
  lon: 77.209,
};

const PROFILE = {
  sensitivityGroups: ['children' as const, 'asthma-respiratory' as const],
  commuteMode: 'metro-rail' as const,
  commuteDistanceKm: 10,
  preferredOutdoorWindow: 'early-morning' as const,
  cookingFuel: 'lpg' as const,
  hasPurifier: false,
  language: 'en' as const,
  customContext: 'School run at 7:30am',
};

describe('AirQualityService & RoutineService', () => {
  it('merges OpenAQ snapshots, serves cache hits/refreshes, and falls back to preset search', async () => {
    const clock = new FakeClock('2026-11-28T06:00:00Z');
    const airProvider = new FakeAirQualityProvider();
    const geoProvider = new FakeGeocodingProvider();
    const stationProvider = new FakeStationProvider(
      {
        stationName: 'RK Puram',
        distanceKm: 1.8,
        lastUpdatedIso: '2026-11-28T05:30:00Z',
        isStale: false,
        pm25: 112,
        pm10: 195,
        no2: 45,
        so2: 15,
        o3: 32,
        coMgM3: 1.2,
      },
      true,
    );

    const airService = createAirQualityService({
      airQualityProvider: airProvider,
      geocodingProvider: geoProvider,
      stationProvider,
      clock,
    });

    const first = await airService.getAirQualityForLocation(DELHI);
    expect(first.cacheStatus).toBe('miss');
    expect(first.sourceLabel).toContain('OpenAQ Sensor Snapshot');
    expect(first.stationDetails?.stationName).toBe('RK Puram');

    const second = await airService.getAirQualityForLocation(DELHI);
    expect(second.cacheStatus).toBe('hit');
    expect(airProvider.calls).toBe(1);

    const refreshed = await airService.getAirQualityForLocation(DELHI, {
      bypassCache: true,
    });
    expect(refreshed.cacheStatus).toBe('miss');
    expect(airProvider.calls).toBe(2);

    expect((await airService.searchLocations('')).length).toBeGreaterThan(0);
    expect((await airService.searchLocations('Jaipur'))[0]?.name).toBe('Jaipur');
    expect((await airService.searchLocations('Jaipur'))[0]?.name).toBe('Jaipur');

    geoProvider.shouldFailWith = new Error('geo down');
    expect((await airService.searchLocations('Del'))[0]?.name).toBe('New Delhi');
    expect((await airService.searchLocations('lhi'))[0]?.name).toBe('New Delhi');
    airService.clearCache();
  });

  it('sanitizes text/errors, builds deterministic cache keys, and falls back on empty Gemini output', async () => {
    const clock = new FakeClock('2026-11-28T06:00:00Z');
    const airService = createAirQualityService({
      airQualityProvider: new FakeAirQualityProvider(),
      geocodingProvider: new FakeGeocodingProvider(),
      stationProvider: new FakeStationProvider(null, false),
      clock,
    });
    const snap = await airService.getAirQualityForLocation(DELHI);

    expect(sanitizeFreeText('hello\u0000<script>`{}`\u202e world', 50)).toBe(
      'hello script world',
    );
    expect(sanitizeFreeText(undefined)).toBe('');
    expect(extractValidAmbientPm25(snap)).not.toBeNull();
    expect(formatDataFreshnessNote(snap, clock)).toContain('Updated <1 min ago');
    clock.advanceMs(5 * 60_000);
    expect(formatDataFreshnessNote(snap, clock)).toContain('Updated 5 min ago');
    expect(formatDataFreshnessNote({ ...snap, fetchedAtIso: 'bad' }, clock)).toContain(
      snap.sourceLabel,
    );

    expect(sanitizeGeminiErrorReason(new Error('timeout'))).toContain('timed out');
    expect(sanitizeGeminiErrorReason(new Error('429 quota'))).toContain('rate-limited');
    expect(sanitizeGeminiErrorReason(new Error('503 overloaded'))).toContain(
      'high demand',
    );
    expect(sanitizeGeminiErrorReason(new Error('401 api_key'))).toContain(
      'not currently authorized',
    );
    expect(sanitizeGeminiErrorReason(new Error('invalid json'))).toContain(
      'unexpected format',
    );
    expect(sanitizeGeminiErrorReason(new Error('other'))).toContain(
      'temporarily unavailable',
    );

    const keyA = buildRoutineCacheKey(snap, PROFILE, 'model-a');
    const keyB = buildRoutineCacheKey(
      snap,
      { ...PROFILE, sensitivityGroups: ['asthma-respiratory', 'children'] },
      'model-a',
    );
    expect(keyA).toBe(keyB);

    const fallback = buildDeterministicFallbackPlan(snap, PROFILE);
    expect(fallback.whyThisWhyNowCards.length).toBeGreaterThanOrEqual(2);
    expect(fallback.scheduleSlots.length).toBe(3);

    const generator = new FakeRoutineGenerator(true);
    const routineService = createRoutineService({ generator, clock });
    const generated = await routineService.generateRoutine(snap, PROFILE);
    expect(generated.generationMode).toBe('gemini-structured');
    await routineService.generateRoutine(snap, PROFILE);
    expect(generator.calls).toBe(1);

    generator.responseText = '   ';
    const emptyFallback = await routineService.generateRoutine(snap, PROFILE, {
      bypassCache: true,
    });
    expect(emptyFallback.generationMode).toBe('deterministic-fallback');
    routineService.clearCache();
    expect(routineService.getCacheStats().size).toBe(0);

    const facts = buildGroundedFacts(
      snap,
      {
        hasLowerExposureOutdoorWindow: false,
        appliedAqiThreshold: 100,
        sensitivityAdjusted: true,
        bestWindow: null,
        worstWindow: null,
        allWindows: [],
        peakHourLabel: null,
        cleanestHourLabel: null,
        detectedResolutionMinutes: 60,
        dataQualityWarnings: [],
        pollutantConflictNote: null,
        medicalSafetyDisclaimer: 'd',
        summaryReason: 's',
      },
      null,
      clock,
    );
    expect(facts.ambientPm25Available).toBe(false);
  });
});
