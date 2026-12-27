import request from 'supertest';
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest';
import { expenseInput, ORIGIN, startApp, type TestApp, type TestUser } from './setup/app.js';

const lines: string[] = [];
const write = (...parts: unknown[]) => void lines.push(parts.map(String).join(' '));
const logger = { log: write, error: write, warn: write, debug: write, verbose: write };

let test: TestApp;
let user: TestUser;
beforeAll(async () => {
  test = await startApp({ logger, rateLimits: true });
  user = await test.createUser('Ana');
});
afterAll(() => test.app.close());

describe('errors', () => {
  it('never show or log what the user wrote', async () => {
    const failure = new Error('Invalid value "Tajna stavka" in create()');
    vi.spyOn(test.prisma, '$transaction').mockRejectedValueOnce(failure);
    lines.length = 0;
    const response = await user.post(`/spaces/${user.privateSpaceId}/expenses`, {
      saveKey: crypto.randomUUID(),
      openedBy: user.id,
      rows: [expenseInput({ item: 'Tajna stavka' })],
    });
    expect(response.status).toBe(500);
    expect(response.body).toEqual({ error: 'server_error' });
    expect(lines.join('\n')).toContain('errors.test.ts'); // still says where it happened
    expect(lines.join('\n')).not.toContain('Tajna');
  });

  it('broken JSON and unknown addresses get a clean answer', async () => {
    const broken = await request(test.app.getHttpServer())
      .post('/api/spaces')
      .set({ Cookie: `session=${user.token}`, Origin: ORIGIN, 'Content-Type': 'application/json' })
      .send('{"name": "Taj');
    expect([broken.status, broken.body]).toEqual([400, { error: 'invalid_input' }]);
    const unknown = await user.get('/nema');
    expect([unknown.status, unknown.body]).toEqual([404, { error: 'not_found' }]);
  });

  it('private answers are never cached', async () => {
    expect((await user.get('/me')).headers['cache-control']).toBe('no-store');
  });

  it('too many attempts on invite links are stopped', async () => {
    const path = `/invites/${'a'.repeat(43)}`;
    const responses = [];
    for (let i = 0; i < 31; i++) responses.push((await user.get(path)).body.error);
    expect(responses.slice(0, 30)).toEqual(Array(30).fill('invite_invalid'));
    expect(responses[30]).toBe('too_many_requests');
  });
});
