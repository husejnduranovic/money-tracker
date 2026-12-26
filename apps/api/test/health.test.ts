import type { INestApplication } from '@nestjs/common';
import { Test } from '@nestjs/testing';
import { healthSchema } from '@money-tracker/shared';
import request from 'supertest';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { AppModule } from '../src/app.module.js';
import { configureApp } from '../src/configure-app.js';
import { PrismaService } from '../src/database/prisma.service.js';

let app: INestApplication;

async function startApp(): Promise<void> {
  const module = await Test.createTestingModule({ imports: [AppModule] }).compile();
  app = configureApp(module.createNestApplication({ logger: false }));
  await app.init();
}

afterEach(async () => {
  await app.close();
});

describe('GET /api/health', () => {
  it('reports ok when the real database answers', async () => {
    await startApp();
    const response = await request(app.getHttpServer()).get('/api/health');
    expect(response.status).toBe(200);
    expect(healthSchema.parse(response.body)).toEqual({ api: 'ok', database: 'ok' });
  });

  it('returns 503 without details when the database fails', async () => {
    await startApp();
    vi.spyOn(app.get(PrismaService), '$queryRaw').mockRejectedValue(new Error('secret detail'));
    const response = await request(app.getHttpServer()).get('/api/health');
    expect(response.status).toBe(503);
    expect(response.body).toEqual({ api: 'ok', database: 'error' });
  });
});
