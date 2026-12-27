import Anthropic from '@anthropic-ai/sdk';
import { addDays, todayInSarajevo } from '@money-tracker/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { createAnthropic } from '../src/ai/anthropic.js';
import { aiTestsTakeTurns } from './setup/ai-turns.js';
import { startApp, type TestApp, type TestUser } from './setup/app.js';
import { answer, fakeClaude, said } from './setup/claude.js';

// The whole way from the request to the answer, with a stand-in for Claude.
// Limits here: 5 calls per user and day, 1 dollar per month (see vitest.config.ts).

aiTestsTakeTurns();

const lines: string[] = [];
const write = (...parts: unknown[]) => void lines.push(parts.map(String).join(' '));
const logger = { log: write, error: write, warn: write, debug: write, verbose: write };

const { create, client } = fakeClaude();
let test: TestApp;
let user: TestUser;

beforeAll(async () => void (test = await startApp({ anthropic: client, logger })));
afterAll(() => test.app.close());
beforeEach(async () => {
  create.mockReset();
  lines.length = 0;
  await test.prisma.aiCall.deleteMany();
  user = await test.createUser('Ana');
});

const extract = (text = 'kafa 3 KM', from = user) => from.post('/extract/text', { text });
const calls = () => test.prisma.aiCall.findMany({ orderBy: { id: 'asc' } });
const good = () => answer({ expenses: [said()] });
const invented = () => answer({ expenses: [said({ amountText: '9 KM', amount: '9' })] });

describe('"kafa 3 KM, gorivo 60"', () => {
  const both = () =>
    answer({
      expenses: [
        said(),
        said({ item: 'gorivo', amountText: '60', amount: '60', currency: 'not_said', category: 'transport' }),
      ],
    });

  it('becomes two suggestions, and nothing is saved', async () => {
    create.mockResolvedValueOnce(both());
    const { status, body } = await extract('kafa 3 KM, gorivo 60');
    expect(status).toBe(200);
    expect(body.expenses).toMatchObject([
      { item: 'kafa', amount: 300, currency: 'BAM', category: 'drinks', date: todayInSarajevo() },
      { item: 'gorivo', amount: 6000, currency: 'BAM', category: 'transport', date: todayInSarajevo() },
    ]);
    expect(await test.prisma.expense.count({ where: { createdById: user.id } })).toBe(0);
  });

  it('is sent without tools, a temperature, or anything about the user', async () => {
    create.mockResolvedValueOnce(both());
    await extract('kafa 3 KM, gorivo 60');
    const request = create.mock.calls[0]?.[0];
    expect(request).toMatchObject({
      model: 'claude-haiku-5-5',
      output_config: { effort: 'low', format: { type: 'json_schema' } },
      messages: [{ role: 'user', content: '<message>\nkafa 3 KM, gorivo 60\n</message>' }],
    });
    expect(Object.keys(request ?? {}).sort()).toEqual(['max_tokens', 'messages', 'model', 'output_config', 'system']);
    for (const secret of [user.id, user.name, user.privateSpaceId, '@example.com', todayInSarajevo()]) {
      expect(JSON.stringify(request)).not.toContain(secret);
    }
  });
});

it('works out the date in code', async () => {
  create.mockResolvedValueOnce(answer({ expenses: [said({ day: { said: 'yesterday' } })] }));
  expect((await extract('jučer kafa 3 KM')).body.expenses[0].date).toBe(addDays(todayInSarajevo(), -1));
});

it('a message without expenses gives an empty list', async () => {
  create.mockResolvedValueOnce(answer({ expenses: [] }));
  const { status, body } = await extract('danas nisam ništa kupio');
  expect([status, body]).toEqual([200, { expenses: [], received: [], unusedNumbers: [] }]);
});

describe('an answer that fails our checks', () => {
  it('goes back once with the problems, and the second answer is used', async () => {
    const first = invented();
    create.mockResolvedValueOnce(first).mockResolvedValueOnce(good());
    const { body } = await extract();
    expect(body.expenses).toMatchObject([{ amount: 300 }]);
    const messages = create.mock.calls[1]?.[0].messages;
    expect(messages).toHaveLength(3);
    expect(messages?.[1]).toEqual({ role: 'assistant', content: first.content }); // unchanged, with its thinking
    expect(messages?.[2]?.content).toContain('amountText is not in the message');
    expect((await calls()).map(({ result }) => result)).toEqual(['invalid', 'ok']);
  });

  it('is not replaced by a corrected answer that lost an expense, and unused numbers are reported', async () => {
    const wrong = said({ item: 'gorivo', amountText: '60', amount: '600', currency: 'not_said' });
    const bread = said({ item: 'hljeb', amountText: null, amount: null, currency: 'not_said' });
    create
      .mockResolvedValueOnce(answer({ expenses: [bread, wrong] }))
      .mockResolvedValueOnce(answer({ expenses: [{ ...wrong, amount: '60' }] }));
    const { body } = await extract('kupio sam hljeb, gorivo 60');
    expect(body.expenses).toMatchObject([
      { item: 'hljeb', amount: null, unconfirmed: false },
      { item: 'gorivo', amount: null, unconfirmed: true },
    ]);
    expect(body.unusedNumbers).toEqual(['60']);
  });

  it('is never tried a third time. An invented amount stays empty, and the other expenses are kept', async () => {
    const mixed = answer({ expenses: [said(), said({ item: 'sok', amountText: '9 KM', amount: '9' })] });
    create.mockResolvedValue(mixed);
    const { status, body } = await extract('kafa 3 KM i sok');
    expect(status).toBe(200);
    expect(body.expenses).toMatchObject([
      { item: 'kafa', amount: 300, unconfirmed: false },
      { item: 'sok', amount: null, unconfirmed: true },
    ]);
    expect(create).toHaveBeenCalledTimes(2);
  });

  it('the first answer is used when the correction fails, or there is no budget for it', async () => {
    const unconfirmed = [{ item: 'kafa', amount: null, unconfirmed: true }];
    create.mockResolvedValueOnce(invented()).mockResolvedValueOnce(answer('', { stopReason: 'refusal' }));
    expect((await extract()).body.expenses).toMatchObject(unconfirmed);
    create.mockResolvedValueOnce(invented()).mockResolvedValueOnce(answer('not JSON'));
    expect((await extract()).body.expenses).toMatchObject(unconfirmed);
    create.mockResolvedValueOnce(invented()); // the fifth and last call of the day
    expect((await extract()).body.expenses).toMatchObject(unconfirmed);
    expect(await calls()).toHaveLength(5);
  });

  it('an answer that is wrong as a whole twice opens the manual form', async () => {
    create.mockResolvedValue(answer('not JSON'));
    const { status, body } = await extract();
    expect([status, body]).toEqual([422, { error: 'ai_failed' }]);
    expect(create).toHaveBeenCalledTimes(2);
  });
});

describe('answers that are failures', () => {
  it.each(['refusal', 'max_tokens'] as const)('%s is not used and not repeated, even with valid content', async (stopReason) => {
    create.mockResolvedValue(answer({ expenses: [said()] }, { stopReason }));
    expect((await extract()).body).toEqual({ error: 'ai_failed' });
    expect(create).toHaveBeenCalledTimes(1);
    expect(await calls()).toMatchObject([{ result: stopReason, inputTokens: 2000 }]);
  });

  it('any other reason to stop, and an empty answer, are errors', async () => {
    create.mockResolvedValueOnce(answer({ expenses: [said()] }, { stopReason: 'pause_turn' }));
    create.mockResolvedValueOnce({ ...good(), content: [] });
    expect((await extract()).body).toEqual({ error: 'ai_failed' });
    expect((await extract()).body).toEqual({ error: 'ai_failed' });
    expect((await calls()).map(({ result }) => result)).toEqual(['error', 'error']);
  });
});

describe('when Claude cannot be reached', () => {
  const headers = new Headers({ 'request-id': 'req_123' });

  it('an error status costs nothing, and the log has the reason but not the message', async () => {
    const body = { error: { message: 'Tajna kafa' } };
    create.mockRejectedValueOnce(Anthropic.APIError.generate(401, body, 'Tajna kafa', headers));
    expect((await extract('Tajna kafa 3 KM')).body).toEqual({ error: 'ai_failed' });
    expect(await calls()).toMatchObject([{ result: 'error', costMicroUsd: 0 }]); // and not repeated
    expect(lines.join('\n')).toContain('status 401, request req_123');
    expect(lines.join('\n')).not.toContain('Tajna');
  });

  it('repeats a call once when Claude is busy, and counts both', async () => {
    const busy = () => Anthropic.APIError.generate(529, {}, 'busy', headers);
    create.mockRejectedValueOnce(busy()).mockResolvedValueOnce(good());
    expect((await extract()).status).toBe(200);
    expect((await calls()).map(({ result }) => result)).toEqual(['error', 'ok']);
    create.mockRejectedValue(busy());
    expect((await extract()).status).toBe(422);
    expect(await calls()).toHaveLength(4);
  });

  it('repeats a call once when the connection breaks', async () => {
    create.mockRejectedValueOnce(new Anthropic.APIConnectionError({ message: 'broken' })).mockResolvedValueOnce(good());
    expect((await extract()).status).toBe(200);
    expect(await calls()).toHaveLength(2);
  });

  it('never makes more than three calls for one message', async () => {
    create
      .mockRejectedValueOnce(Anthropic.APIError.generate(529, {}, 'busy', headers))
      .mockResolvedValueOnce(invented())
      .mockResolvedValue(invented());
    expect((await extract()).body.expenses).toMatchObject([{ amount: null, unconfirmed: true }]);
    expect(create).toHaveBeenCalledTimes(3);
    expect((await calls()).map(({ result }) => result)).toEqual(['error', 'invalid', 'invalid']);
  });

  it('the real client never repeats a call by itself, because that would not be counted', () => {
    expect(createAnthropic()).toMatchObject({ maxRetries: 0, logLevel: 'off' });
  });

  it('after a timeout the highest possible cost stays, because it may have been billed', async () => {
    create.mockRejectedValueOnce(new Anthropic.APIConnectionTimeoutError());
    expect((await extract()).body).toEqual({ error: 'ai_failed' });
    const [call] = await calls();
    expect(call?.result).toBe('error');
    expect(call?.costMicroUsd).toBeGreaterThan(4000); // 8000 output tokens alone
  });
});

describe('the log of calls', () => {
  it('has the tokens, cost and duration, but not what was written', async () => {
    create.mockResolvedValueOnce(good());
    await extract('Tajna kafa 3 KM');
    const [call] = await calls();
    // 2000 × $0.10 + 100 × $0.50 per million = $0.00025
    expect(call).toMatchObject({
      userId: user.id, feature: 'text', model: 'claude-haiku-5-5', result: 'ok',
      inputTokens: 2000, outputTokens: 100, costMicroUsd: 250,
    });
    expect(JSON.stringify([call, lines]).toLowerCase()).not.toContain('kafa');
  });
});

describe('limits', () => {
  it('a user gets 5 calls a day, also when many arrive at once. Others are not affected', async () => {
    create.mockImplementation(() => Promise.resolve(good()));
    const responses = await Promise.all(Array.from({ length: 12 }, () => extract()));
    const refused = responses.filter(({ status }) => status === 429);
    expect(refused).toHaveLength(7);
    expect(refused[0]?.body).toEqual({ error: 'ai_daily_limit' });
    expect(create).toHaveBeenCalledTimes(5);
    expect((await extract('kafa 3 KM', await test.createUser('Emir'))).status).toBe(200);
  });

  it('a new try after a bad answer counts too', async () => {
    create.mockResolvedValue(invented());
    for (const expected of [200, 200, 200, 429]) expect((await extract()).status).toBe(expected);
    expect(create).toHaveBeenCalledTimes(5);
  });

  it('starts again at midnight in Sarajevo', async () => {
    create.mockImplementation(() => Promise.resolve(good()));
    // 23:30 on 24 June in Sarajevo, then half past midnight.
    vi.useFakeTimers({ toFake: ['Date'], now: new Date('2026-06-24T21:30:00Z') });
    try {
      const createdAt = new Date();
      const row = { userId: user.id, feature: 'text' as const, model: 'x', createdAt };
      await test.prisma.aiCall.createMany({ data: Array(5).fill(row) });
      expect((await extract()).status).toBe(429);
      vi.setSystemTime('2026-06-24T22:30:00Z');
      expect((await extract()).status).toBe(200);
    } finally {
      vi.useRealTimers();
    }
  });

  it('the monthly limit turns AI off for everyone, and the manual form still works', async () => {
    await test.prisma.aiCall.create({ data: { feature: 'text', model: 'x', costMicroUsd: 999_000 } });
    const { status, body } = await extract();
    expect([status, body]).toEqual([503, { error: 'ai_unavailable' }]);
    expect(create).not.toHaveBeenCalled();
    await user.addExpense(user.privateSpaceId);
  });

  it('the cost still counts after the user deletes their account', async () => {
    create.mockResolvedValueOnce(good());
    await extract();
    await user.delete('/me', { deleteGroupExpenses: false });
    expect(await calls()).toMatchObject([{ userId: null, costMicroUsd: 250 }]);
  });
});

describe('input', () => {
  it.each([{}, { text: '' }, { text: '   ' }, { text: 5 }, { text: 'kafa 3', userId: 'x' }, { text: 'a'.repeat(20_001) }])(
    'refuses %j',
    async (body) => {
      expect((await user.post('/extract/text', body)).body).toEqual({ error: 'invalid_input' });
      expect(create).not.toHaveBeenCalled();
    },
  );

  it('says when the text is too long, instead of cutting it', async () => {
    const { status, body } = await extract('a'.repeat(201));
    expect([status, body]).toEqual([413, { error: 'text_too_long' }]);
    expect(await calls()).toEqual([]);
  });
});

it('without a key only AI is off', async () => {
  const withoutKey = await startApp({ anthropic: null });
  try {
    const ana = await withoutKey.createUser('Ana');
    expect((await ana.post('/extract/text', { text: 'kafa 3' })).body).toEqual({ error: 'ai_unavailable' });
    await ana.addExpense(ana.privateSpaceId);
  } finally {
    await withoutKey.app.close();
  }
});
