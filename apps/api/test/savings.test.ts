import { applyChoices, formatKm, planFor, savingsSchema, type ReadySavings, type Savings } from '@money-tracker/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { hasOnlyNumbers, planForModel, problemWith } from '../src/ai/advice.js';
import { startApp, type TestApp, type TestUser } from './setup/app.js';
import { addCoffees } from './setup/coffees.js';

let test: TestApp;
let user: TestUser;

beforeAll(async () => void (test = await startApp()));
afterAll(() => test.app.close());
beforeEach(async () => void (user = await test.createUser('Ana')));

const fill = (spaceId = user.privateSpaceId, owner = user) => addCoffees(test.prisma, spaceId, owner.id);
const savings = async (from = user, spaceId = user.privateSpaceId) => {
  const { status, body } = await from.get(`/spaces/${spaceId}/savings`);
  expect(status).toBe(200);
  expect(savingsSchema.parse(body)).toEqual(body);
  return body as Savings & { facts: ReadySavings };
};
const setGoal = (goal: number | null, spaceId = user.privateSpaceId, from = user) => from.patch(`/spaces/${spaceId}`, { savingsGoal: goal });

describe('the facts', () => {
  it('start with what is missing, and an own goal', async () => {
    expect(await savings()).toEqual({ goal: null, facts: { status: 'not_enough', days: 0, expenses: 0 }, advice: null });
    expect((await setGoal(15_000)).status).toBe(200);
    expect((await savings()).goal).toBe(15_000);
    for (const goal of [0, -1, 1.5, '100']) expect((await setGoal(goal as number)).status).toBe(400);
    await setGoal(null);
    expect((await savings()).goal).toBeNull();
  });

  it('come from the expenses of this space only, without health', async () => {
    await fill();
    const other = await test.createUser('Emir');
    await fill(other.privateSpaceId, other);
    const { facts } = await savings();
    expect(facts.cuts).toMatchObject([
      { id: 'kaf sa emirom', kind: 'habit', name: 'Kafa sa Emirom', amount: 8000, times: 9 },
      { id: 'netflix', kind: 'subscription', amount: 1954 },
    ]);
    expect(facts.total).toBe(8000 + 1954 + 12_000);
  });

  it('make the budget for today smaller', async () => {
    await user.patch(`/spaces/${user.privateSpaceId}`, { monthlyBudget: 100_000 });
    const limit = async () => (await user.get(`/spaces/${user.privateSpaceId}/summary`)).body.budget.goal as number;
    expect(await limit()).toBe(0);
    await setGoal(15_000);
    expect(await limit()).toBe(15_000);
  });

  it('are for every member of a group, but only its owner sets the goal', async () => {
    const emir = await test.createUser('Emir');
    const group = await test.createGroupWith(user, emir);
    await fill(group);
    expect((await setGoal(2000, group, emir)).body).toEqual({ error: 'not_allowed' });
    expect((await setGoal(2000, group)).status).toBe(200);
    expect(await savings(emir, group)).toMatchObject({ goal: 2000, facts: { status: 'ready' } });
    expect((await savings()).facts.status).toBe('not_enough'); // the private space knows nothing about it
  });
});

describe('the check of the words', () => {
  const AMOUNTS = ['26,66 KM', '150,00 KM', '1.030,40 KM'];
  it.each([
    'Ostaje ti 26,66 KM mjesečno.',
    'Cilj je 150 KM, ili 150,00 KM.',
    'Bez toga ostaje 1.030,40 KM.',
    'Sa 9 na 6 puta sedmično.',
    'Umjesto devet, šest puta sedmično.',
    'Jedna kafa manje. Šta ti treba, to ostaje. Par puta skuhaj kod kuće.',
  ])('accepts: %s', (text) => expect(hasOnlyNumbers(text, AMOUNTS, [9, 6])).toBe(true));

  it.each([
    'Ostaje ti 26,67 KM.',
    'Ostaje ti 27 KM.',
    'Ostaje ti oko 26 KM.',
    'Ostaje ti 26,66.',
    'Ostaje ti 26,66 KM sedmično.',
    'Ostaje ti 26,66 KM dnevno.',
    'Godišnje je to mnogo.',
    'Za 12 mjeseci ostaje više.',
    'Kafa je 9 KM.',
    'Sa 9 na 5 puta.',
    'Pet puta sedmično.',
    'Dvadeset maraka manje.',
    'Dvije marke manje.',
    'Upola manje kafe.',
    'To je 30% manje.',
    'To je trideset posto manje.',
    'To je 13,63 €.',
    'To je 26,66 eura.',
    'Pogledaj https://primjer.ba',
    'To si odlučio/la sam.',
    'Kupuj jednom sedmično.',
    'Шест пута.',
  ])('refuses: %s', (text) => expect(hasOnlyNumbers(text, AMOUNTS, [9, 6])).toBe(false));

  it('needs every step once, in order, with its own amount only', async () => {
    await fill();
    const { cuts } = (await savings()).facts;
    const plan = applyChoices(cuts, planFor(cuts, 1_000_000));
    const model = planForModel(plan.cuts, plan.total, 100_000);
    const [coffee, netflix] = model.cuts;
    const good = {
      intro: 'Cilj od 1.000,00 KM je velik.',
      steps: [
        { id: '1', text: `Kafa: 9 pa ${coffee!.timesThen} puta, ${coffee!.saves}.` },
        { id: '2', text: `Bez pretplate ostaje ${netflix!.saves}.` },
      ],
      closing: `Plan donosi ${formatKm(plan.total)}, a nedostaje ${model.missing}.`,
    };
    expect(problemWith(good, model)).toBeNull();
    expect(problemWith({ ...good, steps: good.steps.toReversed() }, model)).toBe('steps');
    expect(problemWith({ ...good, steps: good.steps.slice(1) }, model)).toBe('steps');
    expect(problemWith({ ...good, steps: [good.steps[0]!, { id: '2', text: `Ostaje ${coffee!.saves}.` }] }, model)).toBe('number in a step');
    expect(problemWith({ ...good, intro: good.closing }, model)).toBe('number in intro');
    expect(problemWith({ ...good, closing: 'Štedi i na lijekovima.' }, model)).toBe('subject');
    expect(problemWith({ ...good, closing: ' ' }, model)).toBe('length');
  });
});
