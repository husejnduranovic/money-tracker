import { describe, expect, it } from 'vitest';
import { addDays, addMonths, monthOf } from './dates.js';
import { categorySchema, summarySchema, type Category } from './expenses.js';
import { eurCentsToFeninga, divideAmount } from './money.js';
import { mockExpenses } from './mock/index.js';
import { categoryFigures, dailyRanges, lastInChart, summarize, summaryRanges, type DayTotal } from './summary.js';

const row = (date: string, amount: number, category: Category = 'food', count = 1): DayTotal => ({ date, amount, category, count });
const total = (rows: DayTotal[]) => rows.reduce((sum, { amount }) => sum + amount, 0);
const firstOf = (rows: DayTotal[]) => rows.map(({ date }) => date).toSorted()[0] ?? null;
const summary = (rows: DayTotal[], today: string, month = monthOf(today), first = firstOf(rows)) => summarize({ rows, daily: [], largest: [], first, today, month });

const mock = mockExpenses.filter(({ space }) => space === 'private').map(({ date, category, amount, currency }) => row(date, currency === 'EUR' ? eurCentsToFeninga(amount) : amount, category));

describe('totals', () => {
  it('match the expenses exactly in every month, on every day of six months', () => {
    for (let today = '2026-07-01'; today <= '2026-12-31'; today = addDays(today, 3)) {
      const past = mock.filter(({ date }) => date <= today);
      const { month, selected, months, today: day } = summary(past, today, monthOf(today), '2026-07-01');
      const own = past.filter(({ date }) => monthOf(date) === monthOf(today));
      expect(month).toBe(total(own));
      expect(day).toBe(total(past.filter(({ date }) => date === today)));
      expect(selected.total).toBe(total(own));
      expect(selected.count).toBe(own.length);
      expect(selected.categories.reduce((sum, { amount }) => sum + amount, 0)).toBe(total(own));
      expect(selected.categories.reduce((sum, { count }) => sum + count, 0)).toBe(own.length);
      expect(selected.days.reduce((sum, amount) => sum + amount, 0)).toBe(total(own));
      expect(months.at(-1)).toEqual({ month: monthOf(today), amount: total(own) });
      expect(months.reduce((sum, { amount }) => sum + amount, 0)).toBe(total(past));
      for (const category of categorySchema.options) {
        const page = categoryFigures({ rows: past, first: '2026-07-01', today, month: monthOf(today), category });
        expect(page.total).toBe(selected.categories.find((one) => one.category === category)?.amount ?? 0);
        const before = selected.before && total(past.filter((one) => one.category === category && one.date >= `${addMonths(monthOf(today), -1)}-01` && one.date <= selected.before!.until));
        expect(page.before?.amount ?? null).toBe(before || null); // nothing before is nothing to compare with
        const card = selected.categories.find((one) => one.category === category);
        if (!card) continue;
        expect([card.before, card.usual, card.months.at(-1)]).toEqual([page.before?.amount ?? null, page.average?.amount ?? null, card.amount]);
        expect(card.last).toBe(own.filter((one) => one.category === category).map(({ date }) => date).toSorted().at(-1));
      }
    }
  });

  it('are the same from only the loaded days as from everything', () => {
    for (const month of ['2026-07', '2026-09', '2026-11', '2026-12']) {
      const today = '2026-12-27';
      const past = mock.filter(({ date }) => date <= today);
      expect(summary(past.filter(({ date }) => summaryRanges(month, today).some(({ from, before }) => date >= from && date < before)), today, month, '2026-07-01')).toEqual(summary(past, today, month, '2026-07-01'));
    }
  });

  it('are zero for an empty space and an empty month, and have the right shape', () => {
    const empty = summary([], '2026-12-27');
    expect(summarySchema.parse(empty)).toEqual(empty);
    expect(empty).toMatchObject({ today: 0, week: 0, month: 0, selected: { total: 0, count: 0, before: null, perDay: 0, expected: null, categories: [] } });
    const gap = summary([row('2026-10-02', 500), row('2026-12-03', 700)], '2026-12-27', '2026-11');
    expect(gap.selected).toMatchObject({ total: 0, count: 0, before: { amount: 500, until: '2026-10-31' }, categories: [] });
    // The chart still ends with the current month, so the bars don't move when someone taps one of them.
    expect(gap.months).toEqual(['07', '08', '09', '10', '11', '12'].map((one) => ({ month: `2026-${one}`, amount: { 10: 500, 12: 700 }[one] ?? 0 })));
  });

  it('keep the bars of a chart in their places, six months at a time', () => {
    const last = (month: string) => lastInChart(month, '2026-12-27');
    expect(['2026-12', '2026-10', '2026-07', '2026-06', '2026-01', '2025-12', '2027-01'].map(last)).toEqual(['2026-12', '2026-12', '2026-12', '2026-06', '2026-06', '2025-12', '2027-01']);
  });

  it('explain what is expected, with numbers that add up', () => {
    for (let today = '2026-07-01'; today <= '2026-12-31'; today = addDays(today, 1)) {
      const { selected } = summary(mock.filter(({ date }) => date <= today), today, monthOf(today), '2026-07-01');
      expect(selected.expected).toBe(selected.expectedFrom && selected.total + selected.expectedFrom.rest);
      for (const { month, amount } of selected.expectedFrom?.months ?? []) expect(amount).toBe(total(mock.filter(({ date }) => monthOf(date) === month && date.slice(8) > today.slice(8))));
    }
  });

  it('count a week that began last month', () => {
    // 1 December 2026 is a Tuesday.
    expect(summary([row('2026-11-29', 1), row('2026-11-30', 20), row('2026-12-01', 300)], '2026-12-01')).toMatchObject({ week: 320, month: 300, today: 300 });
  });
});

describe('the comparison with last month', () => {
  const rows = [row('2026-02-03', 1000), row('2026-02-28', 200), row('2026-03-03', 900), row('2026-03-30', 50)];

  it('stops at the same day, or at the end of a shorter month', () => {
    expect(summary(rows, '2026-03-05').selected.before).toEqual({ amount: 1000, until: '2026-02-05' });
    expect(summary(rows, '2026-03-31').selected.before).toEqual({ amount: 1200, until: '2026-02-28' });
  });

  it('compares a finished month with the whole one before', () => {
    expect(summary([...rows, row('2026-04-01', 1)], '2026-04-10', '2026-03').selected.before).toEqual({ amount: 1200, until: '2026-02-28' });
  });

  it('is empty when last month was not written down from its start', () => {
    expect(summary([row('2026-11-20', 500), row('2026-12-02', 900)], '2026-12-10').selected).toMatchObject({ before: null, categories: [{ before: null }] });
  });
});

describe('the expected total', () => {
  it('adds what usually comes later in the month, and one expensive month changes nothing', () => {
    const rows = ['09', '10', '11', '12'].map((month) => row(`2026-${month}-01`, 70_000, 'bills', 6));
    rows.push(row('2026-09-25', 3000), row('2026-10-25', 90_000), row('2026-11-25', 5000), row('2026-12-10', 100));
    expect(summary(rows, '2026-12-20').selected.expected).toBe(70_000 + 100 + 5000);
    expect(summary(rows, '2026-12-31').selected.expected).toBe(70_100);
  });

  it('without an earlier month uses the average per day without bills, but not in the first days', () => {
    const rows = [row('2026-12-01', 70_000, 'bills'), row('2026-12-05', 10_000, 'food', 9)];
    expect(summary(rows, '2026-12-10').selected.expected).toBe(80_000 + 21_000);
    expect(summary(rows, '2026-12-05').selected.expected).toBeNull();
  });

  it('says nothing with too few expenses, or when nothing usually comes after this day', () => {
    const months = (count: number, day: string) => ['09', '10', '11', '12'].flatMap((month) => [row(`2026-${month}-05`, 5000, 'food', count), ...(month === '12' ? [] : [row(`2026-${month}-${day}`, 3000)])]);
    expect(summary(months(6, '28'), '2026-12-20').selected).toMatchObject({ expected: 8000, expectedFrom: { rest: 3000 } });
    expect(summary(months(5, '28'), '2026-12-20').selected).toMatchObject({ expected: null, expectedFrom: null });
    // A group that never buys anything after the 20th: "as much as you have spent already" would only look like a mistake.
    expect(summary(months(9, '18'), '2026-12-20').selected).toMatchObject({ expected: null, expectedFrom: null });
    expect(summary([row('2026-12-01', 500), row('2026-12-08', 900)], '2026-12-10').selected.expected).toBeNull();
  });

  it('says nothing about a month that is over', () => expect(summary(mock, '2026-12-27', '2026-10').selected.expected).toBeNull());
});

describe('what a category card shows', () => {
  it('has only months that were written down from their start, and the largest expense that was found', () => {
    const rows = [row('2026-10-20', 900), row('2026-11-03', 400), row('2026-12-02', 300), row('2026-12-09', 500, 'food', 2)];
    const { categories, before } = summarize({ rows, daily: [], largest: [], largestOf: [{ category: 'food', item: 'ručak', amount: 300 }], first: '2026-10-20', today: '2026-12-10', month: '2026-12' }).selected;
    expect(before).toEqual({ amount: 400, until: '2026-11-10' });
    expect(categories).toEqual([{ category: 'food', amount: 800, count: 3, before: 400, usual: 400, months: [400, 800], last: '2026-12-09', largest: { item: 'ručak', amount: 300 } }]);
  });

  it('has no comparison with a month in which nothing was spent on it', () => {
    const { categories } = summary([row('2026-11-02', 500, 'bills'), row('2026-12-02', 500, 'health')], '2026-12-10').selected;
    expect(categories).toMatchObject([{ category: 'health', before: null, usual: null, months: [0, 500] }]);
  });
});

describe('the page of a category', () => {
  it('takes the average only of earlier months, also when one of them was empty', () => {
    const rows = [row('2026-09-02', 300, 'health'), row('2026-11-05', 700, 'health'), row('2026-12-01', 9999, 'health'), row('2026-12-02', 1)];
    const page = categoryFigures({ rows, first: '2026-09-02', today: '2026-12-27', month: '2026-12', category: 'health' });
    expect(page).toMatchObject({ total: 9999, monthTotal: 10_000, average: { amount: 333, months: 3, total: 1000 }, before: { amount: 700 } });
  });
});

it('divides whole numbers without losing anything', () => {
  expect([divideAmount(100, 3), divideAmount(5, 2), divideAmount(0, 7), divideAmount(7, 1)]).toEqual([33, 3, 0, 7]);
  expect(() => divideAmount(1, 0)).toThrow(RangeError);
});

describe('rent and bills in "Dan po dan"', () => {
  const list = mockExpenses.filter(({ space }) => space === 'private').map(({ date, item, category, amount, currency }) => ({ date, item, category, amount: currency === 'EUR' ? eurCentsToFeninga(amount) : amount }));
  const of = (expenses: typeof list, today: string, month = monthOf(today), daily = expenses) => summarize({ rows: expenses.map((one) => ({ ...one, count: 1 })), daily, largest: [], first: '2026-07-01', today, month });

  it('stand apart, and together with the days they are the total', () => {
    for (let today = '2026-07-05'; today <= '2026-12-31'; today = addDays(today, 7)) {
      const past = list.filter(({ date }) => date <= today);
      const { days, fixedDays, total: whole } = of(past, today).selected;
      const add = (amounts: number[]) => amounts.reduce((sum, amount) => sum + amount, 0);
      expect(fixedDays).toHaveLength(days.length);
      expect(add(days) + add(fixedDays)).toBe(whole);
      expect(add(fixedDays)).toBeGreaterThanOrEqual(total(past.filter((one) => one.category === 'bills' && monthOf(one.date) === monthOf(today)) as never));
    }
  });

  it('are found by the name too, when rent was written into another category', () => {
    const { selected } = of([{ date: '2026-12-01', item: 'kirija', category: 'other', amount: 60_000 }, { date: '2026-12-01', item: 'burek', category: 'food', amount: 400 }], '2026-12-02');
    expect([selected.days, selected.fixedDays]).toEqual([[400, 0], [60_000, 0]]);
  });

  it('need only the loaded expenses, also in an earlier month', () => {
    const today = '2026-12-27';
    const past = list.filter(({ date }) => date <= today);
    for (const month of ['2026-08', '2026-11', '2026-12']) {
      const loaded = past.filter(({ date }) => dailyRanges(month, today).some(({ from, until }) => date >= from && date <= until));
      expect(of(past, today, month, loaded)).toEqual(of(past, today, month));
    }
  });
});
