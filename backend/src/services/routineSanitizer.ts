const DEFAULT_MAX_NOTE_LENGTH = 200;

const FALLBACK_SUFFIX = '; showing the deterministic forecast-grounded routine instead.';

const ERROR_PATTERNS: readonly (readonly [readonly string[], string])[] = [
  [
    ['abort', 'timeout', 'timed out'],
    `AI personalization timed out before responding${FALLBACK_SUFFIX}`,
  ],
  [
    ['429', 'resource_exhausted', 'quota'],
    `AI personalization is temporarily rate-limited${FALLBACK_SUFFIX}`,
  ],
  [
    ['503', 'unavailable', 'overloaded', 'high demand'],
    `AI personalization is experiencing temporary high demand${FALLBACK_SUFFIX}`,
  ],
  [
    ['401', '403', 'api_key', 'permission'],
    `AI personalization is not currently authorized on the server${FALLBACK_SUFFIX}`,
  ],
  [
    ['json', 'schema', 'empty response'],
    'AI personalization returned an unexpected format; showing the validated deterministic routine instead.',
  ],
];

/** Strips control characters, bidi overrides, and prompt delimiters from user text. */
export function sanitizeFreeText(
  input: string | undefined,
  maxLength = DEFAULT_MAX_NOTE_LENGTH,
): string {
  if (!input) return '';
  return [...input]
    .map((ch) => {
      const c = ch.charCodeAt(0);
      const isUnsafe =
        c <= 0x1f ||
        c === 0x7f ||
        (c >= 0x202a && c <= 0x202e) ||
        (c >= 0x2066 && c <= 0x2069);
      return isUnsafe ? ' ' : ch;
    })
    .join('')
    .replace(/[`<>{}[\]]/g, '')
    .replace(/\s+/g, ' ')
    .trim()
    .slice(0, maxLength);
}

/** Maps upstream Gemini errors into safe, plain-language user notices. */
export function sanitizeGeminiErrorReason(err: unknown): string {
  const lower = (err instanceof Error ? err.message : String(err ?? '')).toLowerCase();
  const matched = ERROR_PATTERNS.find(([keys]) => keys.some((k) => lower.includes(k)));
  return (
    matched?.[1] ??
    'AI personalization is temporarily unavailable; showing the deterministic forecast-grounded routine instead.'
  );
}
