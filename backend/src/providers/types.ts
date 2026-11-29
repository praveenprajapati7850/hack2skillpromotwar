import type { LocationPoint } from '@vayu/shared';
import type { z } from 'zod';
import type {
  OpenMeteoAirResponseSchema,
  OpenMeteoWeatherResponseSchema,
} from './openMeteoSchemas';

/** Validated Open-Meteo CAMS air-quality API payload. */
export type OpenMeteoAirResponse = z.infer<typeof OpenMeteoAirResponseSchema>;

/** Validated Open-Meteo surface meteorology API payload. */
export type OpenMeteoWeatherResponse = z.infer<typeof OpenMeteoWeatherResponseSchema>;

/** Latest instantaneous snapshot retrieved from a nearby OpenAQ v3 ground sensor. */
export interface OpenAqStationReading {
  readonly stationName: string;
  readonly distanceKm: number | null;
  readonly lastUpdatedIso: string | null;
  readonly isStale: boolean;
  readonly pm25: number | null;
  readonly pm10: number | null;
  readonly no2: number | null;
  readonly so2: number | null;
  readonly o3: number | null;
  readonly coMgM3: number | null;
}

/** Provider interface for regional atmospheric air-quality and meteorology data. */
export interface AirQualityProvider {
  fetchAirAndWeather(
    lat: number,
    lon: number,
  ): Promise<{
    airParsed: OpenMeteoAirResponse;
    weatherParsed: OpenMeteoWeatherResponse | null;
  }>;
}

/** Provider interface for city geocoding lookups. */
export interface GeocodingProvider {
  searchLocations(cleanQuery: string): Promise<LocationPoint[]>;
}

/** Provider interface for optional nearby ground-station sensor snapshots. */
export interface StationProvider {
  readonly isConfigured: boolean;
  tryFetchStation(lat: number, lon: number): Promise<OpenAqStationReading | null>;
}

/** Request parameters passed to a structured routine text generator (e.g., Gemini). */
export interface RoutineGeneratorRequest {
  readonly prompt: string;
  readonly systemInstruction: string;
  readonly abortSignal: AbortSignal;
}

/** Provider interface abstracting LLM routine generation for deterministic fakes. */
export interface RoutineGenerator {
  readonly isConfigured: boolean;
  readonly modelName: string;
  generateStructuredJson(request: RoutineGeneratorRequest): Promise<string | undefined>;
}
