import { describe, expect, it, vi } from 'vitest';
import { createOpenAqProvider } from '../../src/providers/openAq.provider';
import { formatHourLabel } from '../../src/services/hourlyForecastBuilder';
import { buildDeterministicFallbackPlan } from '../../src/services/routineFallbackBuilder';
import { createRoutineService } from '../../src/services/routineService';
import { assembleAirQualitySnapshot } from '../../src/services/snapshotBuilder';
import {
  buildSampleAirResponse,
  buildSampleWeatherResponse,
  FakeClock,
  FakeRoutineGenerator,
} from '../fakes';

describe('OpenAQ Provider, Snapshot Builder & Fallback Edge Cases', () => {
  it('returns null on OpenAQ upstream errors and parses mg/m3 CO readings', async () => {
    const clock = new FakeClock('2026-11-28T12:00:00Z');
    const runWith = (fn: typeof fetch) =>
      createOpenAqProvider({ apiKey: 'k', fetchFn: fn, clock }).tryFetchStation(
        28.6,
        77.2,
      );

    expect(
      await runWith(vi.fn(async () => new Response('err', { status: 500 }))),
    ).toBeNull();
    expect(
      await runWith(vi.fn(async () => new Response(JSON.stringify({ results: [] })))),
    ).toBeNull();
    expect(
      await runWith(
        vi.fn(async (input) =>
          String(input).includes('/latest')
            ? new Response('err', { status: 503 })
            : new Response(JSON.stringify({ results: [{ id: 1 }] })),
        ),
      ),
    ).toBeNull();
    expect(
      await runWith(
        vi.fn(async (input) =>
          String(input).includes('/latest')
            ? new Response(JSON.stringify({ results: 'bad' }))
            : new Response(JSON.stringify({ results: [{ id: 1 }] })),
        ),
      ),
    ).toBeNull();
    expect(
      await runWith(
        vi.fn(async (input) =>
          String(input).includes('/latest')
            ? new Response(JSON.stringify({ results: [] }))
            : new Response(JSON.stringify({ results: [{ id: 1 }] })),
        ),
      ),
    ).toBeNull();
    expect(
      await runWith(
        vi.fn(async () => {
          throw new Error('network down');
        }),
      ),
    ).toBeNull();

    const mgReading = await runWith(
      vi.fn(async (input) =>
        String(input).includes('/latest')
          ? new Response(
              JSON.stringify({
                results: [
                  {
                    value: 1.456,
                    parameter: { name: 'co', units: 'mg/m³' },
                    datetime: { utc: '2026-11-28T11:45:00Z' },
                  },
                ],
              }),
            )
          : new Response(JSON.stringify({ results: [{ id: 77 }] })),
      ),
    );
    expect(mgReading?.stationName).toBe('OpenAQ Station #77');
    expect(mgReading?.distanceKm).toBeNull();
    expect(mgReading?.coMgM3).toBe(1.46);
  });

  it('handles stale OpenAQ sensors, sparse hourly payloads, and severe fallback cards', async () => {
    expect(formatHourLabel('invalid-stamp')).toBe('invalid-stamp');
    expect(formatHourLabel('2026-11-28T00:00')).toBe('12:00 AM');
    expect(formatHourLabel('2026-11-28T12:00')).toBe('12:00 PM');

    const clock = new FakeClock('2026-11-28T06:00:00Z');
    const loc = {
      id: 'delhi',
      name: 'New Delhi',
      region: 'Delhi NCR',
      country: 'India',
      lat: 28.6139,
      lon: 77.209,
    };

    const staleSnap = assembleAirQualitySnapshot({
      location: loc,
      airParsed: buildSampleAirResponse(),
      weatherParsed: buildSampleWeatherResponse(),
      openAqStation: {
        stationName: 'Old Sensor',
        distanceKm: 2,
        lastUpdatedIso: '2026-11-27T00:00:00Z',
        isStale: true,
        pm25: 90,
        pm10: null,
        no2: null,
        so2: null,
        o3: null,
        coMgM3: null,
      },
      clock,
    });
    expect(staleSnap.staleDataWarnings).toHaveLength(1);

    const emptySnap = assembleAirQualitySnapshot({
      location: loc,
      airParsed: {
        timezone: undefined,
        hourly: {
          time: ['2026-11-28T06:00'],
          pm2_5: [null],
          pm10: [null],
          nitrogen_dioxide: [null],
          sulphur_dioxide: [null],
          ozone: [null],
          carbon_monoxide: [null],
        },
      },
      weatherParsed: null,
      openAqStation: null,
      clock,
    });
    expect(emptySnap.hourlyForecast[0]?.category).toBe('Insufficient Data');
    expect(emptySnap.cpcb.aqi).toBeNull();

    const biomassProfile = {
      sensitivityGroups: ['general-adult' as const],
      commuteMode: 'solo-petrol-car' as const,
      commuteDistanceKm: 15,
      preferredOutdoorWindow: 'evening' as const,
      cookingFuel: 'biomass-kerosene' as const,
      hasPurifier: false,
      language: 'hi' as const,
    };
    const emptyPlan = buildDeterministicFallbackPlan(emptySnap, biomassProfile);
    expect(emptyPlan.whyThisWhyNowCards[0]?.id).toBe('insufficient-forecast-data');
    expect(emptyPlan.whyThisWhyNowCards[1]?.id).toBe('commute-switch');

    const severeSnap = {
      ...staleSnap,
      hourlyForecast: staleSnap.hourlyForecast.map((pt) => ({
        ...pt,
        pm25: 220,
        estimatedAqi: 380,
        category: 'Very Poor' as const,
      })),
    };
    const purifierProfile = {
      ...biomassProfile,
      sensitivityGroups: ['children' as const],
      cookingFuel: 'lpg' as const,
      hasPurifier: true,
      language: 'en' as const,
      customContext: 'Morning school bus',
    };
    const indoorPlan = buildDeterministicFallbackPlan(severeSnap, purifierProfile);
    expect(indoorPlan.whyThisWhyNowCards[0]?.id).toBe('indoor-shift');
    expect(indoorPlan.indoorPriorityTip).toContain('4–5 ACH');

    const adultPlan = buildDeterministicFallbackPlan(severeSnap, {
      ...purifierProfile,
      sensitivityGroups: ['general-adult'],
    });
    expect(adultPlan.whyThisWhyNowCards[0]?.id).toBe('indoor-shift');

    const svc = createRoutineService({
      generator: new FakeRoutineGenerator(true),
      clock,
    });
    const hiRes = await svc.generateRoutine(staleSnap, {
      ...biomassProfile,
      customContext: 'Walk',
    });
    expect(hiRes.generationMode).toBe('gemini-structured');
  });
});
