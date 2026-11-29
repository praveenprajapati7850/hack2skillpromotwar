import { z } from 'zod';

const MAX_TRUST_PROXY_HOPS = 5;
const DEFAULT_PORT = 3000;

/** Validated server runtime configuration parsed at startup. */
export interface BackendEnvConfig {
  readonly nodeEnv: 'development' | 'production' | 'test';
  readonly isProduction: boolean;
  readonly isVercel: boolean;
  readonly port: number;
  readonly logLevel: 'debug' | 'info' | 'warn' | 'error';
  readonly geminiApiKey: string | null;
  readonly openAqApiKey: string | null;
  readonly appUrl: string | null;
  readonly allowedOriginsRaw: string | null;
  readonly vercelUrlOrigin: string | null;
  readonly vercelProdOrigin: string | null;
  readonly trustProxy: boolean | number;
}

const optStr = z.string().optional();
const RawEnvSchema = z.object({
  NODE_ENV: z.enum(['development', 'production', 'test']).optional(),
  PORT: z.coerce.number().int().min(1).max(65535).optional(),
  LOG_LEVEL: z.enum(['debug', 'info', 'warn', 'error']).optional(),
  GEMINI_API_KEY: optStr,
  OPENAQ_API_KEY: optStr,
  APP_URL: optStr,
  ALLOWED_ORIGINS: optStr,
  TRUST_PROXY: optStr,
  VERCEL: optStr,
  VERCEL_URL: optStr,
  VERCEL_PROJECT_PRODUCTION_URL: optStr,
  K_SERVICE: optStr,
});

/** Resolves Express trust proxy explicitly so local spoofed headers cannot bypass rate limits. */
export function resolveTrustProxySetting(
  raw: Readonly<Record<string, string | undefined>>,
): boolean | number {
  const explicit = raw.TRUST_PROXY?.trim().toLowerCase();
  if (explicit === '0' || explicit === 'false') return false;
  if (explicit === 'true') return 1;
  if (explicit !== undefined && /^\d+$/.test(explicit)) {
    const hops = Number(explicit);
    return hops > 0 ? Math.min(hops, MAX_TRUST_PROXY_HOPS) : false;
  }
  const appUrl = raw.APP_URL?.trim();
  const managed =
    raw.VERCEL === '1' ||
    Boolean(raw.K_SERVICE) ||
    Boolean(appUrl && appUrl !== 'MY_APP_URL' && appUrl.startsWith('https://'));
  return managed ? 1 : false;
}

const cleanSecret = (val: string | undefined, placeholder?: string): string | null => {
  const t = val?.trim();
  return !t || t === placeholder ? null : t;
};

/** Validates and normalizes process environment variables into a frozen BackendEnvConfig. */
export function loadEnvConfig(
  rawEnv: Readonly<Record<string, string | undefined>> = process.env,
): BackendEnvConfig {
  const parsed = RawEnvSchema.safeParse(rawEnv);
  if (!parsed.success) {
    const details = parsed.error.issues
      .map((i) => `${i.path.join('.') || 'env'}: ${i.message}`)
      .join('; ');
    throw new Error(`Invalid backend environment configuration: ${details}`);
  }
  const d = parsed.data;
  const nodeEnv = d.NODE_ENV ?? 'development';
  const isVercel = d.VERCEL === '1';
  return {
    nodeEnv,
    isProduction: nodeEnv === 'production' || isVercel,
    isVercel,
    port: d.PORT ?? DEFAULT_PORT,
    logLevel: d.LOG_LEVEL ?? 'info',
    geminiApiKey: cleanSecret(d.GEMINI_API_KEY, 'MY_GEMINI_API_KEY'),
    openAqApiKey: cleanSecret(d.OPENAQ_API_KEY),
    appUrl: cleanSecret(d.APP_URL, 'MY_APP_URL'),
    allowedOriginsRaw: cleanSecret(d.ALLOWED_ORIGINS),
    vercelUrlOrigin: d.VERCEL_URL ? `https://${d.VERCEL_URL.trim()}` : null,
    vercelProdOrigin: d.VERCEL_PROJECT_PRODUCTION_URL
      ? `https://${d.VERCEL_PROJECT_PRODUCTION_URL.trim()}`
      : null,
    trustProxy: resolveTrustProxySetting(rawEnv),
  };
}
