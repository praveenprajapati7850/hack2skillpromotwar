import { randomUUID } from 'node:crypto';
import type { NextFunction, Request, Response } from 'express';

const SAFE_REQUEST_ID_PATTERN = /^[A-Za-z0-9._-]{4,64}$/;

/** Validates or generates an X-Request-Id header and stores it on res.locals.requestId. */
export function createRequestIdMiddleware(generateId: () => string = randomUUID) {
  return (req: Request, res: Response, next: NextFunction): void => {
    const incoming = req.headers['x-request-id'];
    const candidate = typeof incoming === 'string' ? incoming.trim() : '';
    const requestId = SAFE_REQUEST_ID_PATTERN.test(candidate) ? candidate : generateId();
    res.locals.requestId = requestId;
    res.setHeader('X-Request-Id', requestId);
    next();
  };
}
