import { describe, expect, it } from 'vitest';
import { addDays, countDays, monthOf, startOfWeek, weekday } from './dates.js';
import { detailsFiltersSchema, detailsOf, MAX_DETAIL_DAYS } from './details.js';
import { categorySchema, type Category } from './expenses.js';
import { mockExpenses } from './mock/index.js';
import { divideAmount, eurCentsToFeninga } from './money.js';
import { isInPart, usualRange } from './patterns.js';
import { isRentOrBill } from './protected.js';
import { cutCode, DAYS_BACK, expensesOfCut, savingsFacts } from './savings.js';
import { summarize } from './summary.js';

const all = mockExpenses.map(({ space, date, item, category, amount, currency }, index) => ({ id: String(index), space, date, item, category, amount: currency === 'EUR' ? eurCentsToFeninga(amount) : amount }));
type One = Omit<(typeof all)[number], 'space'>;
const one = (date: string, item: string, amount: number, category: Category = 'food'): One => ({ id: `${date} ${item}`, date, item, amount, category });
const between = (list: One[], from: string, until: string, category?: Category) => list.filter((expense) => expense.date >= from && expense.date <= until && (!category || expense.category === category));
const dayIn = (list: One[], date: string, category?: Category) => detailsOf(between(list, date, date, category), between(list, usualRange(date).from, usualRange(date).until, category));

describe('the expenses behind a number', () => {
  it('add up to it, for every tile, day, month and category, in a private space and in a group', () => {
    for (const space of ['private', 'group'] as const) {
      for (let today = '2026-07-05'; today <= '2026-12-31'; today = addDays(today, 6)) {
        const list = all.filter((expense) => expense.space === space && expense.date <= today);
        const month = monthOf(today);
        const { selected, ...numbers } = summarize({ rows: list.map((expense) => ({ ...expense, count: 1 })), daily: list, largest: [], first: '2026-07-01', today, month });
        const sum = (from: string, until: string, category?: Category) => detailsOf(between(list, from, until, category), null).total;
        expect(sum(today, today)).toBe(numbers.today);
        expect(sum(startOfWeek(today), today)).toBe(numbers.week);
        expect(sum(`${month}-01`, today)).toBe(selected.total);
        if (selected.before) expect(sum(`${monthOf(selected.before.until)}-01`, selected.before.until)).toBe(selected.before.amount);
        selected.days.forEach((amount, index) => expect(dayIn(list, addDays(`${month}-01`, index)).total).toBe(amount + selected.fixedDays[index]!));
        expect(numbers.comparedToday).toEqual(dayIn(list, today).usual);
        for (const { category, amount } of selected.categories) expect(sum(`${month}-01`, today, category)).toBe(amount);
      }
    }
  });

  it('come with the largest first, and lose nothing', () => {
    const list = [one('2026-12-01', 'kafa', 200), one('2026-12-02', 'gorivo', 6000), one('2026-12-03', 'burek', 200)];
    const { expenses, total } = detailsOf(list, null);
    expect(expenses.map(({ item }) => item)).toEqual(['gorivo', 'burek', 'kafa']);
    expect(total).toBe(6400);
    expect(detailsOf([], null)).toEqual({ expenses: [], total: 0, usual: null });
  });

  it('are exactly those of every cut on Uštedi', () => {
    let seen = 0;
    for (const space of ['private', 'group'] as const) {
      for (let today = '2026-08-01'; today <= '2026-12-31'; today = addDays(today, 5)) {
        const input = { expenses: all.filter(({ space: own, date }) => own === space && date <= today && date > addDays(today, -DAYS_BACK)), first: '2026-07-01', today };
        const facts = savingsFacts(input);
        if (facts.status !== 'ready') continue;
        const used = new Set<string>();
        for (const cut of facts.cuts) {
          const expenses = expensesOfCut(input, cutCode(cut.id))!;
          expect(detailsOf(expenses, null).total).toBe(cut.amount);
          for (const { id, date } of expenses) {
            expect(used.has(id)).toBe(false); // no expense is in two cuts
            expect(date >= facts.from && date <= facts.until).toBe(true);
            used.add(id);
          }
          seen += 1;
        }
        expect(expensesOfCut(input, cutCode('nema toga'))).toBeUndefined();
        for (const { category, amount } of facts.above) expect(detailsOf(between(input.expenses, facts.from, facts.until, category), null).total).toBe(amount);
        for (const { date, amount } of [...facts.dearDays, ...facts.cheapDays]) expect(detailsOf(between(input.expenses, date, date).filter((expense) => !isRentOrBill(expense)), null).total).toBe(amount);
        if (facts.week) {
          const days = between(input.expenses, addDays(today, 1 - facts.week.weeks * 7), today).filter((expense) => !isRentOrBill(expense));
          expect(Math.round(detailsOf(days.filter(({ date }) => weekday(date) >= 5), null).total / (facts.week.weeks * 2))).toBe(facts.week.weekend);
        }
        // What opens after a tap on "Najviše trošiš petkom" and on the part of the month.
        for (const [fact, belongs] of [
          [facts.busyWeekday, (date: string) => weekday(date) === facts.busyWeekday!.weekday],
          [facts.busyPart, (date: string) => isInPart(date, facts.busyPart!.part)],
        ] as const) {
          if (!fact) continue;
          expect(countDays(fact.from, fact.until)).toBeLessThanOrEqual(MAX_DETAIL_DAYS);
          const days = between(input.expenses, fact.from, fact.until).filter((expense) => !isRentOrBill(expense) && belongs(expense.date));
          expect(divideAmount(detailsOf(days, null).total, fact.days)).toBe(fact.average);
        }
      }
    }
    expect(seen).toBeGreaterThan(50);
  });
});

describe('a usual day', () => {
  const DAY = '2026-12-21';
  const week = [1000, 2000, 3000, 4000, 90_000].map((amount, index) => one(addDays(DAY, -1 - index), 'pijaca', amount));

  it('is the middle one of the days with expenses, so one large day changes nothing', () => {
    expect(dayIn([...week, one(DAY, 'pijaca', 5800)], DAY).usual).toEqual({ day: 5800, usual: 3000, without: false });
    // Two expenses on one day are one day.
    expect(dayIn([...week, one(addDays(DAY, -3), 'sok', 500), one(DAY, 'pijaca', 5800)], DAY).usual).toEqual({ day: 5800, usual: 3500, without: false });
  });

  it('leaves out bills, rent and loans on both sides, whatever their category is', () => {
    const rent = [one(DAY, 'Kirija', 60_000, 'other'), one(DAY, 'struja', 9000, 'bills'), one(DAY, 'rata kredita', 30_000, 'other')];
    const earlier = [one(addDays(DAY, -8), 'stanarina', 60_000, 'other'), one(addDays(DAY, -9), 'internet', 5000, 'bills')];
    const details = dayIn([...week, ...rent, ...earlier, one(DAY, 'pijaca', 2000)], DAY);
    expect(details.usual).toEqual({ day: 2000, usual: 3000, without: true });
    expect(details.total).toBe(101_000); // the total still has everything
    expect(dayIn([...week, ...rent], DAY).usual).toBeNull(); // only bills: nothing to compare
  });

  it('is not known with fewer than five days, or for an empty day', () => {
    expect(dayIn([...week.slice(1), one(DAY, 'pijaca', 2000)], DAY).usual).toBeNull();
    expect(dayIn(week, DAY)).toEqual({ expenses: [], total: 0, usual: null });
  });

  it('counts only one category when it is about one', () => {
    const coffees = [1, 2, 3, 4, 5].map((back) => one(addDays(DAY, -back), 'kafa', 200, 'drinks'));
    expect(dayIn([...week, ...coffees, one(DAY, 'kafa', 500, 'drinks')], DAY, 'drinks').usual).toEqual({ day: 500, usual: 200, without: false });
  });
});

it('accepts only real ranges', () => {
  const ok = (filters: object) => detailsFiltersSchema.safeParse(filters).success;
  expect(ok({ from: '2026-12-01', until: '2026-12-31' })).toBe(true);
  expect(ok({ from: '2026-12-01', until: '2026-12-01', category: categorySchema.options[0] })).toBe(true);
  expect(ok({ from: '2026-12-02', until: '2026-12-01' })).toBe(false);
  expect(ok({ from: '2026-01-01', until: '2026-12-31' })).toBe(false);
  expect(ok({ from: '2026-02-30', until: '2026-03-01' })).toBe(false);
  expect(ok({ from: '2026-12-01', until: '2026-12-31', spaceId: 'x' })).toBe(false);
});
