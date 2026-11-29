import * as fc from 'fast-check';
import { describe, expect, it } from 'vitest';
import {
  buildContiguousActivityWindows,
  TIME_CONSTANTS,
  type ParsedForecastPoint,
} from '../../src';

function bruteForceWindowAverages(
  points: readonly ParsedForecastPoint[],
  windowSize: number,
  stepMs: number,
): number[] {
  const averages: number[] = [];
  for (let i = 0; i <= points.length - windowSize; i++) {
    let sum = 0;
    let valid = true;
    for (let j = 0; j < windowSize; j++) {
      const curr = points[i + j];
      if (!curr || curr.aqi === null) {
        valid = false;
        break;
      }
      if (j > 0) {
        const prev = points[i + j - 1];
        if (
          !prev ||
          Math.abs(curr.ms - prev.ms - stepMs) > TIME_CONSTANTS.CONTIGUITY_TOLERANCE_MS
        ) {
          valid = false;
          break;
        }
      }
      sum += curr.aqi;
    }
    if (valid) averages.push(Math.round(sum / windowSize));
  }
  return averages;
}

describe('Sliding Activity Windows Randomized Sanity Check', () => {
  it('matches brute-force contiguous window averages across gaps and missing hours', () => {
    const baseMs = Date.parse('2026-11-28T00:00:00Z');
    const stepMs = TIME_CONSTANTS.MS_PER_HOUR;
    const specArb = fc.array(
      fc.record({
        aqi: fc.option(fc.integer({ min: 10, max: 450 }), { nil: null }),
        gapAfter: fc.boolean(),
      }),
      { minLength: 1, maxLength: 24 },
    );

    fc.assert(
      fc.property(specArb, fc.integer({ min: 1, max: 4 }), (specs, w) => {
        let cursorMs = baseMs;
        const points: ParsedForecastPoint[] = specs.map((spec, idx) => {
          const ms = cursorMs;
          cursorMs += spec.gapAfter ? stepMs * 2 : stepMs;
          return {
            ms,
            aqi: spec.aqi,
            dominant: spec.aqi !== null ? 'pm25' : null,
            point: {
              timeIso: new Date(ms).toISOString(),
              hourLabel: `${String(idx).padStart(2, '0')}:00`,
              pm25: spec.aqi,
              pm10: null,
              no2: null,
              o3: null,
              so2: null,
              coUgM3: null,
              estimatedAqi: spec.aqi,
              dominantPollutant: spec.aqi !== null ? 'pm25' : null,
              category: 'Moderate',
              temperatureC: null,
              windSpeedKmh: null,
              humidityPct: null,
            },
          };
        });

        const actual = buildContiguousActivityWindows(points, w, stepMs, 150).windows.map(
          (win) => win.avgAqi,
        );
        expect(actual).toEqual(bruteForceWindowAverages(points, w, stepMs));
      }),
      { numRuns: 100 },
    );
  });
});
