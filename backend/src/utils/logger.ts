import { systemClock, type Clock } from './clock';

/** Supported structured log severities ordered from lowest to highest priority. */
export type LogLevel = 'debug' | 'info' | 'warn' | 'error';

const LEVEL_WEIGHT: Readonly<Record<LogLevel, number>> = {
  debug: 10,
  info: 20,
  warn: 30,
  error: 40,
};
const SECRET_KEY_RE =
  /api[-_]?key|secret|token|authorization|password|cookie|email|phone/i;

/** Redacts sensitive keys and credential-shaped strings from structured log metadata. */
export function sanitizeLogMeta(
  meta?: Readonly<Record<string, unknown>>,
): Record<string, unknown> | undefined {
  if (!meta) return undefined;
  const cleaned: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(meta)) {
    if (SECRET_KEY_RE.test(key)) cleaned[key] = '[REDACTED]';
    else if (typeof value === 'string') {
      cleaned[key] = value
        .replace(/AIza[0-9A-Za-z_-]{15,}/g, '[REDACTED_KEY]')
        .replace(/sk-[0-9A-Za-z]{15,}/g, '[REDACTED_KEY]')
        .slice(0, 240);
    } else if (
      typeof value === 'number' ||
      typeof value === 'boolean' ||
      value === null
    ) {
      cleaned[key] = value;
    } else if (value instanceof Error) {
      cleaned[key] = value.name;
    }
  }
  return cleaned;
}

/** Structured JSON logger contract supporting optional correlation requestId bindings. */
export interface StructuredLogger {
  debug(message: string, meta?: Readonly<Record<string, unknown>>): void;
  info(message: string, meta?: Readonly<Record<string, unknown>>): void;
  warn(message: string, meta?: Readonly<Record<string, unknown>>): void;
  error(message: string, meta?: Readonly<Record<string, unknown>>): void;
  child(bindings: Readonly<Record<string, unknown>>): StructuredLogger;
}

/** Configuration options for createLogger. */
export interface LoggerOptions {
  readonly minLevel?: LogLevel;
  readonly clock?: Clock;
  readonly writeStdout?: (line: string) => void;
  readonly writeStderr?: (line: string) => void;
  readonly baseBindings?: Readonly<Record<string, unknown>>;
}

function formatLogLine(
  timestamp: string,
  level: LogLevel,
  message: string,
  baseBindings?: Record<string, unknown>,
  meta?: Readonly<Record<string, unknown>>,
): string {
  const merged = { ...baseBindings, ...sanitizeLogMeta(meta) };
  const hasMeta = Object.keys(merged).length > 0;
  return JSON.stringify({
    timestamp,
    level,
    service: 'vayusaathi-ai',
    message,
    ...(hasMeta ? { meta: merged } : {}),
  });
}

/** Creates a structured JSON logger with level filtering and secret redaction. */
export function createLogger(options: LoggerOptions = {}): StructuredLogger {
  const minWeight = LEVEL_WEIGHT[options.minLevel ?? 'info'];
  const clock = options.clock ?? systemClock;
  const out = options.writeStdout ?? ((l: string) => process.stdout.write(`${l}\n`));
  const err = options.writeStderr ?? ((l: string) => process.stderr.write(`${l}\n`));
  const baseBindings = sanitizeLogMeta(options.baseBindings);
  const emit = (
    level: LogLevel,
    msg: string,
    meta?: Readonly<Record<string, unknown>>,
  ) => {
    if (LEVEL_WEIGHT[level] < minWeight) return;
    const line = formatLogLine(clock.nowIso(), level, msg, baseBindings, meta);
    (level === 'error' || level === 'warn' ? err : out)(line);
  };
  return {
    debug: (m, meta) => emit('debug', m, meta),
    info: (m, meta) => emit('info', m, meta),
    warn: (m, meta) => emit('warn', m, meta),
    error: (m, meta) => emit('error', m, meta),
    child: (b) => createLogger({ ...options, baseBindings: { ...baseBindings, ...b } }),
  };
}
