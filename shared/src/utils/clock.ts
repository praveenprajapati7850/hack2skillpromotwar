/** Injectable clock abstraction for deterministic time across shared, backend, and frontend logic. */
export interface Clock {
  nowMs(): number;
  nowIso(): string;
}

/** Production system clock backed by wall-clock timestamps. */
export const systemClock: Clock = Object.freeze({
  nowMs: () => Date.now(),
  nowIso: () => new Date().toISOString(),
});

/** Creates a controllable fake clock for deterministic tests. */
export function createMutableClock(initialMs: number): Clock & {
  advance(deltaMs: number): void;
  set(nextMs: number): void;
} {
  let currentMs = initialMs;
  return {
    nowMs: () => currentMs,
    nowIso: () => new Date(currentMs).toISOString(),
    advance: (deltaMs: number) => {
      currentMs += deltaMs;
    },
    set: (nextMs: number) => {
      currentMs = nextMs;
    },
  };
}
