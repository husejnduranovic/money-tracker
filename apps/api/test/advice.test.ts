import { adviceSchema, todayInSarajevo, type Choice, type Savings } from '@money-tracker/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { aiTestsTakeTurns } from './setup/ai-turns.js';
import { startApp, type TestApp, type TestUser } from './setup/app.js';
import { answer, fakeClaude } from './setup/claude.js';
import { addCoffees } from './setup/coffees.js';

aiTestsTakeTurns();

const lines: string[] = [];
const write = (...parts: unknown[]) => void lines.push(parts.map(String).join(' '));
const logger = { log: write, error: write, warn: write, debug: write, verbose: write };

const { create, client } = fakeClaude();
const today = todayInSarajevo();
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

const fill = (spaceId = user.privateSpaceId, owner = user) => addCoffees(test.prisma, spaceId, owner.id);
const savings = async (from = user, spaceId = user.privateSpaceId) => (await from.get(`/spaces/${spaceId}/savings`)).body as Savings;
const setGoal = (goal: number | null, spaceId = user.privateSpaceId, from = user) => from.patch(`/spaces/${spaceId}`, { savingsGoal: goal });
const explain = (choices: Choice[], from = user, spaceId = user.privateSpaceId) => from.post(`/spaces/${spaceId}/advice`, { choices });
const calls = () => test.prisma.aiCall.findMany({ orderBy: { id: 'asc' } });

/** A good explanation of the coffees going from 9 to 6 times a week. 80 KM × 3 ÷ 9 = 26,66 KM. */
const COFFEE: Choice[] = [{ id: 'kaf sa emirom', less: 3 }];
const words = (change: object = {}) => ({
  intro: 'Tvoj cilj od 20 KM mjesečno je blizu.',
  steps: [{ id: '1', text: 'Kafu piješ 9 puta sedmično. Ako siđeš na 6, ostaje ti 26,66 KM mjesečno.' }],
  closing: 'Tako mjesečno ostaje 26,66 KM.',
  ...change,
});

describe('"Objasni mi plan"', () => {
  beforeEach(async () => {
    await fill();
    await setGoal(2000);
  });

  it('sends only the calculated numbers and the chosen names', async () => {
    create.mockResolvedValueOnce(answer(words()));
    const { status, body } = await explain(COFFEE);
    expect(status).toBe(200);
    expect(adviceSchema.parse(body)).toEqual(body);
    expect(body).toEqual({ ...words({ steps: [{ id: 'kaf sa emirom', text: words().steps[0]!.text }] }), goal: 2000, choices: COFFEE });

    const request = create.mock.calls[0]![0];
    expect(Object.keys(request).sort()).toEqual(['max_tokens', 'messages', 'model', 'output_config', 'system']);
    const [message] = request.messages;
    expect(JSON.parse((message!.content as string).replace(/<\/?plan>/g, ''))).toEqual({
      goal: '20,00 KM',
      total: '26,66 KM',
      reachesGoal: true,
      missing: null,
      cuts: [{ id: '1', kind: 'habit', what: 'Kafa sa Emirom', withoutOthers: false, timesNow: 9, timesThen: 6, saves: '26,66 KM' }],
    });
    for (const secret of [user.id, user.name, user.privateSpaceId, '@example.com', today, 'ijek', '120']) expect(message!.content).not.toContain(secret);
    expect(await calls()).toMatchObject([{ userId: user.id, feature: 'advice', result: 'ok', inputTokens: 2000, outputTokens: 100, costMicroUsd: 250 }]);
  });

  it('is kept until a fact or the goal changes, and is not paid twice', async () => {
    create.mockResolvedValueOnce(answer(words()));
    const first = (await explain(COFFEE)).body;
    expect((await savings()).advice).toEqual(first);
    expect((await explain(COFFEE)).body).toEqual(first);
    expect(create).toHaveBeenCalledTimes(1);

    await setGoal(2500);
    expect((await savings()).advice).toBeNull();
    await setGoal(2000);
    expect((await savings()).advice).toEqual(first);
    await user.addExpense(user.privateSpaceId, { amount: 100 });
    expect((await savings()).advice).toBeNull();
  });

  it('is written at most once a day', async () => {
    create.mockResolvedValue(answer(words()));
    expect((await explain(COFFEE)).status).toBe(200);
    expect((await explain([{ ...COFFEE[0]!, less: 4 }])).body).toEqual({ error: 'ai_daily_limit' });
    expect(create).toHaveBeenCalledTimes(1);
    expect((await savings()).advice).not.toBeNull(); // the first one stays

    await test.prisma.aiCall.updateMany({ data: { createdAt: new Date(Date.now() - 25 * 3_600_000) } });
    expect((await explain([{ ...COFFEE[0]!, less: 4 }])).body).toEqual({ error: 'ai_failed' }); // asked again, but these words don't fit the new plan
    expect(create).toHaveBeenCalledTimes(3);
  });

  it('is written only once when two requests come together', async () => {
    create.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      return answer(words());
    });
    const answers = await Promise.all([explain(COFFEE), explain(COFFEE)]);
    expect(answers.map(({ status }) => status).sort()).toEqual([200, 429]);
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('gets a refused answer back once, with what was wrong', async () => {
    create.mockResolvedValueOnce(answer(words({ closing: 'Tako ostaje 27 KM.' }))).mockResolvedValueOnce(answer(words()));
    expect((await explain(COFFEE)).status).toBe(200);
    const { messages } = create.mock.calls[1]![0];
    expect(messages.map(({ role }) => role)).toEqual(['user', 'assistant', 'user']);
    expect(messages[2]!.content).toContain('closing has a number');
    expect((await calls()).map(({ result }) => result)).toEqual(['invalid', 'ok']);
    expect((await explain([{ ...COFFEE[0]!, less: 4 }])).body).toEqual({ error: 'ai_daily_limit' });
  });

  it('can be tried again after a bad answer, but at most twice a day', async () => {
    create.mockResolvedValue(answer(words({ closing: 'Tako ostaje 27 KM.' })));
    for (let count = 0; count < 2; count++) expect((await explain(COFFEE)).body).toEqual({ error: 'ai_failed' });
    expect((await explain(COFFEE)).body).toEqual({ error: 'ai_daily_limit' });
    expect(create).toHaveBeenCalledTimes(4);
    expect((await savings()).advice).toBeNull();
    expect((await calls()).map(({ result }) => result)).toEqual(['invalid', 'invalid', 'invalid', 'invalid']);
  });

  it('counts apart from reading text, and stops at the monthly limit for the whole app', async () => {
    await test.prisma.aiCall.create({ data: { feature: 'text', model: 'x', costMicroUsd: 999_999, result: 'ok' } });
    expect((await explain(COFFEE)).body).toEqual({ error: 'ai_unavailable' });
    expect(create).not.toHaveBeenCalled();
  });

  it.each(['max_tokens', 'refusal'] as const)('is not shown after "%s"', async (stopReason) => {
    create.mockResolvedValueOnce(answer(words(), { stopReason }));
    expect((await explain(COFFEE)).body).toEqual({ error: 'ai_failed' });
    expect(await calls()).toMatchObject([{ result: stopReason }]);
  });

  it('logs a failed call without any names', async () => {
    create.mockRejectedValueOnce(new Error('kafa sa Emirom'));
    expect((await explain(COFFEE)).body).toEqual({ error: 'ai_failed' });
    expect(lines.join('\n')).not.toContain('Emirom');
    expect(await calls()).toMatchObject([{ result: 'error' }]);
  });

  it('needs a goal and at least one cut, and takes no amounts from the browser', async () => {
    expect((await explain([])).body).toEqual({ error: 'invalid_input' });
    expect((await explain([{ id: 'lijekov', less: 5 }])).body).toEqual({ error: 'invalid_input' });
    expect((await user.post(`/spaces/${user.privateSpaceId}/advice`, { choices: COFFEE, total: 9 })).status).toBe(400);
    expect((await user.post(`/spaces/${user.privateSpaceId}/advice`, { choices: [{ ...COFFEE[0], saving: 9 }] })).status).toBe(400);
    await setGoal(null);
    expect((await explain(COFFEE)).body).toEqual({ error: 'invalid_input' });
    expect(create).not.toHaveBeenCalled();
  });

  it('is deleted together with the expenses of someone who deletes the account', async () => {
    const emir = await test.createUser('Emir');
    const group = await test.createGroupWith(user, emir);
    await fill(group, emir);
    await setGoal(2000, group);
    create.mockResolvedValueOnce(answer(words()));
    expect((await explain(COFFEE, user, group)).status).toBe(200);
    expect(await test.prisma.advice.count({ where: { spaceId: group } })).toBe(1);
    expect((await emir.delete('/me', { deleteGroupExpenses: true })).status).toBe(204);
    expect(await test.prisma.advice.count({ where: { spaceId: group } })).toBe(0);
  });

  it('is not saved for someone who left the group in the meantime', async () => {
    const emir = await test.createUser('Emir');
    const group = await test.createGroupWith(user, emir);
    await fill(group);
    await setGoal(2000, group);
    create.mockImplementationOnce(async () => {
      await emir.post(`/spaces/${group}/leave`, {});
      return answer(words());
    });
    expect((await explain(COFFEE, emir, group)).body).toEqual({ error: 'not_found' });
    expect((await savings(user, group)).advice).toBeNull();
  });
});
