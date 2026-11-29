import { describe, expect, it } from 'vitest';
import {
  analyzeForecastActivityWindows,
  assessAtmosphericStagnation,
  type HourlyAirQualityPoint,
} from '../../src';

function makePoint(
  offsetMinutes: number,
  overrides: Partial<HourlyAirQualityPoint> = {},
): HourlyAirQualityPoint {
  const baseMs = Date.parse('2026-11-28T00:00:00Z') + offsetMinutes * 60_000;
  const dt = new Date(baseMs);
  return {
    timeIso: dt.toISOString(),
    hourLabel: `${String(dt.getUTCHours()).padStart(2, '0')}:${String(dt.getUTCMinutes()).padStart(2, '0')}`,
    pm25: 55,
    pm10: 90,
    no2: 30,
    o3: 40,
    so2: 12,
    coUgM3: 600,
    estimatedAqi: 92,
    dominantPollutant: 'pm25',
    category: 'Satisfactory',
    temperatureC: 22,
    windSpeedKmh: 10,
    humidityPct: 50,
    ...overrides,
  };
}

describe('Forecast Activity Windows', () => {
  it('returns best lower-exposure window when forecast has cleaner hours', () => {
    const forecast = Array.from({ length: 24 }, (_, h) => {
      const aqi = h >= 13 && h <= 15 ? 70 : h >= 20 ? 280 : 140;
      return makePoint(h * 60, { estimatedAqi: aqi, pm25: aqi * 0.5 });
    });

    const general = analyzeForecastActivityWindows(forecast, { windowSizeHours: 2 });
    expect(general.hasLowerExposureOutdoorWindow).toBe(true);
    expect(general.bestWindow?.startLabel).toBe('13:00');
    expect(general.bestWindow?.avgAqi).toBe(70);
    expect(general.worstWindow?.avgAqi).toBe(280);
    expect(general.bestWindow?.exposureReductionVsWorstPct).toBe(75);
    expect(general.medicalSafetyDisclaimer).toContain(
      'does not guarantee medical safety',
    );
  });

  it('returns no lower-exposure window when all hours exceed sensitive threshold', () => {
    const elevated = Array.from({ length: 12 }, (_, h) =>
      makePoint(h * 60, { estimatedAqi: 130, pm25: 70 }),
    );
    const sensitive = analyzeForecastActivityWindows(elevated, {
      sensitivityGroups: ['children', 'asthma-respiratory'],
    });
    expect(sensitive.sensitivityAdjusted).toBe(true);
    expect(sensitive.appliedAqiThreshold).toBe(100);
    expect(sensitive.hasLowerExposureOutdoorWindow).toBe(false);
    expect(sensitive.summaryReason).toContain('exceed the household caution threshold');
  });

  it('returns data quality warnings when gaps, duplicates, invalid timestamps, or O3 conflicts occur', () => {
    const mixed: HourlyAirQualityPoint[] = [
      makePoint(180, {
        estimatedAqi: null,
        pm25: null,
        pm10: null,
        no2: null,
        so2: null,
        coUgM3: 1500,
        o3: 110,
        dominantPollutant: null,
      }),
      makePoint(0, { estimatedAqi: 120, pm25: 65, dominantPollutant: 'o3' }),
      makePoint(0, { estimatedAqi: 120, pm25: 65, dominantPollutant: 'o3' }),
      makePoint(60, { estimatedAqi: 125, pm25: null, dominantPollutant: 'o3' }),
      makePoint(120, {
        estimatedAqi: null,
        pm25: null,
        pm10: null,
        no2: null,
        o3: null,
        so2: null,
        coUgM3: null,
      }),
      makePoint(240, { estimatedAqi: 210, pm25: 95, dominantPollutant: 'pm25' }),
      makePoint(480, { estimatedAqi: 260, pm25: 110, dominantPollutant: 'pm25' }),
      { ...makePoint(300), timeIso: 'not-a-date' },
    ];

    const res = analyzeForecastActivityWindows(mixed, { windowSizeHours: 2 });
    expect(res.dataQualityWarnings.some((w) => w.includes('invalid timestamps'))).toBe(
      true,
    );
    expect(res.dataQualityWarnings.some((w) => w.includes('duplicate'))).toBe(true);
    expect(
      res.dataQualityWarnings.some((w) => w.includes('lacked valid pollutant')),
    ).toBe(true);
    expect(res.dataQualityWarnings.some((w) => w.includes('timestamp gap'))).toBe(true);
    expect(res.pollutantConflictNote).toContain('O₃');
  });

  it('handles non-hourly intervals, single-point windows, and insufficient data', () => {
    const halfHourly = [0, 30, 60, 90].map((m) =>
      makePoint(m, { estimatedAqi: 0, pm25: 0 }),
    );
    const nonHourly = analyzeForecastActivityWindows(halfHourly, { windowSizeHours: 2 });
    expect(nonHourly.detectedResolutionMinutes).toBe(30);
    expect(nonHourly.bestWindow?.exposureReductionVsWorstPct).toBe(0);

    expect(
      analyzeForecastActivityWindows([], { windowSizeHours: 2 }).bestWindow,
    ).toBeNull();
    expect(
      analyzeForecastActivityWindows([makePoint(0)], { windowSizeHours: 2 }).bestWindow,
    ).toBeNull();

    const single = analyzeForecastActivityWindows(
      [makePoint(0, { estimatedAqi: 85, pm25: null, dominantPollutant: null })],
      { windowSizeHours: 1 },
    );
    expect(single.detectedResolutionMinutes).toBeNull();
    expect(single.bestWindow?.avgAqi).toBe(85);
    expect(single.bestWindow?.avgPm25).toBeNull();
  });

  it('returns null bestWindow when all forecast hours lack valid pollutant metrics', () => {
    const emptyHours = [0, 60, 120].map((m) =>
      makePoint(m, {
        estimatedAqi: null,
        pm25: null,
        pm10: null,
        no2: null,
        o3: null,
        so2: null,
        coUgM3: null,
      }),
    );

    const res = analyzeForecastActivityWindows(emptyHours, { windowSizeHours: 2 });

    expect(res.bestWindow).toBeNull();
    expect(res.summaryReason).toContain('No contiguous forecast window');
  });
});

describe('Atmospheric Stagnation Assessment', () => {
  it('returns High, Moderate, Low, and Insufficient stagnation risk levels accurately', () => {
    const insufficient = assessAtmosphericStagnation(
      { temperatureC: 20, humidityPct: 60, windSpeedKmh: null, apparentTempC: null },
      [],
    );
    expect(insufficient.riskLevel).toBe('Insufficient Data');
    expect(insufficient.score).toBeNull();

    const calmHours = Array.from({ length: 14 }, (_, i) =>
      makePoint(i * 60, { temperatureC: i % 2 === 0 ? 10 : 25, windSpeedKmh: 3 }),
    );
    const high = assessAtmosphericStagnation(
      { temperatureC: 14, humidityPct: 82, windSpeedKmh: 3, apparentTempC: 13 },
      calmHours,
    );
    expect(high.riskLevel).toBe('High Stagnation / Inversion Risk');
    expect(high.score).toBeGreaterThanOrEqual(65);

    const moderate = assessAtmosphericStagnation(
      { temperatureC: 24, humidityPct: 65, windSpeedKmh: 7, apparentTempC: 25 },
      [makePoint(0, { temperatureC: 24, windSpeedKmh: 8 })],
    );
    expect(moderate.riskLevel).toBe('Moderate Stagnation');

    const breezy = assessAtmosphericStagnation(
      { temperatureC: 30, humidityPct: null, windSpeedKmh: 20, apparentTempC: null },
      [],
    );
    expect(breezy.riskLevel).toBe('Low Dispersion Risk');
    expect(breezy.score).toBe(0);
  });
});
