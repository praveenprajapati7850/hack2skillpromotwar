import type { NextFunction, Request, Response } from 'express';

/** Validates an exact HTTP/HTTPS origin string, rejecting wildcards, creds, and paths. */
export function normalizeExactOrigin(rawOrigin: string): string | null {
  const trimmed = rawOrigin.trim();
  if (!trimmed || trimmed.includes('*')) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'http:' && parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if ((parsed.pathname && parsed.pathname !== '/') || parsed.search || parsed.hash) {
      return null;
    }
    return parsed.origin;
  } catch {
    return null;
  }
}

/** Parses comma-separated origin lists into a deduplicated array of exact origins. */
export function parseAllowedOrigins(
  rawInputs: readonly (string | null | undefined)[],
): string[] {
  const result = new Set<string>();
  for (const raw of rawInputs) {
    if (!raw) continue;
    for (const candidate of raw.split(',')) {
      const normalized = normalizeExactOrigin(candidate);
      if (normalized !== null) result.add(normalized);
    }
  }
  return [...result];
}

function isSameHostOrigin(cleanOrigin: string, hostHeader: unknown): boolean {
  const host = typeof hostHeader === 'string' ? hostHeader.trim() : '';
  return (
    host.length > 0 &&
    !host.includes(',') &&
    !/\s/.test(host) &&
    (cleanOrigin === `https://${host}` || cleanOrigin === `http://${host}`)
  );
}

function applyAllowedCorsHeaders(
  req: Request,
  res: Response,
  cleanOrigin: string,
  next: NextFunction,
) {
  res.setHeader('Access-Control-Allow-Origin', cleanOrigin);
  res.setHeader('Vary', 'Origin');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, X-Request-Id');
  res.setHeader('Access-Control-Max-Age', '600');
  if (req.method === 'OPTIONS') res.status(204).end();
  else next();
}

/** Strict exact-origin CORS middleware permitting only allowlisted or same-host origins. */
export function createCorsMiddleware(allowedOrigins: readonly string[]) {
  const normalizedSet = new Set(parseAllowedOrigins(allowedOrigins));
  return (req: Request, res: Response, next: NextFunction): void => {
    const originHeader = req.headers.origin;
    if (!originHeader) {
      if (req.method === 'OPTIONS') res.status(204).end();
      else next();
      return;
    }
    const cleanOrigin = normalizeExactOrigin(originHeader);
    if (cleanOrigin === null) {
      res.status(403).json({ error: 'Malformed or unsupported Origin header.' });
      return;
    }
    if (
      isSameHostOrigin(cleanOrigin, req.headers.host) ||
      normalizedSet.has(cleanOrigin)
    ) {
      applyAllowedCorsHeaders(req, res, cleanOrigin, next);
      return;
    }
    res.setHeader('Vary', 'Origin');
    res.status(403).json({ error: 'Origin not permitted by CORS policy.' });
  };
}
