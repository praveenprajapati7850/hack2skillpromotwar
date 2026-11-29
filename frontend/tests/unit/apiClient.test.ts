import { PRESET_LOCATIONS } from '@vayu/shared';
import { describe, expect, it, vi } from 'vitest';
import {
  DEFAULT_LOCATION,
  fetchAirQualityApi,
  generateRoutineApi,
  searchLocationsApi,
} from '../../src/services/apiClient';
import { DEFAULT_HOUSEHOLD_PROFILE } from '../../src/services/storage';
import { buildAirQualitySnapshot, buildRoutineResponse } from '../../src/test/builders';

describe('apiClient', () => {
  it('returns validated air quality, location search, and routine payloads and propagates aborts', async () => {
    const snapshot = buildAirQualitySnapshot();
    const routine = buildRoutineResponse();
    const card0 = routine.plan.whyThisWhyNowCards[0];
    const slot0 = routine.plan.scheduleSlots[0];
    if (card0)
      routine.plan.whyThisWhyNowCards.push({
        ...card0,
        id: 'card-2',
        priority: 'Medium',
      });
    if (slot0) {
      routine.plan.scheduleSlots.push(
        { ...slot0, timeWindow: '17:00 – 19:00', indoorOutdoor: 'Transit' },
        { ...slot0, timeWindow: '20:00 – 22:00', indoorOutdoor: 'Indoor' },
      );
    }

    const okFetch: typeof fetch = vi.fn(async (input) => {
      const url = String(input);
      if (url.includes('/api/air-quality')) return new Response(JSON.stringify(snapshot));
      if (url.includes('/api/locations/search')) {
        return new Response(
          JSON.stringify({ results: [DEFAULT_LOCATION], presets: [...PRESET_LOCATIONS] }),
        );
      }
      return new Response(JSON.stringify(routine));
    });

    expect(
      (await fetchAirQualityApi(DEFAULT_LOCATION, true, undefined, okFetch)).cpcb.aqi,
    ).toBe(315);
    expect((await searchLocationsApi('Delhi', undefined, okFetch)).results[0]?.name).toBe(
      'New Delhi',
    );
    expect(
      (
        await generateRoutineApi(
          DEFAULT_LOCATION,
          { ...DEFAULT_HOUSEHOLD_PROFILE },
          undefined,
          okFetch,
        )
      ).generationMode,
    ).toBe('deterministic-fallback');

    const aborted = new AbortController();
    aborted.abort();
    const abortFetch: typeof fetch = vi.fn(async (_url, init) => {
      if (init?.signal?.aborted) throw new DOMException('Aborted', 'AbortError');
      return new Response('{}');
    });
    await expect(
      fetchAirQualityApi(DEFAULT_LOCATION, false, aborted.signal, abortFetch),
    ).rejects.toThrow();

    const liveAbort = new AbortController();
    const pendingFetch: typeof fetch = vi.fn(
      (_url, init) =>
        new Promise<Response>((_res, rej) => {
          init?.signal?.addEventListener('abort', () => rej(new Error('aborted')));
        }),
    );
    const pending = searchLocationsApi('Del', liveAbort.signal, pendingFetch);
    liveAbort.abort();
    await expect(pending).rejects.toThrow('aborted');
  });

  it('throws clear errors on HTTP error payloads, non-JSON errors, and invalid schemas', async () => {
    const errJsonFetch: typeof fetch = vi.fn(
      async () =>
        new Response(JSON.stringify({ error: 'Upstream unavailable' }), { status: 502 }),
    );
    await expect(
      fetchAirQualityApi(DEFAULT_LOCATION, false, undefined, errJsonFetch),
    ).rejects.toThrow('Upstream unavailable');

    const nonJsonFetch: typeof fetch = vi.fn(
      async () => new Response('bad', { status: 503 }),
    );
    await expect(searchLocationsApi('x', undefined, nonJsonFetch)).rejects.toThrow(
      'Request failed with status 503.',
    );

    const badSchemaFetch: typeof fetch = vi.fn(
      async () => new Response(JSON.stringify({ wrong: true }), { status: 200 }),
    );
    await expect(
      fetchAirQualityApi(DEFAULT_LOCATION, false, undefined, badSchemaFetch),
    ).rejects.toThrow(/unexpected air-quality payload format/);
    await expect(searchLocationsApi('x', undefined, badSchemaFetch)).rejects.toThrow(
      /unexpected location search response format/,
    );
    await expect(
      generateRoutineApi(
        DEFAULT_LOCATION,
        { ...DEFAULT_HOUSEHOLD_PROFILE },
        undefined,
        badSchemaFetch,
      ),
    ).rejects.toThrow(/unexpected personalized routine format/);
  });
});
