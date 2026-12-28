import { randomUUID } from 'node:crypto';
import { eurCentsToFeninga, todayInSarajevo } from '@money-tracker/shared';
import { mockExpenses } from '@money-tracker/shared/mock';
import { afterAll, beforeAll, describe, expect, it } from 'vitest';
import { fillAtLogin, fillWithMockData } from '../mock/fill.js';
import { requireMockDatabase } from '../mock/guard.js';
import { UsersService } from '../src/auth/users.service.js';
import { startApp, type TestApp } from './setup/app.js';

describe('invented data stays in its own database', () => {
  const MOCK = 'postgresql://user:secret@127.0.0.1:5432/money_tracker_mock';

  it('is accepted only there', () => {
    expect(() => requireMockDatabase({ DATABASE_URL: MOCK })).not.toThrow();
  });

  it.each([
    ['the normal database', { DATABASE_URL: 'postgresql://user:secret@127.0.0.1:5432/money_tracker' }],
    ['a database on the internet', { DATABASE_URL: 'postgresql://user:secret@db.example.com:5432/money_tracker_mock' }],
    ['another host in the settings', { DATABASE_URL: `${MOCK}?host=db.example.com` }],
    ['no address', {}],
    ['a production build', { DATABASE_URL: MOCK, NODE_ENV: 'production' }],
    ['a program on Railway', { DATABASE_URL: MOCK, RAILWAY_PROJECT_ID: 'x' }],
    ['an app on the internet', { DATABASE_URL: MOCK, APP_URL: 'https://example.com' }],
  ])('is refused with %s, without showing the password', (_name, env) => {
    expect(() => requireMockDatabase(env)).toThrow(/Refusing/);
    try {
      requireMockDatabase(env);
    } catch (error) {
      expect(String(error)).not.toContain('secret');
    }
  });
});

describe('logging in with invented data', () => {
  let test: TestApp;
  beforeAll(async () => {
    test = await startApp();
    fillAtLogin(test.app);
  });
  afterAll(() => test.app.close());

  const total = (space: 'private' | 'group') =>
    mockExpenses
      .filter((one) => one.space === space && one.date <= todayInSarajevo())
      .reduce((sum, { amount, currency }) => sum + (currency === 'EUR' ? eurCentsToFeninga(amount) : amount), 0);

  it('gives a new user everything up to today, in their own space and in one group', async () => {
    const user = await test.createUser('Ana');
    const { spaces } = (await user.get('/me')).body as { spaces: { id: string; type: 'private' | 'group' }[] };
    expect(spaces.map(({ type }) => type)).toEqual(['private', 'group']);
    for (const { id, type } of spaces) {
      const { _sum, _max } = await test.prisma.expense.aggregate({ where: { spaceId: id }, _sum: { amount: true }, _max: { date: true } });
      expect(_sum.amount).toBe(total(type));
      expect(_max.date!.toISOString().slice(0, 10) <= todayInSarajevo()).toBe(true);
    }
  });

  it('fills once, also for two logins at the same moment, and leaves later changes alone', async () => {
    const profile = { sub: randomUUID(), email: 'a@example.com', name: 'Ana' };
    const users = test.app.get(UsersService);
    const [id] = await Promise.all([users.findOrCreate(profile), users.findOrCreate(profile)]);
    const own = await test.prisma.space.findFirstOrThrow({ where: { ownerId: id, type: 'private' } });
    const count = () => test.prisma.expense.count({ where: { spaceId: own.id } });
    const before = await count();
    expect(before).toBe(mockExpenses.filter(({ space, date }) => space === 'private' && date <= todayInSarajevo()).length);
    const one = await test.prisma.expense.findFirstOrThrow({ where: { spaceId: own.id } });
    await test.prisma.expense.delete({ where: { id: one.id } });
    await users.findOrCreate(profile);
    expect(await count()).toBe(before - 1);
    expect(await test.prisma.spaceMember.count({ where: { userId: id } })).toBe(2);
  });

  it('two people never see each other', async () => {
    const [ana, emir] = [await test.createUser('Ana'), await test.createUser('Emir')];
    const mine = (await ana.get('/me')).body as { spaces: { id: string }[] };
    for (const { id } of mine.spaces) expect((await emir.get(`/spaces/${id}/expenses`)).status).toBe(404);
  });

  it('writes nothing into a database with another name', async () => {
    const other = { $queryRaw: () => Promise.resolve([{ name: 'money_tracker' }]) } as unknown as Parameters<typeof fillWithMockData>[0];
    await expect(fillWithMockData(other, randomUUID())).rejects.toThrow(/Refusing/);
  });
});
