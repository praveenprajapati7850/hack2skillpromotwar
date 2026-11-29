import { describe, expect, it, vi } from 'vitest';
import { createDefaultApp } from '../../src/app';
import { loadEnvConfig, resolveTrustProxySetting } from '../../src/config/env';
import { createGeminiRoutineGenerator } from '../../src/providers/gemini.provider';
import {
  convertCoUgToMg,
  fetchWithTimeout,
  isTimestampStale,
  roundToOne,
} from '../../src/providers/httpClient';
import { createOpenAqProvider } from '../../src/providers/openAq.provider';
import { createOpenMeteoProvider } from '../../src/providers/openMeteo.provider';
import { systemClock } from '../../src/utils/clock';
import {
  badRequestError,
  HttpError,
  upstreamUnavailableError,
} from '../../src/utils/httpError';
import { createLogger, sanitizeLogMeta } from '../../src/utils/logger';
import { buildSampleAirResponse, buildSampleWeatherResponse, FakeClock } from '../fakes';

describe('Env Config, Logger, Clock & HttpError', () => {
  it('validates backend env config, placeholder keys, and trust proxy settings', () => {
    expect(resolveTrustProxySetting({})).toBe(false);
    expect(resolveTrustProxySetting({ TRUST_PROXY: '0' })).toBe(false);
    expect(resolveTrustProxySetting({ TRUST_PROXY: 'false' })).toBe(false);
    expect(resolveTrustProxySetting({ TRUST_PROXY: 'true' })).toBe(1);
    expect(resolveTrustProxySetting({ TRUST_PROXY: '2' })).toBe(2);
    expect(resolveTrustProxySetting({ TRUST_PROXY: '99' })).toBe(5);
    expect(resolveTrustProxySetting({ VERCEL: '1' })).toBe(1);
    expect(resolveTrustProxySetting({ APP_URL: 'https://vayu.example.com' })).toBe(1);
    const cfg = loadEnvConfig({
      NODE_ENV: 'production',
      PORT: '4000',
      LOG_LEVEL: 'warn',
      GEMINI_API_KEY: 'MY_GEMINI_API_KEY',
      APP_URL: 'MY_APP_URL',
      OPENAQ_API_KEY: 'real-openaq-key',
      VERCEL: '1',
      VERCEL_URL: 'preview.vercel.app',
      VERCEL_PROJECT_PRODUCTION_URL: 'vayu.vercel.app',
    });
    expect([cfg.isProduction, cfg.port, cfg.geminiApiKey, cfg.appUrl]).toEqual([
      true,
      4000,
      null,
      null,
    ]);
    expect([cfg.openAqApiKey, cfg.vercelUrlOrigin, cfg.vercelProdOrigin]).toEqual([
      'real-openaq-key',
      'https://preview.vercel.app',
      'https://vayu.vercel.app',
    ]);
    expect(() => loadEnvConfig({ PORT: '99999' })).toThrow(/Invalid backend environment/);
    expect(systemClock.nowMs()).toBeGreaterThan(0);
    expect(systemClock.nowIso()).toContain('T');
    expect(createDefaultApp(loadEnvConfig({ NODE_ENV: 'test' })).app).toBeDefined();
  });

  it('redacts secrets in logger metadata and constructs typed HttpError instances', () => {
    const [out, errOut]: [string[], string[]] = [[], []];
    const logger = createLogger({
      minLevel: 'info',
      clock: new FakeClock(),
      writeStdout: (l) => out.push(l),
      writeStderr: (l) => errOut.push(l),
    });
    logger.debug('suppressed');
    logger.info('started', {
      apiKey: 'secret-value',
      note: 'AIzaSyA12345678901234567890',
      count: 3,
      ok: true,
      err: new TypeError('bad'),
      ignoredObj: { nested: 1 },
    });
    const child = logger.child({ requestId: 'req-1' });
    child.warn('warning-msg');
    child.error('error-msg');
    expect(out[0]).toContain('[REDACTED]');
    expect(out[0]).toContain('[REDACTED_KEY]');
    expect(errOut[0]).toContain('req-1');
    expect(sanitizeLogMeta(undefined)).toBeUndefined();
    const httpErr = badRequestError('Invalid input', ['lat: required']);
    expect([httpErr instanceof HttpError, httpErr.statusCode, httpErr.issues]).toEqual([
      true,
      400,
      ['lat: required'],
    ]);
    const upErr = upstreamUnavailableError('Gateway down', { presets: [] });
    expect([upErr.statusCode, upErr.extraPayload]).toEqual([502, { presets: [] }]);
  });
});

describe('HTTP Client & External Providers', () => {
  it('converts units, detects stale timestamps, and executes fetchWithTimeout', async () => {
    const clock = new FakeClock('2026-11-28T12:00:00Z');
    expect([roundToOne(12.36), roundToOne(null)]).toEqual([12.4, null]);
    expect([convertCoUgToMg(1250), convertCoUgToMg(-1)]).toEqual([1.25, null]);
    expect(isTimestampStale(null, undefined, clock)).toBe(true);
    expect(isTimestampStale('not-a-date', undefined, clock)).toBe(true);
    expect(isTimestampStale('2026-11-28T11:00:00Z', undefined, clock)).toBe(false);
    expect(isTimestampStale('2026-11-28T01:00:00Z', undefined, clock)).toBe(true);
    const fakeFetch: typeof fetch = vi.fn(async () => new Response('{"ok":true}'));
    const res = await fetchWithTimeout('https://a.test', 1000, { 'X-A': '1' }, fakeFetch);
    expect(res.ok).toBe(true);
  });

  it('parses Open-Meteo geocoding, air, and weather responses and handles upstream errors', async () => {
    const [airBody, weatherBody] = [
      buildSampleAirResponse(),
      buildSampleWeatherResponse(),
    ];
    const geo = {
      results: [
        {
          id: 101,
          name: 'Jaipur',
          admin1: 'Rajasthan',
          country: 'India',
          latitude: 26.9,
          longitude: 75.8,
        },
      ],
    };
    const okFetch: typeof fetch = vi.fn(async (u) => {
      const s = String(u);
      const b = s.includes('geocoding-api')
        ? geo
        : s.includes('air-quality-api')
          ? airBody
          : weatherBody;
      return new Response(JSON.stringify(b));
    });
    const provider = createOpenMeteoProvider(okFetch);
    expect((await provider.searchLocations('Jaipur'))[0]?.name).toBe('Jaipur');
    const bundle = await provider.fetchAirAndWeather(28.6, 77.2);
    expect(bundle.airParsed.hourly.time.length).toBe(30);
    expect(bundle.weatherParsed?.current?.temperature_2m).toBe(22.4);
    const airOnly: typeof fetch = vi.fn(async (u) =>
      String(u).includes('air-quality-api')
        ? new Response(JSON.stringify(airBody))
        : new Response('e', { status: 503 }),
    );
    const noWeather = await createOpenMeteoProvider(airOnly).fetchAirAndWeather(28, 77);
    expect(noWeather.weatherParsed).toBeNull();
    const fail: typeof fetch = vi.fn(async () => new Response('bad', { status: 502 }));
    await expect(createOpenMeteoProvider(fail).searchLocations('Jaipur')).rejects.toThrow(
      /HTTP 502/,
    );
    await expect(
      createOpenMeteoProvider(fail).fetchAirAndWeather(28.6, 77.2),
    ).rejects.toThrow(/HTTP 502/);
    const bad: typeof fetch = vi.fn(async () => new Response('{"invalid":true}'));
    await expect(
      createOpenMeteoProvider(bad).fetchAirAndWeather(28.6, 77.2),
    ).rejects.toThrow(/hourly/);
  });

  it('parses OpenAQ station readings and handles unconfigured Gemini cleanly', async () => {
    const clock = new FakeClock('2026-11-28T12:00:00Z');
    const unconfAq = createOpenAqProvider({ apiKey: null, clock });
    expect(await unconfAq.tryFetchStation(28.6, 77.2)).toBeNull();
    const r = (name: string, value: number) => ({
      value,
      parameter: { name, units: 'µg/m³' },
    });
    const latest = {
      results: [
        r('pm25', 88.4),
        r('pm10', 140.2),
        r('no2', 42),
        r('so2', 12),
        r('o3', 55),
        r('co', 1100),
      ],
    };
    const loc = {
      results: [
        {
          id: 9,
          name: 'Mandir Marg',
          distance: 2500,
          datetimeLast: { utc: '2026-11-28T11:30:00Z' },
        },
      ],
    };
    const okFetch: typeof fetch = vi.fn(
      async (u) =>
        new Response(JSON.stringify(String(u).includes('/latest') ? latest : loc)),
    );
    const aq = createOpenAqProvider({ apiKey: 'k', fetchFn: okFetch, clock });
    const st = await aq.tryFetchStation(28.6, 77.2);
    expect([st?.stationName, st?.distanceKm, st?.coMgM3, st?.isStale]).toEqual([
      'Mandir Marg',
      2.5,
      1.1,
      false,
    ]);
    const unconfigured = createGeminiRoutineGenerator({ apiKey: null });
    expect(unconfigured.isConfigured).toBe(false);
    const req = {
      prompt: 'p',
      systemInstruction: 's',
      abortSignal: new AbortController().signal,
    };
    expect(await unconfigured.generateStructuredJson(req)).toBeUndefined();
  });
});
