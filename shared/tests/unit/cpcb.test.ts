import { describe, expect, it } from 'vitest';
import {
  buildPollutantMeasurement,
  categoryFromCpcbAqi,
  computeAveragedConcentration,
  computeCpcbAqi,
  computeCpcbSubIndex,
  computeCpcbSubIndexDetailed,
  createMutableClock,
  extractValidAmbientPm25,
  healthAdvisoryForCpcbCategory,
  systemClock,
  type PollutantKey,
} from '../../src';

describe('CPCB Sub-Index Breakpoints & Categories', () => {
  it('returns exact CPCB category bands and advisories across all boundaries', () => {
    expect(categoryFromCpcbAqi(0)).toBe('Good');
    expect(categoryFromCpcbAqi(50)).toBe('Good');
    expect(categoryFromCpcbAqi(51)).toBe('Satisfactory');
    expect(categoryFromCpcbAqi(100)).toBe('Satisfactory');
    expect(categoryFromCpcbAqi(101)).toBe('Moderate');
    expect(categoryFromCpcbAqi(200)).toBe('Moderate');
    expect(categoryFromCpcbAqi(201)).toBe('Poor');
    expect(categoryFromCpcbAqi(300)).toBe('Poor');
    expect(categoryFromCpcbAqi(301)).toBe('Very Poor');
    expect(categoryFromCpcbAqi(400)).toBe('Very Poor');
    expect(categoryFromCpcbAqi(401)).toBe('Severe');
    expect(categoryFromCpcbAqi(500)).toBe('Severe');
    expect(healthAdvisoryForCpcbCategory('Good')).toContain('Minimal');
    expect(healthAdvisoryForCpcbCategory('Insufficient Data')).toContain('Insufficient');
  });

  it('returns exact sub-indices at breakpoints and clamps extreme severe values at 500', () => {
    expect(computeCpcbSubIndex('pm25', 0)).toBe(0);
    expect(computeCpcbSubIndex('pm25', 30)).toBe(50);
    expect(computeCpcbSubIndex('pm25', 60)).toBe(100);
    expect(computeCpcbSubIndex('pm25', 90)).toBe(200);
    expect(computeCpcbSubIndex('pm25', 120)).toBe(300);
    expect(computeCpcbSubIndex('pm25', 250)).toBe(400);

    const severeMid = computeCpcbSubIndexDetailed('pm25', 300);
    expect(severeMid?.category).toBe('Severe');
    expect(severeMid?.subIndex).toBeGreaterThan(400);
    expect(severeMid?.exceedsSevereScaleCeiling).toBe(false);

    const extreme = computeCpcbSubIndexDetailed('pm25', 900);
    expect(extreme?.subIndex).toBe(500);
    expect(extreme?.exceedsSevereScaleCeiling).toBe(true);

    const keys: PollutantKey[] = ['pm25', 'pm10', 'no2', 'so2', 'co', 'o3'];
    for (const key of keys) {
      expect(computeCpcbSubIndex(key, 0)).toBe(0);
      expect(computeCpcbSubIndex(key, 10_000)).toBe(500);
    }
  });

  it('returns null when concentration is missing, negative, or non-finite', () => {
    expect(computeCpcbSubIndex('pm25', null)).toBeNull();
    expect(computeCpcbSubIndex('pm25', undefined)).toBeNull();
    expect(computeCpcbSubIndex('pm25', Number.NaN)).toBeNull();
    expect(computeCpcbSubIndex('pm25', Number.POSITIVE_INFINITY)).toBeNull();
    expect(computeCpcbSubIndex('pm25', -1)).toBeNull();
  });
});

describe('CPCB AQI Aggregation & Official vs Indicative Classification', () => {
  it('returns Insufficient Data when fewer than 3 pollutants or no PM is present', () => {
    const onlyTwo = [
      buildPollutantMeasurement('pm25', 85, 'openmeteo-model'),
      buildPollutantMeasurement('no2', 40, 'openmeteo-model'),
    ];
    const insufficient = computeCpcbAqi(onlyTwo);
    expect(insufficient.aqi).toBeNull();
    expect(insufficient.category).toBe('Insufficient Data');
    expect(insufficient.classificationBasis).toBe('insufficient-data');
    expect(insufficient.meetsCpcbMinimumRule).toBe(false);

    const noPm = [
      buildPollutantMeasurement('no2', 40, 'openmeteo-model'),
      buildPollutantMeasurement('so2', 20, 'openmeteo-model'),
      buildPollutantMeasurement('o3', 55, 'openmeteo-model'),
    ];
    expect(computeCpcbAqi(noPm).aqi).toBeNull();
    expect(computeCpcbAqi(noPm).hasParticulateMatter).toBe(false);

    const relaxed = computeCpcbAqi(onlyTwo, { enforceMinimumPollutantRule: false });
    expect(relaxed.aqi).not.toBeNull();
    expect(relaxed.classificationBasis).toBe('indicative-modelled-estimate');
    expect(computeCpcbAqi([], { enforceMinimumPollutantRule: false }).aqi).toBeNull();
  });

  it('returns Official CPCB Measured only when verified averages meet coverage rules', () => {
    const officialMeasurements = [
      buildPollutantMeasurement('pm25', 95, 'openaq-station', {
        observationBasis: '24h-verified-average',
        observationCount: 20,
        stationName: 'Mandir Marg',
        measuredAt: '2026-11-28T06:00:00Z',
      }),
      buildPollutantMeasurement('pm10', 180, 'openaq-station', {
        observationBasis: '24h-verified-average',
        observationCount: 18,
      }),
      buildPollutantMeasurement('no2', 52, 'openaq-station', {
        observationBasis: '24h-verified-average',
      }),
    ];
    const official = computeCpcbAqi(officialMeasurements);
    expect(official.classificationBasis).toBe('official-cpcb-measured');
    expect(official.meetsOfficialObservationCoverage).toBe(true);
    expect(official.dominantPollutant).toBe('pm25');

    const instantStation = [
      buildPollutantMeasurement('pm25', 95, 'openaq-station'),
      buildPollutantMeasurement('pm10', 180, 'openaq-station'),
      buildPollutantMeasurement('no2', 52, 'openaq-station'),
    ];
    expect(computeCpcbAqi(instantStation).classificationBasis).toBe(
      'indicative-modelled-estimate',
    );
  });

  it('excludes stale measurements by default and skips negative values', () => {
    const withStale = [
      buildPollutantMeasurement('pm25', 600, 'openmeteo-model', { isStale: true }),
      buildPollutantMeasurement('pm10', 120, 'openmeteo-model'),
      buildPollutantMeasurement('no2', 40, 'openmeteo-model'),
      buildPollutantMeasurement('o3', 30, 'openmeteo-model'),
    ];
    expect(computeCpcbAqi(withStale).dominantPollutant).toBe('pm10');

    const unfiltered = computeCpcbAqi(withStale, { ignoreStale: false });
    expect(unfiltered.aqi).toBe(500);
    expect(unfiltered.severeScaleNote).toContain('500');

    const bad = buildPollutantMeasurement('pm25', -10, 'openmeteo-model', {
      meetsCoverageRule: false,
    });
    expect(bad.value).toBeNull();
    expect(computeCpcbAqi([bad, { ...bad, value: -5 }]).aqi).toBeNull();
  });
});

describe('CPCB Trailing Averaged Concentration & Coverage Rules', () => {
  it('returns valid averages when PM2.5 has >=16/24h and CO has >=6/8h', () => {
    const pmSeries: (number | null)[] = Array.from({ length: 24 }, (_, i) =>
      i < 16 ? 100 : null,
    );
    const trailing = computeAveragedConcentration('pm25', pmSeries);
    expect(trailing.meetsCoverageRule).toBe(true);
    expect(trailing.average).toBe(100);

    const sparse = computeAveragedConcentration('pm25', [50, null, -5, Number.NaN, 60]);
    expect(sparse.meetsCoverageRule).toBe(false);
    expect(sparse.average).toBeNull();
    expect(sparse.validCount).toBe(2);

    const coSeries = [1.11, 1.12, 1.13, 1.14, 1.15, 1.16, 1.17, 1.18];
    expect(computeAveragedConcentration('co', coSeries).average).toBe(1.15);
  });

  it('returns valid non-stale PM2.5 and null when PM2.5 is stale or missing', () => {
    const valid = [buildPollutantMeasurement('pm25', 84.5, 'openmeteo-model')];
    const stale = [
      buildPollutantMeasurement('pm25', 84.5, 'openaq-station', { isStale: true }),
    ];

    expect(extractValidAmbientPm25(valid)).toBe(84.5);
    expect(extractValidAmbientPm25(stale)).toBeNull();
    expect(extractValidAmbientPm25([])).toBeNull();
  });

  it('advances deterministic mutable clocks and exposes finite systemClock timestamps', () => {
    const mutable = createMutableClock(1_700_000_000_000);
    mutable.advance(1_500);
    expect(mutable.nowMs()).toBe(1_700_000_001_500);
    expect(mutable.nowIso()).toBe('2023-11-14T22:13:21.500Z');
    mutable.set(1_700_000_010_000);
    expect(mutable.nowMs()).toBe(1_700_000_010_000);
    expect(Number.isFinite(systemClock.nowMs())).toBe(true);
    expect(systemClock.nowIso()).toContain('T');
  });
});
