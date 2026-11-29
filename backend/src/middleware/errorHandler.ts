import type { NextFunction, Request, Response } from 'express';
import { HttpError } from '../utils/httpError';
import type { StructuredLogger } from '../utils/logger';

function isEntityTooLargeError(err: unknown): boolean {
  return (
    typeof err === 'object' &&
    err !== null &&
    'type' in err &&
    err.type === 'entity.too.large'
  );
}

function sendHttpError(
  err: HttpError,
  requestId: string | undefined,
  res: Response,
  logger: StructuredLogger,
) {
  if (err.statusCode >= 500) {
    logger.warn('Handled gateway/server HttpError', {
      requestId,
      statusCode: err.statusCode,
      code: err.code,
    });
  }
  const issues = err.issues !== undefined ? { issues: err.issues } : {};
  res
    .status(err.statusCode)
    .json({ error: err.message, ...issues, ...(err.extraPayload ?? {}) });
}

/** Terminal Express error middleware mapping known errors to safe JSON payloads. */
export function createErrorHandler(logger: StructuredLogger) {
  return (err: unknown, _req: Request, res: Response, _next: NextFunction): void => {
    if (res.headersSent) return;
    const reqId =
      typeof res.locals.requestId === 'string' ? res.locals.requestId : undefined;
    if (err instanceof HttpError) {
      sendHttpError(err, reqId, res, logger);
      return;
    }
    if (err instanceof SyntaxError && 'body' in err) {
      res.status(400).json({ error: 'Malformed JSON request body.' });
      return;
    }
    if (isEntityTooLargeError(err)) {
      res.status(413).json({ error: 'Request payload exceeds maximum allowed size.' });
      return;
    }
    logger.error('Unhandled server exception', {
      requestId: reqId,
      errorName: err instanceof Error ? err.name : 'UnknownError',
    });
    res
      .status(500)
      .json({ error: 'An unexpected server error occurred. Please retry shortly.' });
  };
}
