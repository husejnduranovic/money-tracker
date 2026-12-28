import { addDays, addMonths, categorySchema, cutCode, daysInMonth, detailsSchema, monthOf, startOfWeek, todayInSarajevo, type CategoryMonth, type Details, type ReadySavings, type Savings, type Summary } from '@money-tracker/shared';
import { afterAll, beforeAll, beforeEach, describe, expect, it } from 'vitest';
import { expenseInput, startApp, type TestApp, type TestUser } from './setup/app.js';
import { addCoffees } from './setup/coffees.js';

// Every number that can be tapped must show exactly the expenses it is made of, and only to members of its space.

let test: TestApp;
let ana: TestUser;
let emir: TestUser;
let group: string;
const today = todayInSarajevo();

beforeAll(async () => void (test = await startApp()));
afterAll(() => test.app.close());
beforeEach(async () => {
  [ana, emir] = (await Promise.all([test.createUser('Ana'), test.createUser('Emir')])) as [TestUser, TestUser];
  group = await test.createGroupWith(ana, emir);
});

async function details(user: TestUser, space: string, query: string): Promise<Details> {
  const { status, body } = await user.get(`/spaces/${space}/${query}`);
  expect(status).toBe(200);
  expect(detailsSchema.parse(body)).toEqual(body);
  const found = body as Details;
  expect(found.expenses.reduce((sum, { amount }) => sum + amount, 0)).toBe(found.total);
  expect(found.expenses.every(({ spaceId }) => spaceId === space)).toBe(true);
  return found;
}
const range = (user: TestUser, space: string, from: string, until: string, category?: string) => details(user, space, `details?from=${from}&until=${until}${category ? `&category=${category}` : ''}`);

/** Taps every number of Početna, Troškovi and every category, and adds up what opens. */
async function tapEverything(user: TestUser, space: string, month = monthOf(today)) {
  const until = month === monthOf(today) ? today : `${month}-${daysInMonth(month)}`;
  const { body } = await user.get(`/spaces/${space}/summary?month=${month}`);
  const { selected, ...numbers } = body as Summary;
  expect((await range(user, space, today, today)).total).toBe(numbers.today);
  expect((await range(user, space, startOfWeek(today), today)).total).toBe(numbers.week);
  const whole = await range(user, space, `${month}-01`, until);
  expect([whole.total, whole.expenses.length]).toEqual([selected.total, selected.count]);
  expect(whole.expenses.slice(0, 3)).toEqual(selected.largest);
  if (selected.before) expect((await range(user, space, `${addMonths(month, -1)}-01`, selected.before.until)).total).toBe(selected.before.amount);
  const days = await Promise.all(selected.days.map((_, index) => range(user, space, addDays(`${month}-01`, index), addDays(`${month}-01`, index))));
  expect(days.map(({ total }) => total)).toEqual(selected.days.map((amount, index) => amount + selected.fixedDays[index]!));
  expect((await range(user, space, today, today)).usual).toEqual(numbers.comparedToday);
  await Promise.all(categorySchema.options.map(async (category) => {
    const page = (await user.get(`/spaces/${space}/categories/${category}?month=${month}`)).body as CategoryMonth;
    const own = await range(user, space, `${month}-01`, until, category);
    expect([own.total, own.expenses.length]).toEqual([page.total, page.expenses.length]);
    expect(own.total).toBe(selected.categories.find((one) => one.category === category)?.amount ?? 0);
  }));
  return whole;
}

describe('the expenses behind a number', () => {
  it('add up to it, also in euros, in a group, and after a change and a delete', async () => {
    const first = `${monthOf(today)}-01`;
    const euros = await ana.addExpense(group, { item: 'Knjiga', amount: 999, currency: 'EUR', category: 'shopping', date: today });
    const coffee = await emir.addExpense(group, { item: 'Kafa', amount: 250, category: 'drinks', date: today });
    const rent = await ana.addExpense(group, { item: 'Kirija', amount: 60_000, category: 'bills', date: first });
    await emir.addExpense(group, { item: 'Prošli mjesec', amount: 777, date: addDays(first, -1) });
    await ana.addExpense(ana.privateSpaceId, { item: 'Tajna', amount: 5000, date: today });

    expect((await tapEverything(emir, group)).expenses.map(({ item, amount, canEdit }) => [item, amount, canEdit])).toEqual([['Kirija', 60_000, false], ['Knjiga', 1954, false], ['Kafa', 250, true]]);
    expect((await tapEverything(ana, ana.privateSpaceId)).expenses.map(({ item }) => item)).toEqual(['Tajna']);

    // An earlier month, whole.
    const earlier = monthOf(addDays(first, -1));
    await ana.addExpense(group, { item: 'Prvi dan', amount: 1201, currency: 'EUR', category: 'food', date: `${earlier}-01` });
    expect((await tapEverything(emir, group, earlier)).expenses.map(({ amount }) => amount)).toEqual([2349, 777]);

    // From euros to KM, to another category, and one is gone.
    expect((await ana.patch(`/expenses/${euros.id}`, expenseInput({ item: 'Knjiga', amount: 1201, currency: 'EUR', category: 'entertainment', date: first }))).status).toBe(200);
    expect((await emir.delete(`/expenses/${coffee.id}`)).status).toBe(204);
    expect((await tapEverything(ana, group)).expenses.map(({ amount }) => amount)).toEqual([60_000, 2349]);
    expect((await ana.delete(`/expenses/${rent.id}`)).status).toBe(204);
    expect((await tapEverything(emir, group)).total).toBe(2349);
    // Hundreds of requests, so it needs longer on a busy computer.
  }, 20_000);

  it('come with a usual day only for a single day', async () => {
    for (const back of [1, 2, 3, 4, 5]) await ana.addExpense(group, { item: 'Pijaca', amount: back * 1000, date: addDays(today, -back) });
    await ana.addExpense(group, { item: 'Stanarina', amount: 50_000, category: 'other', date: today });
    await emir.addExpense(group, { item: 'Pijaca', amount: 5800, date: today });
    expect(await range(ana, group, today, today)).toMatchObject({ total: 55_800, usual: { day: 5800, usual: 3000, without: true } });
    expect((await range(ana, group, addDays(today, -1), today)).usual).toBeNull();
  });

  it('refuse a wrong range', async () => {
    for (const query of ['', 'from=2026-01-01', 'from=2026-02-01&until=2026-01-01', 'from=2025-01-01&until=2026-01-01', 'from=2026-02-30&until=2026-03-01', 'from=2026-01-01&until=2026-01-02&category=x', 'from=2026-01-01&until=2026-01-02&space=x'])
      expect((await ana.get(`/spaces/${group}/details?${query}`)).status).toBe(400);
  });
});

describe('the expenses behind a suggested cut', () => {
  it('add up to it, and stay in their space', async () => {
    await addCoffees(test.prisma, group, ana.id);
    await addCoffees(test.prisma, ana.privateSpaceId, ana.id);
    const { facts } = (await emir.get(`/spaces/${group}/savings`)).body as Savings & { facts: ReadySavings };
    expect(facts.cuts.length).toBeGreaterThan(1);
    for (const cut of facts.cuts) expect((await details(emir, group, `savings/cut?id=${cutCode(cut.id)}`)).total).toBe(cut.amount);

    // One coffee less changes both in the same way.
    const COFFEE = `savings/cut?id=${cutCode('kaf sa emirom')}`;
    const [coffee] = (await details(ana, group, COFFEE)).expenses;
    await ana.delete(`/expenses/${coffee!.id}`);
    const after = (await ana.get(`/spaces/${group}/savings`)).body as Savings & { facts: ReadySavings };
    expect((await details(ana, group, COFFEE)).total).toBe(after.facts.cuts.find(({ id }) => id === 'kaf sa emirom')!.amount);
  });

  it('are not found for a cut that does not exist, or when someone is not a member', async () => {
    await addCoffees(test.prisma, ana.privateSpaceId, ana.id);
    const netflix = `/spaces/${ana.privateSpaceId}/savings/cut?id=${cutCode('netflix')}`;
    expect((await ana.get(netflix)).status).toBe(200);
    // Never by its name: words that someone typed don't belong into an address.
    expect((await ana.get(`/spaces/${ana.privateSpaceId}/savings/cut?id=kaf%20sa%20emirom`)).status).toBe(400);
    expect((await ana.get(`/spaces/${ana.privateSpaceId}/savings/cut?id=x`)).body).toEqual({ error: 'not_found' });
    expect((await emir.get(netflix)).body).toEqual({ error: 'not_found' });
    expect((await emir.get(`/spaces/${ana.privateSpaceId}/details?from=${today}&until=${today}`)).body).toEqual({ error: 'not_found' });
    expect((await ana.get(`/spaces/${ana.privateSpaceId}/savings/cut`)).status).toBe(400);
  });
});
