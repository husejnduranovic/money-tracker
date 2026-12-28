import { addDays, savingsSchema, startOfDayInSarajevo, todayInSarajevo, writtenAdviceSchema, type Savings } from '@money-tracker/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { aiTestsTakeTurns } from './setup/ai-turns.js';
import { startApp, type TestApp, type TestUser } from './setup/app.js';
import { answer, fakeClaude } from './setup/claude.js';
import { addCoffees } from './setup/coffees.js';

aiTestsTakeTurns();

const lines: string[] = [];
const keep = (...parts: unknown[]) => void lines.push(parts.map(String).join(' '));
const logger = { log: keep, error: keep, warn: keep, debug: keep, verbose: keep };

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
const savings = async (from = user, spaceId = user.privateSpaceId): Promise<Savings> => savingsSchema.parse((await from.get(`/spaces/${spaceId}/savings`)).body);
const setGoal = (goal: number | null, spaceId = user.privateSpaceId, from = user) => from.patch(`/spaces/${spaceId}`, { savingsGoal: goal });
const write = (from = user, spaceId = user.privateSpaceId) => from.post(`/spaces/${spaceId}/advice`, {});
const calls = () => test.prisma.aiCall.findMany({ orderBy: { id: 'asc' } });
/** As if everything until now had happened this many days ago. */
async function daysPass(days: number) {
  const createdAt = new Date(startOfDayInSarajevo(addDays(today, -days)).getTime() + 12 * 3_600_000);
  await test.prisma.advice.updateMany({ data: { createdAt } });
  await test.prisma.aiCall.updateMany({ data: { createdAt } });
}

/** Good advice about the coffees, which cost 80 KM. Going from 9 to 6 times a week saves 80 × 3 ÷ 9 = 26,66 KM, the first step over the goal of 20 KM. */
const words = (change: object = {}) => ({
  noticed: { id: '1', text: 'Najviše se ističe kafa. Na nju {IDE}, uz {PUTA}.' },
  start: { id: '1', text: 'Spusti kafu {SMANJI} i {USTEDIS}. Nekad je skuhaj kod kuće.' },
  why: 'To je dovoljno za cilj {CILJ}.',
  ...change,
});
/** What our code makes of them. */
const SHOWN = {
  noticed: 'Najviše se ističe kafa. Na nju ide 80,00 KM mjesečno, uz 9 puta sedmično.',
  start: 'Spusti kafu sa 9 na 6 puta sedmično i uštediš 26,66 KM mjesečno. Nekad je skuhaj kod kuće.',
  why: 'To je dovoljno za cilj od 20,00 KM mjesečno.',
};
const BAD = words({ why: 'Tako ostaje 27 KM mjesečno.' });

describe('"Naš savjet"', () => {
  beforeEach(async () => {
    await fill();
    await setGoal(2000);
  });

  it('sends only the calculated numbers and the names of the suggestions', async () => {
    expect(await savings()).toMatchObject({ advice: null, canWrite: true });
    create.mockResolvedValueOnce(answer(words()));
    const { status, body } = await write();
    expect(status).toBe(200);
    expect(writtenAdviceSchema.parse(body)).toEqual(body);
    const advice = { noticed: { id: 'kaf sa emirom', text: SHOWN.noticed }, start: { id: 'kaf sa emirom', less: 3, text: SHOWN.start }, why: SHOWN.why, writtenOn: today };
    expect(body).toEqual({ advice });
    expect(await savings()).toMatchObject({ advice, canWrite: false });

    const request = create.mock.calls[0]![0];
    expect(Object.keys(request).sort()).toEqual(['max_tokens', 'messages', 'model', 'output_config', 'system']);
    const [message] = request.messages;
    expect(JSON.parse((message!.content as string).replace(/<\/?facts>/g, ''))).toEqual({
      goal: { CILJ: 'od 20,00 KM mjesečno' },
      suggestions: [
        { id: '1', kind: 'habit', what: 'Kafa sa Emirom', withoutOthers: false, stops: false, reachesGoal: true, noticed: { IDE: 'ide 80,00 KM mjesečno', PUTA: '9 puta sedmično' }, start: { SMANJI: 'sa 9 na 6 puta sedmično', USTEDIS: 'uštediš 26,66 KM mjesečno' } },
        { id: '2', kind: 'subscription', what: 'Netflix', withoutOthers: false, stops: false, reachesGoal: false, noticed: { IDE: 'ide 19,54 KM mjesečno' }, start: { USTEDIS: 'uštediš 19,54 KM mjesečno' } },
      ],
    });
    for (const secret of [user.id, user.name, user.privateSpaceId, '@example.com', today, 'ijek', '120']) expect(message!.content).not.toContain(secret);
    expect(await calls()).toMatchObject([{ userId: user.id, feature: 'advice', result: 'ok', inputTokens: 2000, outputTokens: 100, costMicroUsd: 250 }]);
  });

  it('is written at most once a week, also when the page is opened every day', async () => {
    create.mockResolvedValue(answer(words()));
    expect((await write()).status).toBe(200);
    for (const days of [0, 1, 6]) {
      await daysPass(days);
      expect(await savings()).toMatchObject({ canWrite: false, advice: { why: SHOWN.why } });
      expect((await write()).body.advice.why).toBe(SHOWN.why);
    }
    expect(create).toHaveBeenCalledTimes(1);
    await daysPass(7);
    expect(await savings()).toMatchObject({ canWrite: true, advice: null });
    expect((await write()).status).toBe(200);
    expect(create).toHaveBeenCalledTimes(2);
    expect(await savings()).toMatchObject({ canWrite: false });
  });

  it('is never asked for by only looking at the page', async () => {
    await savings();
    await savings();
    expect(create).not.toHaveBeenCalled();
  });

  it('is hidden when it contradicts the page, and that is not a way to a second one', async () => {
    create.mockResolvedValue(answer(words()));
    await write();
    await setGoal(2500);
    expect(await savings()).toMatchObject({ advice: null, canWrite: false });
    expect((await write()).body).toEqual({ advice: null });
    await setGoal(2000);
    expect((await savings()).advice).not.toBeNull();
    // A small change of the amount is fine: the text says on which day it was written.
    const one = await test.prisma.expense.findFirstOrThrow({ where: { spaceId: user.privateSpaceId, item: 'kafa sa Emirom' } });
    await test.prisma.expense.update({ where: { id: one.id }, data: { amount: 250 } });
    expect((await savings()).advice).not.toBeNull();
    // A large one isn't: the text would say 80 KM and the row under it 129,50 KM. The coffee is as often as before.
    await test.prisma.expense.update({ where: { id: one.id }, data: { amount: 5150 } });
    expect(await savings()).toMatchObject({ advice: null, canWrite: false });
    await test.prisma.expense.update({ where: { id: one.id }, data: { amount: 250 } });
    expect((await savings()).advice).not.toBeNull();
    // Without the coffees there is nothing left that it speaks about.
    await test.prisma.expense.deleteMany({ where: { spaceId: user.privateSpaceId, item: 'kafa sa Emirom' } });
    await fill();
    await test.prisma.expense.updateMany({ where: { spaceId: user.privateSpaceId, category: 'drinks' }, data: { item: 'burek' } });
    expect(await savings()).toMatchObject({ advice: null, canWrite: false });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('is written only once when two people open the page at the same moment', async () => {
    const emir = await test.createUser('Emir');
    const group = await test.createGroupWith(user, emir);
    await fill(group);
    await setGoal(2000, group);
    create.mockImplementation(async () => {
      await new Promise((resolve) => setTimeout(resolve, 100));
      return answer(words());
    });
    const answers = await Promise.all([write(user, group), write(emir, group), write(user, group)]);
    expect(answers.map(({ status }) => status)).toEqual([200, 200, 200]);
    expect(answers.filter(({ body }) => body.advice !== null)).toHaveLength(1);
    expect(create).toHaveBeenCalledTimes(1);
    expect((await savings(emir, group)).advice).not.toBeNull(); // every member sees it
    expect(await savings()).toMatchObject({ advice: null, canWrite: true }); // the private space has its own
  });

  it('gets a refused answer back once, with what was wrong', async () => {
    create.mockResolvedValueOnce(answer(BAD)).mockResolvedValueOnce(answer(words()));
    expect((await write()).status).toBe(200);
    const { messages } = create.mock.calls[1]![0];
    expect(messages.map(({ role }) => role)).toEqual(['user', 'assistant', 'user']);
    expect(messages[2]!.content).toContain('why has a number');
    expect((await calls()).map(({ result }) => result)).toEqual(['invalid', 'ok']);
  });

  it('is not shown after two bad answers, and is tried again only the next day', async () => {
    create.mockResolvedValue(answer(BAD));
    expect((await write()).body).toEqual({ error: 'ai_failed' });
    expect((await calls()).map(({ result }) => result)).toEqual(['invalid', 'invalid']);
    expect(await savings()).toMatchObject({ advice: null, canWrite: false });
    expect((await write()).body).toEqual({ advice: null });
    expect(create).toHaveBeenCalledTimes(2);
    await daysPass(1);
    expect((await savings()).canWrite).toBe(true);
  });

  it('counts apart from reading text, and stops at the monthly limit for the whole app', async () => {
    await test.prisma.aiCall.create({ data: { feature: 'text', model: 'x', costMicroUsd: 999_999, result: 'ok' } });
    expect((await write()).body).toEqual({ error: 'ai_unavailable' });
    expect(create).not.toHaveBeenCalled();
  });

  it('has a limit for a day, for someone with many groups', async () => {
    await test.prisma.aiCall.createMany({ data: Array.from({ length: 4 }, () => ({ userId: user.id, feature: 'advice' as const, model: 'x', result: 'ok' as const })) });
    expect((await write()).body).toEqual({ error: 'ai_daily_limit' });
    expect(create).not.toHaveBeenCalled();
  });

  it.each(['max_tokens', 'refusal'] as const)('is not shown after "%s"', async (stopReason) => {
    create.mockResolvedValueOnce(answer(words(), { stopReason }));
    expect((await write()).body).toEqual({ error: 'ai_failed' });
    expect(await calls()).toMatchObject([{ result: stopReason }]);
    expect((await savings()).advice).toBeNull();
  });

  it('is not shown when the model could not keep to the shape', async () => {
    create.mockResolvedValueOnce(answer(words(), { stopReason: 'schema_enforcement_failed' }));
    expect((await write()).body).toEqual({ error: 'ai_failed' });
    expect(await calls()).toMatchObject([{ result: 'error' }]);
  });

  it('logs a failed call without any names', async () => {
    create.mockRejectedValueOnce(new Error('kafa sa Emirom'));
    expect((await write()).body).toEqual({ error: 'ai_failed' });
    expect(lines.join('\n')).not.toContain('Emirom');
    expect(await calls()).toMatchObject([{ result: 'error' }]);
  });

  it('works without a goal, and asks nothing when there is nothing to suggest', async () => {
    await setGoal(null);
    create.mockResolvedValueOnce(answer(words({ start: { id: '1', text: 'Kafu nekad skuhaj kod kuće.' }, why: 'Mala promjena se ovdje brzo vidi.' })));
    expect((await write()).body.advice.start.less).toBe(4); // our usual suggestion
    const emir = await test.createUser('Emir');
    expect(await savings(emir, emir.privateSpaceId)).toMatchObject({ canWrite: false });
    expect((await write(emir, emir.privateSpaceId)).body).toEqual({ advice: null });
    expect(create).toHaveBeenCalledTimes(1);
  });

  it('is deleted together with the expenses of someone who deletes the account, also while it is being written', async () => {
    const emir = await test.createUser('Emir');
    const group = await test.createGroupWith(user, emir);
    await fill(group, emir);
    await setGoal(2000, group);
    create.mockImplementationOnce(async () => {
      expect((await emir.delete('/me', { deleteGroupExpenses: true })).status).toBe(204);
      return answer(words());
    });
    expect((await write(user, group)).body).toEqual({ advice: null });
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
    expect((await write(emir, group)).body).toEqual({ error: 'not_found' });
    expect((await savings(user, group)).advice).toBeNull();
  });
});
