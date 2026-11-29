import express from 'express';
import { loadEnvConfig, type BackendEnvConfig } from './config/env';
import { createCorsMiddleware, parseAllowedOrigins } from './middleware/cors';
import { createErrorHandler } from './middleware/errorHandler';
import { createHelmetMiddleware } from './middleware/helmet';
import {
  createRateLimitMiddleware,
  type RateLimitMiddleware,
} from './middleware/rateLimit';
import { createRequestIdMiddleware } from './middleware/requestId';
import { createGeminiRoutineGenerator } from './providers/gemini.provider';
import { createOpenAqProvider } from './providers/openAq.provider';
import { createOpenMeteoProvider } from './providers/openMeteo.provider';
import {
  createAirQualityRouter,
  createHealthRouter,
  createRoutineRouter,
} from './routes';
import {
  createAirQualityService,
  type AirQualityService,
} from './services/airQualityService';
import { createRoutineService, type RoutineService } from './services/routineService';
import { systemClock, type Clock } from './utils/clock';
import { createLogger, type StructuredLogger } from './utils/logger';

/** Explicit dependency container injected into `createApp`. */
export interface AppDependencies {
  readonly airQualityService: AirQualityService;
  readonly routineService: RoutineService;
  readonly logger: StructuredLogger;
  readonly clock: Clock;
  readonly geminiConfigured: boolean;
  readonly openAqConfigured: boolean;
  readonly isProduction: boolean;
  readonly trustProxy: boolean | number;
  readonly allowedOrigins: readonly string[];
  readonly generalRateLimitMax?: number;
  readonly routineRateLimitMax?: number;
  readonly rateLimiter?: RateLimitMiddleware;
  readonly routineRateLimiter?: RateLimitMiddleware;
  readonly generateRequestId?: () => string;
}

const JSON_BODY_LIMIT = '64kb';
const GENERAL_RATE_LIMIT_WINDOW_MS = 60_000;
const DEFAULT_GENERAL_RATE_LIMIT_MAX = 60;

/** Pure Express 5 application factory with zero module-level side effects on import. */
export function createApp(deps: AppDependencies): express.Express {
  const app = express();
  app.set('trust proxy', deps.trustProxy);
  app.disable('x-powered-by');
  app.use(createRequestIdMiddleware(deps.generateRequestId));
  app.use(createHelmetMiddleware(deps.isProduction));
  app.use(express.json({ limit: JSON_BODY_LIMIT }));
  const generalLimiter =
    deps.rateLimiter ??
    createRateLimitMiddleware({
      windowMs: GENERAL_RATE_LIMIT_WINDOW_MS,
      maxRequests: deps.generalRateLimitMax ?? DEFAULT_GENERAL_RATE_LIMIT_MAX,
      clock: deps.clock,
    });
  app.use('/api', createCorsMiddleware(deps.allowedOrigins));
  app.use('/api', generalLimiter);
  app.use('/api', createHealthRouter(deps));
  app.use('/api', createAirQualityRouter(deps.airQualityService));
  app.use('/api', createRoutineRouter(deps));
  app.use(createErrorHandler(deps.logger));
  return app;
}

function buildDefaultAllowedOrigins(env: BackendEnvConfig): string[] {
  const dev = !env.isProduction ? ['http://localhost:3000', 'http://127.0.0.1:3000'] : [];
  return parseAllowedOrigins([
    env.allowedOriginsRaw,
    env.appUrl,
    env.vercelUrlOrigin,
    env.vercelProdOrigin,
    ...dev,
  ]);
}

/** Composes production/serverless dependencies from validated BackendEnvConfig. */
export function createDefaultApp(env: BackendEnvConfig = loadEnvConfig()) {
  const clock = systemClock;
  const logger = createLogger({ minLevel: env.logLevel, clock });
  const openMeteo = createOpenMeteoProvider();
  const openAq = createOpenAqProvider({ apiKey: env.openAqApiKey, clock });
  const gemini = createGeminiRoutineGenerator({ apiKey: env.geminiApiKey });
  const airQualityService = createAirQualityService({
    airQualityProvider: openMeteo,
    geocodingProvider: openMeteo,
    stationProvider: openAq,
    clock,
  });
  const routineService = createRoutineService({ generator: gemini, clock });
  const app = createApp({
    airQualityService,
    routineService,
    logger,
    clock,
    geminiConfigured: gemini.isConfigured,
    openAqConfigured: openAq.isConfigured,
    isProduction: env.isProduction,
    trustProxy: env.trustProxy,
    allowedOrigins: buildDefaultAllowedOrigins(env),
  });
  return { app, logger, env };
}

export { loadEnvConfig, type BackendEnvConfig } from './config/env';
