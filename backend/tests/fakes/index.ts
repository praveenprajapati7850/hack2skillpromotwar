import type { LocationPoint } from '@vayu/shared';
import { createApp } from '../../src/app';
import type {
  AirQualityProvider,
  GeocodingProvider,
  OpenAqStationReading,
  OpenMeteoAirResponse,
  OpenMeteoWeatherResponse,
  RoutineGenerator,
  RoutineGeneratorRequest,
  StationProvider,
} from '../../src/providers/types';
import { createAirQualityService } from '../../src/services/airQualityService';
import { createRoutineService } from '../../src/services/routineService';
import type { Clock } from '../../src/utils/clock';
import { createLogger, type StructuredLogger } from '../../src/utils/logger';
import {
  buildSampleAirResponse,
  buildSampleWeatherResponse,
  buildValidPlan,
} from './samplePayloads';

export { buildSampleAirResponse, buildSampleWeatherResponse, buildValidPlan };

/** Deterministic controllable clock for testing TTLs, rate limits, and freshness. */
export class FakeClock implements Clock {
  private currentMs: number;
  constructor(initialIso = '2026-11-28T06:00:00.000Z') {
    this.currentMs = Date.parse(initialIso);
  }
  nowMs(): number {
    return this.currentMs;
  }
  nowIso(): string {
    return new Date(this.currentMs).toISOString();
  }
  advanceMs(deltaMs: number): void {
    this.currentMs += deltaMs;
  }
}

/** Captures structured JSON log entries in memory without writing to stdout/stderr. */
export function createMemoryLogger(clock: Clock = new FakeClock()): {
  logger: StructuredLogger;
  stdout: string[];
  stderr: string[];
} {
  const [stdout, stderr]: [string[], string[]] = [[], []];
  const logger = createLogger({
    minLevel: 'debug',
    clock,
    writeStdout: (line) => stdout.push(line),
    writeStderr: (line) => stderr.push(line),
  });
  return { logger, stdout, stderr };
}

/** Deterministic in-memory air-quality provider fake. */
export class FakeAirQualityProvider implements AirQualityProvider {
  calls = 0;
  shouldFailWith: Error | null = null;
  includeWeather = true;
  pm25Base = 75;
  async fetchAirAndWeather(): Promise<{
    airParsed: OpenMeteoAirResponse;
    weatherParsed: OpenMeteoWeatherResponse | null;
  }> {
    this.calls += 1;
    if (this.shouldFailWith) throw this.shouldFailWith;
    return {
      airParsed: buildSampleAirResponse(undefined, this.pm25Base),
      weatherParsed: this.includeWeather ? buildSampleWeatherResponse() : null,
    };
  }
}

/** Deterministic in-memory geocoding provider fake. */
export class FakeGeocodingProvider implements GeocodingProvider {
  calls = 0;
  shouldFailWith: Error | null = null;
  results: LocationPoint[] = [
    {
      id: 'jaipur-in',
      name: 'Jaipur',
      region: 'Rajasthan',
      country: 'India',
      lat: 26.9124,
      lon: 75.7873,
    },
  ];
  async searchLocations(): Promise<LocationPoint[]> {
    this.calls += 1;
    if (this.shouldFailWith) throw this.shouldFailWith;
    return this.results;
  }
}

/** Deterministic in-memory OpenAQ station provider fake. */
export class FakeStationProvider implements StationProvider {
  constructor(
    public reading: OpenAqStationReading | null = null,
    public isConfigured = false,
  ) {}
  async tryFetchStation(): Promise<OpenAqStationReading | null> {
    return this.reading;
  }
}

/** Deterministic in-memory Gemini routine generator fake. */
export class FakeRoutineGenerator implements RoutineGenerator {
  modelName = 'gemini-fake-test';
  calls = 0;
  responseText: string | undefined = JSON.stringify(buildValidPlan());
  shouldFailWith: Error | null = null;
  delayMs = 0;
  constructor(public isConfigured = true) {}
  async generateStructuredJson(
    req: RoutineGeneratorRequest,
  ): Promise<string | undefined> {
    this.calls += 1;
    if (this.delayMs > 0) {
      await new Promise<void>((resolve, reject) => {
        const timer = setTimeout(resolve, this.delayMs);
        req.abortSignal.addEventListener('abort', () => {
          clearTimeout(timer);
          reject(new Error('Request aborted due to timeout'));
        });
      });
    }
    if (this.shouldFailWith) throw this.shouldFailWith;
    return this.responseText;
  }
}

/** Creates an isolated Express app wired exclusively to in-memory fakes. */
export function createTestAppBundle(options?: {
  geminiConfigured?: boolean;
  openAqReading?: OpenAqStationReading | null;
  generalRateLimitMax?: number;
  routineRateLimitMax?: number;
  allowedOrigins?: readonly string[];
  isProduction?: boolean;
  routineTimeoutMs?: number;
}) {
  const clock = new FakeClock();
  const { logger, stdout, stderr } = createMemoryLogger(clock);
  const airProvider = new FakeAirQualityProvider();
  const geoProvider = new FakeGeocodingProvider();
  const stationProvider = new FakeStationProvider(
    options?.openAqReading ?? null,
    Boolean(options?.openAqReading),
  );
  const routineGenerator = new FakeRoutineGenerator(options?.geminiConfigured ?? true);
  const airQualityService = createAirQualityService({
    airQualityProvider: airProvider,
    geocodingProvider: geoProvider,
    stationProvider,
    clock,
  });
  const routineService = createRoutineService({
    generator: routineGenerator,
    clock,
    timeoutMs: options?.routineTimeoutMs ?? 5_000,
  });
  const app = createApp({
    airQualityService,
    routineService,
    logger,
    clock,
    geminiConfigured: routineGenerator.isConfigured,
    openAqConfigured: stationProvider.isConfigured,
    isProduction: options?.isProduction ?? false,
    trustProxy: false,
    allowedOrigins: options?.allowedOrigins ?? ['http://localhost:3000'],
    ...(options?.generalRateLimitMax !== undefined
      ? { generalRateLimitMax: options.generalRateLimitMax }
      : {}),
    ...(options?.routineRateLimitMax !== undefined
      ? { routineRateLimitMax: options.routineRateLimitMax }
      : {}),
    generateRequestId: () => 'req-test-0001',
  });
  return {
    app,
    clock,
    logger,
    stdout,
    stderr,
    airProvider,
    geoProvider,
    stationProvider,
    routineGenerator,
    airQualityService,
    routineService,
  };
}
