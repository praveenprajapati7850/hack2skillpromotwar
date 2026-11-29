/** Canonical application HTTP error codes returned across API endpoints. */
export type HttpErrorCode =
  | 'VALIDATION_ERROR'
  | 'MALFORMED_JSON'
  | 'PAYLOAD_TOO_LARGE'
  | 'ORIGIN_FORBIDDEN'
  | 'RATE_LIMITED'
  | 'UPSTREAM_UNAVAILABLE'
  | 'INTERNAL_ERROR';

/** Optional structured details attached safely to an `HttpError` JSON response. */
export interface HttpErrorOptions {
  readonly code: HttpErrorCode;
  readonly issues?: readonly string[];
  readonly extraPayload?: Readonly<Record<string, unknown>>;
  readonly cause?: unknown;
}

/** Typed HTTP error carrying a safe client-facing message, status code, and error code. */
export class HttpError extends Error {
  readonly statusCode: number;
  readonly code: HttpErrorCode;
  readonly issues: readonly string[] | undefined;
  readonly extraPayload: Readonly<Record<string, unknown>> | undefined;

  constructor(statusCode: number, message: string, options: HttpErrorOptions) {
    super(message);
    this.name = 'HttpError';
    this.statusCode = statusCode;
    this.code = options.code;
    this.issues = options.issues;
    this.extraPayload = options.extraPayload;
  }
}

/** Creates a 400 validation `HttpError` with field-level Zod issue summaries. */
export function badRequestError(message: string, issues?: readonly string[]): HttpError {
  return new HttpError(400, message, {
    code: 'VALIDATION_ERROR',
    ...(issues !== undefined ? { issues } : {}),
  });
}

/** Creates a 502 upstream gateway `HttpError` when external providers fail. */
export function upstreamUnavailableError(
  message: string,
  extraPayload?: Readonly<Record<string, unknown>>,
): HttpError {
  return new HttpError(502, message, {
    code: 'UPSTREAM_UNAVAILABLE',
    ...(extraPayload !== undefined ? { extraPayload } : {}),
  });
}
