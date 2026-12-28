import { randomUUID } from 'node:crypto';
import type { LoggerService } from '@nestjs/common';
import type { NestExpressApplication } from '@nestjs/platform-express';
import { Test } from '@nestjs/testing';
import { ThrottlerStorage } from '@nestjs/throttler';
import { todayInSarajevo, type Expense, type ExpenseInput } from '@money-tracker/shared';
import request from 'supertest';
import { expect, vi } from 'vitest';
import { ANTHROPIC, type AnthropicClient } from '../../src/ai/anthropic.js';
import { AppModule } from '../../src/app.module.js';
import { AllowedEmails } from '../../src/auth/allowed-emails.js';
import { SessionsService } from '../../src/auth/sessions.service.js';
import { UsersService } from '../../src/auth/users.service.js';
import { configureApp } from '../../src/configure-app.js';
import { PrismaService } from '../../src/database/prisma.service.js';
import type { Prisma } from '../../src/generated/prisma/client.js';

export const ORIGIN = 'http://localhost:3000';

export type Method = 'get' | 'post' | 'patch' | 'delete';

/** Never counts anything, because all tests come from one address. */
const noLimits: ThrottlerStorage = {
  increment: () =>
    Promise.resolve({ totalHits: 1, timeToExpire: 60, isBlocked: false, timeToBlockExpire: 0 }),
};

/** Tests never contact Claude. A test that needs an answer passes its own stand-in. */
const noAnthropic = {
  messages: { create: () => Promise.reject(new Error('Tests must not call Claude')) },
} as unknown as AnthropicClient;

/** The whole API with its real guards, on the test database. */
export async function startApp({
  logger = false,
  rateLimits = false,
  anthropic = noAnthropic,
  listFromEnv = false,
}: { /** The list of allowed emails as on a server, from ALLOWED_EMAILS. */ listFromEnv?: boolean; logger?: LoggerService | false; rateLimits?: boolean; anthropic?: AnthropicClient } = {}) {
  const builder = Test.createTestingModule({ imports: [AppModule] });
  builder.overrideProvider(ANTHROPIC).useValue(anthropic);
  if (!rateLimits) builder.overrideProvider(ThrottlerStorage).useValue(noLimits);
  // The real check, with a list that this test can change.
  const allowed = new Set<string>();
  if (!listFromEnv) builder.overrideProvider(AllowedEmails).useValue(new AllowedEmails(allowed));
  const module = await builder.compile();
  const app = configureApp(module.createNestApplication<NestExpressApplication>({ logger }));
  await app.init();
  const prisma = app.get(PrismaService);

  /**
   * Creates a user and a session directly, because there is no login shortcut in the app itself.
   * The returned object sends requests as that user's browser.
   */
  async function createUser(name: string) {
    const email = `${randomUUID()}@example.com`;
    allowed.add(email);
    const id = await app.get(UsersService).findOrCreate({ sub: randomUUID(), email, name });
    const token = await app.get(SessionsService).create(id);
    const space = await prisma.space.findFirstOrThrow({ where: { ownerId: id, type: 'private' } });

    const server = request(app.getHttpServer());
    const send = (method: Method, path: string, body?: object) =>
      server[method](`/api${path}`)
        .set('Cookie', `session=${token}`)
        .set('Origin', ORIGIN)
        .send(body);

    return {
      id,
      name,
      email,
      token,
      privateSpaceId: space.id,
      send,
      get: (path: string) => send('get', path),
      post: (path: string, body?: object) => send('post', path, body),
      patch: (path: string, body?: object) => send('patch', path, body),
      delete: (path: string, body?: object) => send('delete', path, body),

      async createGroup(groupName = 'Porodica'): Promise<string> {
        const response = await send('post', '/spaces', { name: groupName });
        expect(response.status).toBe(201);
        return response.body.id as string;
      },
      async createInvite(spaceId: string): Promise<{ id: string; token: string }> {
        const response = await send('post', `/spaces/${spaceId}/invites`);
        expect(response.status).toBe(201);
        return response.body as { id: string; token: string };
      },
      async addExpense(spaceId: string, change: Partial<ExpenseInput> = {}): Promise<Expense> {
        const response = await send('post', `/spaces/${spaceId}/expenses`, {
          saveKey: randomUUID(),
          openedBy: id,
          rows: [expenseInput(change)],
        });
        expect(response.status).toBe(201);
        return response.body.expenses[0] as Expense;
      },
      async currentSpaceId(): Promise<string> {
        return (await send('get', '/me')).body.currentSpaceId as string;
      },
    };
  }

  type User = Awaited<ReturnType<typeof createUser>>;

  /** A group with an owner and members who joined through a real invite link, in this order. */
  async function createGroupWith(owner: User, ...members: User[]): Promise<string> {
    const spaceId = await owner.createGroup();
    const { token } = await owner.createInvite(spaceId);
    for (const member of members) {
      expect((await member.post(`/invites/${token}/accept`)).status).toBe(200);
    }
    return spaceId;
  }

  /**
   * Holds the lock on a space, starts a request, waits until it is stuck behind that lock, and then
   * runs "meanwhile" before letting it continue. This makes the order of two requests certain.
   */
  async function whileWaiting<Result>(
    spaceId: string,
    start: () => PromiseLike<Result>,
    meanwhile: (tx: Prisma.TransactionClient) => Promise<unknown>,
  ): Promise<Result> {
    let result: PromiseLike<Result> | undefined;
    await prisma.$transaction(async (tx) => {
      await tx.$queryRaw`SELECT 1 FROM "Space" WHERE id = ${spaceId}::uuid FOR UPDATE`;
      result = Promise.resolve(start()); // sends the request
      await vi.waitFor(async () => {
        // Otherwise Postgres keeps repeating its first answer inside this transaction.
        await tx.$queryRaw`SELECT 1 FROM pg_stat_clear_snapshot()`;
        const waiting = await tx.$queryRaw<unknown[]>`
          SELECT 1 FROM pg_stat_activity WHERE pg_backend_pid() = ANY(pg_blocking_pids(pid))`;
        expect(waiting).toHaveLength(1);
      }, 3000);
      await meanwhile(tx);
    });
    if (!result) throw new Error('The request was not started');
    return result;
  }

  return { app, prisma, allowed, createUser, createGroupWith, whileWaiting };
}

export type TestApp = Awaited<ReturnType<typeof startApp>>;
export type TestUser = Awaited<ReturnType<TestApp['createUser']>>;

export function expenseInput(change: Partial<ExpenseInput> = {}): ExpenseInput {
  return {
    item: 'Kafa',
    category: 'drinks',
    date: todayInSarajevo(),
    amount: 300,
    currency: 'BAM',
    ...change,
  };
}
