import { healthSchema } from '@money-tracker/shared';
import request from 'supertest';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { startApp, type TestApp } from './setup/app.js';

let test: TestApp;
beforeEach(async () => void (test = await startApp()));
afterEach(() => test.app.close());

describe('GET /api/health', () => {
  it('reports ok when the real database answers', async () => {
    const response = await request(test.app.getHttpServer()).get('/api/health');
    expect(response.status).toBe(200);
    expect(healthSchema.parse(response.body)).toEqual({ api: 'ok', database: 'ok' });
  });

  it('returns 503 without details when the database fails', async () => {
    vi.spyOn(test.prisma, '$queryRaw').mockRejectedValue(new Error('secret detail'));
    const response = await request(test.app.getHttpServer()).get('/api/health');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ api: 'ok', database: 'error' });
  });
});
