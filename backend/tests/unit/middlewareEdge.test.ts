import express from 'express';
import request from 'supertest';
import { describe, expect, it, vi } from 'vitest';
import {
  createCorsMiddleware,
  normalizeExactOrigin,
  parseAllowedOrigins,
} from '../../src/middleware/cors';
import { createErrorHandler } from '../../src/middleware/errorHandler';
import { createRateLimitMiddleware } from '../../src/middleware/rateLimit';
import { createMutableClock } from '../../src/utils/clock';
import { createLogger } from '../../src/utils/logger';
import { createMemoryLogger } from '../fakes';

describe('Middleware & Utility Edge Cases', () => {
  it('enforces exact-origin CORS, same-origin Host matching, and Express error handling', async () => {
    expect(normalizeExactOrigin('')).toBeNull();
    expect(normalizeExactOrigin('https://*.example.com')).toBeNull();
    expect(normalizeExactOrigin('ftp://example.com')).toBeNull();
    expect(normalizeExactOrigin('https://user:pass@example.com')).toBeNull();
    expect(normalizeExactOrigin('https://example.com/path')).toBeNull();
    expect(normalizeExactOrigin('https://example.com/?a=1')).toBeNull();
    expect(normalizeExactOrigin('https://example.com/#h')).toBeNull();
    expect(normalizeExactOrigin('not-a-url')).toBeNull();
    expect(normalizeExactOrigin('https://example.com/')).toBe('https://example.com');
    expect(parseAllowedOrigins([null, undefined, 'https://a.test, bad'])).toEqual([
      'https://a.test',
    ]);

    const app = express();
    app.set('trust proxy', 1);
    const rateLimiter = createRateLimitMiddleware({ windowMs: 60_000, maxRequests: 10 });
    app.use(createCorsMiddleware([]));
    app.use(rateLimiter);
    app.get('/ok', (_req, res) => res.json({ ok: true }));
    app.get('/boom-err', () => {
      throw new Error('boom');
    });
    app.get('/boom-str', () => {
      throw 'non-error-failure';
    });
    app.get('/headers-sent', (_req, res, next) => {
      res.status(200).json({ sent: true });
      next(new Error('after-sent'));
    });
    app.use(createErrorHandler(createMemoryLogger().logger));

    expect((await request(app).options('/ok')).status).toBe(204);
    expect(
      (await request(app).get('/ok').set('Origin', 'not-a-valid-origin')).status,
    ).toBe(403);
    expect(
      (
        await request(app)
          .get('/ok')
          .set('Host', 'app.local')
          .set('Origin', 'https://app.local')
      ).status,
    ).toBe(200);
    expect(rateLimiter.getBucketCount()).toBeGreaterThanOrEqual(1);
    expect((await request(app).get('/boom-err')).status).toBe(500);
    expect((await request(app).get('/boom-str')).status).toBe(500);
    expect((await request(app).get('/headers-sent')).status).toBe(200);
  });

  it('advances createMutableClock and writes default logger output to stdout/stderr', () => {
    const mutable = createMutableClock(1_700_000_000_000);
    expect(mutable.nowMs()).toBe(1_700_000_000_000);
    expect(mutable.nowIso()).toContain('2023');
    mutable.advance(5_000);
    expect(mutable.nowMs()).toBe(1_700_000_005_000);
    mutable.set(1_700_000_100_000);
    expect(mutable.nowMs()).toBe(1_700_000_100_000);

    const stdoutSpy = vi.spyOn(process.stdout, 'write').mockImplementation(() => true);
    const stderrSpy = vi.spyOn(process.stderr, 'write').mockImplementation(() => true);
    const defaultLogger = createLogger({ minLevel: 'debug' });
    defaultLogger.debug('d');
    defaultLogger.warn('w');
    expect(stdoutSpy).toHaveBeenCalled();
    expect(stderrSpy).toHaveBeenCalled();
    stdoutSpy.mockRestore();
    stderrSpy.mockRestore();
  });

  it('ignores X-Forwarded-For when trust proxy is disabled on the app', async () => {
    const app = express();
    app.set('trust proxy', false);
    const limiter = createRateLimitMiddleware({ windowMs: 60_000, maxRequests: 1 });
    app.use(limiter);
    app.get('/ping', (_req, res) => res.json({ ok: true }));

    const first = await request(app).get('/ping').set('X-Forwarded-For', '203.0.113.10');
    const second = await request(app).get('/ping').set('X-Forwarded-For', '203.0.113.11');

    expect(first.status).toBe(200);
    expect(second.status).toBe(429);
  });
});
