import { randomUUID } from 'node:crypto';
import { addDays, categoryMonthSchema, summarySchema, type Summary } from '@money-tracker/shared';
import { afterAll, afterEach, beforeAll, beforeEach, describe, expect, it, vi } from 'vitest';
import { expenseInput, startApp, type TestApp, type TestUser } from './setup/app.js';

let test: TestApp;
let user: TestUser;
let space: string;

beforeAll(async () => void (test = await startApp()));
afterAll(() => test.app.close());
beforeEach(async () => {
  user = await test.createUser('Ana');
  space = user.privateSpaceId;
});

const save = (rows: object[], saveKey: string = randomUUID(), spaceId = space) =>
  user.post(`/spaces/${spaceId}/expenses`, { saveKey, openedBy: user.id, rows });
const stored = () => test.prisma.expense.findMany({ where: { spaceId: space }, orderBy: { rowNo: 'asc' } });

describe('saving', () => {
  it('stores KM as entered', async () => {
    const response = await save([expenseInput({ item: 'Gorivo', category: 'transport', amount: 6000 })]);
    expect(response.status).toBe(201);
    expect(await stored()).toMatchObject([
      { item: 'Gorivo', amount: 6000, originalAmount: 6000, originalCurrency: 'BAM', source: 'manual', createdById: user.id },
    ]);
  });

  it('remembers that the rows came from a sentence, and accepts no other source yet', async () => {
    const body = { saveKey: randomUUID(), openedBy: user.id, rows: [expenseInput()] };
    expect((await user.post(`/spaces/${space}/expenses`, { ...body, source: 'email' })).status).toBe(400);
    expect((await user.post(`/spaces/${space}/expenses`, { ...body, source: 'text' })).status).toBe(201);
    expect(await stored()).toMatchObject([{ source: 'text' }]);
  });

  it('converts EUR with the fixed rate and keeps the original amount', async () => {
    const { body } = await save([expenseInput({ amount: 1500, currency: 'EUR' })]);
    expect(body.expenses).toMatchObject([{ amount: 2934, originalAmount: 1500, originalCurrency: 'EUR' }]);
  });

  it('remembers the space as the last used one', async () => {
    const group = await user.createGroup();
    await save([expenseInput()], randomUUID(), group);
    expect(await user.currentSpaceId()).toBe(group);
  });

  it('saves all rows or none', async () => {
    const response = await save([expenseInput(), expenseInput({ amount: 0 })]);
    expect(response.body).toEqual({ error: 'invalid_input' });
    expect(await stored()).toEqual([]);
  });

  it.each([
    { amount: 0 },
    { amount: -100 },
    { amount: 12.5 },
    { currency: 'USD' },
    { date: '2099-01-01' },
    { date: '2026-02-30' },
    { item: ' ' },
    { category: 'rent' },
  ])('refuses %j', async (change) => {
    const response = await save([{ ...expenseInput(), ...change }]);
    expect(response.status).toBe(400);
    expect(await stored()).toEqual([]);
  });

  it('the database itself refuses amounts that are not above zero', async () => {
    const [{ id } = { id: '' }] = (await save([expenseInput()])).body.expenses as { id: string }[];
    for (const data of [{ amount: 0 }, { originalAmount: -1 }]) {
      await expect(test.prisma.expense.update({ where: { id }, data })).rejects.toThrow();
    }
  });
});

describe('saving again with the same key', () => {
  const rows = [expenseInput({ item: 'Kafa' }), expenseInput({ item: 'Gorivo', amount: 6000 })];

  it('returns the same expenses and adds nothing', async () => {
    const saveKey = randomUUID();
    const first = await save(rows, saveKey);
    const second = await save(rows, saveKey);
    expect(second.status).toBe(201);
    expect(second.body).toEqual(first.body);
    expect(await stored()).toHaveLength(2);
  });

  it('adds nothing even when ten requests arrive at once', async () => {
    const saveKey = randomUUID();
    const responses = await Promise.all(Array.from({ length: 10 }, () => save(rows, saveKey)));
    expect(new Set(responses.map(({ status }) => status))).toEqual(new Set([201]));
    expect(await stored()).toHaveLength(2);
  });

  it.each([
    ['another amount', [expenseInput({ item: 'Kafa', amount: 999 }), rows[1]]],
    ['a missing row', [rows[0]]],
    ['one more row', [...rows, expenseInput({ item: 'Treće' })]],
  ])('says so instead of hiding a difference: %s', async (_name, changed) => {
    const saveKey = randomUUID();
    await save(rows, saveKey);
    const response = await save(changed as object[], saveKey);
    expect(response.body).toEqual({ error: 'already_saved' });
    expect((await stored()).map(({ item, amount }) => [item, amount])).toEqual([['Kafa', 300], ['Gorivo', 6000]]);
  });

  it("doesn't copy the expenses into another space", async () => {
    const saveKey = randomUUID();
    await save(rows, saveKey);
    const group = await user.createGroup();
    expect((await save(rows, saveKey, group)).status).toBe(409);
    expect(await test.prisma.expense.count({ where: { spaceId: group } })).toBe(0);
    expect(await user.currentSpaceId()).toBe(space);
  });
});

describe('editing and deleting', () => {
  it('changes my expense and calculates the KM amount again', async () => {
    const { id } = await user.addExpense(space);
    const change = expenseInput({ item: 'Ručak', category: 'food', amount: 1000, currency: 'EUR', date: '2026-01-05' });
    const { status, body } = await user.patch(`/expenses/${id}`, change);
    expect(status).toBe(200);
    expect(body).toMatchObject({ item: 'Ručak', category: 'food', amount: 1956, originalAmount: 1000, date: '2026-01-05' });
  });

  it('refuses a wrong change and keeps the old values', async () => {
    const { id } = await user.addExpense(space);
    expect((await user.patch(`/expenses/${id}`, expenseInput({ amount: 0 }))).status).toBe(400);
    expect(await stored()).toMatchObject([{ amount: 300 }]);
  });

  it('deletes my expense', async () => {
    const { id } = await user.addExpense(space);
    expect((await user.delete(`/expenses/${id}`)).status).toBe(204);
    expect((await user.delete(`/expenses/${id}`)).status).toBe(404);
    expect(await stored()).toEqual([]);
  });
});

describe('the list', () => {
  const items = async (query = '') =>
    ((await user.get(`/spaces/${space}/expenses${query}`)).body.expenses as { item: string }[]).map(({ item }) => item);

  it('is newest first and can be filtered by month and category', async () => {
    await user.addExpense(space, { item: 'Zadnji dan', date: '2026-01-31', category: 'food' });
    await user.addExpense(space, { item: 'Prvi dan', date: '2026-01-01' });
    await user.addExpense(space, { item: 'Februar', date: '2026-02-01', category: 'food' });
    expect(await items()).toEqual(['Februar', 'Zadnji dan', 'Prvi dan']);
    expect(await items('?month=2026-01')).toEqual(['Zadnji dan', 'Prvi dan']);
    expect(await items('?month=2026-01&category=food')).toEqual(['Zadnji dan']);
    expect((await user.get(`/spaces/${space}/expenses?month=2026-13`)).status).toBe(400);
  });

  it('comes in pages without missing or repeating anything, also within one day', async () => {
    await save(Array.from({ length: 7 }, (_, i) => expenseInput({ item: `${i}`, date: i < 5 ? '2026-01-02' : '2026-01-01' })));
    const seen: string[] = [];
    let after = '';
    for (const expected of [3, 3, 1]) {
      const { body } = await user.get(`/spaces/${space}/expenses?limit=3${after}`);
      expect(body.expenses).toHaveLength(expected);
      seen.push(...body.expenses.map(({ item }: { item: string }) => item));
      after = `&after=${body.next}`;
    }
    expect(after).toBe('&after=null');
    expect(seen.sort()).toEqual(['0', '1', '2', '3', '4', '5', '6']);
  });
});

describe('totals', () => {
  // Only the clock is faked. Thursday 1 January 2026, half past midnight in Sarajevo.
  beforeEach(() => void vi.useFakeTimers({ toFake: ['Date'], now: new Date('2025-12-31T23:30:00Z') }));
  afterEach(() => vi.useRealTimers());

  it('count today, this week from Monday and this month in Sarajevo time', async () => {
    await save([
      expenseInput({ date: '2026-01-01', amount: 100 }),
      expenseInput({ date: '2025-12-31', amount: 1000, category: 'food' }), // this week, last month
      expenseInput({ date: '2025-12-29', amount: 10_000 }), // Monday
      expenseInput({ date: '2025-12-28', amount: 100_000 }), // Sunday, last week
    ]);
    const { body } = await user.get(`/spaces/${space}/summary`);
    expect(summarySchema.parse(body)).toEqual(body);
    expect(body).toMatchObject({
      today: 100,
      week: 11_100,
      month: 100,
      selected: { month: '2026-01', total: 100, count: 1, days: [100], categories: [{ category: 'drinks', amount: 100, count: 1 }] },
    });
    const december = await user.get(`/spaces/${space}/summary?month=2025-12`);
    expect(december.body.month).toBe(100);
    expect(december.body.selected).toMatchObject({
      month: '2025-12',
      total: 111_000,
      count: 3,
      expected: null,
      categories: [{ category: 'drinks', amount: 110_000, count: 2 }, { category: 'food', amount: 1000, count: 1 }],
    });
    expect(december.body.selected.days).toHaveLength(31);
  });

  it('are zero without expenses, and exact above the largest database integer', async () => {
    const empty = await user.get(`/spaces/${space}/summary`);
    expect(empty.body).toMatchObject({ today: 0, week: 0, month: 0, selected: { total: 0, categories: [] } });
    await save(Array.from({ length: 50 }, () => expenseInput({ amount: 100_000_000 })));
    const { body } = await user.get(`/spaces/${space}/summary`);
    expect(body).toMatchObject({ today: 5_000_000_000, selected: { total: 5_000_000_000 } });
  });

  it('match the expenses exactly after euros, changes and deleting, in both spaces and in every month', async () => {
    const group = await user.createGroup();
    const categories = ['food', 'drinks', 'bills'] as const;
    for (const spaceId of [space, group]) {
      const rows = Array.from({ length: 40 }, (_, index) =>
        expenseInput({ item: `Stavka ${index}`, category: categories[index % 3]!, amount: 199 + index * 37, currency: index % 4 === 0 ? 'EUR' : 'BAM', date: addDays('2026-01-01', -index * 4) }),
      );
      const { body } = await save(rows, randomUUID(), spaceId);
      const ids = (body.expenses as { id: string }[]).map(({ id }) => id);
      expect((await user.delete(`/expenses/${ids[3]}`)).status).toBe(204);
      expect((await user.patch(`/expenses/${ids[5]}`, expenseInput({ category: 'food', amount: 777, currency: 'EUR', date: '2025-11-30' }))).status).toBe(200);
    }
    for (const spaceId of [space, group]) {
      for (const month of ['2025-08', '2025-09', '2025-11', '2025-12', '2026-01', '2025-05']) {
        const real = (await test.prisma.expense.findMany({ where: { spaceId } })).filter(({ date }) => date.toISOString().startsWith(month));
        const sum = (list: { amount: number }[]) => list.reduce((total, { amount }) => total + amount, 0);
        const { selected } = (await user.get(`/spaces/${spaceId}/summary?month=${month}`)).body as Summary;
        expect([selected.total, selected.count]).toEqual([sum(real), real.length]);
        for (const category of categories) {
          const own = real.filter((one) => one.category === category);
          const page = await user.get(`/spaces/${spaceId}/categories/${category}?month=${month}`);
          expect(categoryMonthSchema.parse(page.body)).toEqual(page.body);
          expect(page.body).toMatchObject({ total: sum(own), monthTotal: sum(real) });
          expect(sum(page.body.expenses)).toBe(sum(own));
          expect(selected.categories.find((one) => one.category === category)?.amount ?? 0).toBe(sum(own));
        }
      }
    }
  });

  it('leave rent and bills out of the days, and say when a day costs more than usual, only from this space', async () => {
    const group = await user.createGroup();
    // Thursdays cost 50 KM and other days 10 KM, for ten weeks before Thursday 1 January.
    const rows = Array.from({ length: 70 }, (_, index) => expenseInput({ amount: index % 7 === 6 ? 5000 : 1000, date: addDays('2026-01-01', -1 - index) }));
    await save(rows.slice(0, 35), randomUUID(), group);
    await save(rows.slice(35), randomUUID(), group);
    await save([
      expenseInput({ item: 'kirija', category: 'other', amount: 60_000, date: '2026-01-01' }),
      expenseInput({ item: 'struja', category: 'bills', amount: 5000, date: '2026-01-01' }),
      expenseInput({ item: 'ručak', category: 'food', amount: 1000, currency: 'EUR', date: '2026-01-01' }),
    ], randomUUID(), group);
    const { body } = await user.get(`/spaces/${group}/summary`);
    expect(body).toMatchObject({
      today: 66_956,
      selected: { total: 66_956, days: [1956], fixedDays: [65_000] },
      comparedToday: { day: 1956, usual: 1000, without: true },
      busyToday: { weekday: 3, average: 5000, days: 10, weeks: 10 },
    });
    // The private space of the same person knows nothing about it.
    expect((await user.get(`/spaces/${space}/summary`)).body).toMatchObject({ comparedToday: null, busyToday: null, selected: { days: [0], fixedDays: [0] } });
  });

  it('show the five largest expenses of the month', async () => {
    await save([100, 900, 300, 800, 200, 400].map((amount) => expenseInput({ amount, date: '2026-01-01' })));
    await save([expenseInput({ amount: 5000, date: '2025-12-31' })]);
    const { body } = await user.get(`/spaces/${space}/summary`);
    expect((body as Summary).selected.largest.map(({ amount }) => amount)).toEqual([900, 800, 400, 300, 200]);
  });

  it('show for each category its last day, its largest expense and only its own', async () => {
    await save([
      expenseInput({ item: 'kafa', amount: 300, date: '2025-12-02' }),
      expenseInput({ item: 'pivo', amount: 900, date: '2025-12-20' }),
      expenseInput({ item: 'sok', amount: 400, date: '2025-12-24' }),
      expenseInput({ item: 'hljeb', amount: 200, category: 'food', date: '2025-12-05' }),
      expenseInput({ item: 'torta', amount: 7000, category: 'food', date: '2025-11-05' }),
    ]);
    const group = await user.createGroup();
    await save([expenseInput({ item: 'večera', amount: 9000, date: '2025-12-28' })], randomUUID(), group);
    const { body } = await user.get(`/spaces/${space}/summary?month=2025-12`);
    expect((body as Summary).selected.categories).toEqual([
      { category: 'drinks', amount: 1600, count: 3, before: null, usual: null, months: [0, 1600], last: '2025-12-24', largest: { item: 'pivo', amount: 900 } },
      { category: 'food', amount: 200, count: 1, before: 7000, usual: 7000, months: [7000, 200], last: '2025-12-05', largest: { item: 'hljeb', amount: 200 } },
    ]);
  });

  it('refuse a category that does not exist', async () => {
    expect((await user.get(`/spaces/${space}/categories/rent`)).status).toBe(400);
  });

  it('never include another space', async () => {
    const group = await user.createGroup();
    await user.addExpense(group, { amount: 500 });
    expect((await user.get(`/spaces/${space}/summary`)).body.today).toBe(0);
  });
});
