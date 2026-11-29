import { createHash } from 'node:crypto';

function isPlainRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null && !Array.isArray(value);
}

/** Serializes JSON payloads with sorted object keys so equivalent inputs hash identically. */
export function canonicalizeForHash(value: unknown): string {
  if (value === null || value === undefined) return String(value);
  if (Array.isArray(value)) {
    return `[${value.map((item) => canonicalizeForHash(item)).join(',')}]`;
  }
  if (isPlainRecord(value)) {
    const pairs = Object.keys(value)
      .sort()
      .map((key) => `${JSON.stringify(key)}:${canonicalizeForHash(value[key])}`);
    return `{${pairs.join(',')}}`;
  }
  return JSON.stringify(value);
}

/** Builds a SHA-256 cache key so raw coordinates or user notes never sit verbatim in keys. */
export function buildSha256CacheKey(namespace: string, payload: unknown): string {
  const canonical = `${namespace}:${canonicalizeForHash(payload)}`;
  return `${namespace}:${createHash('sha256').update(canonical).digest('hex')}`;
}
