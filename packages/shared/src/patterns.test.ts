import { describe, expect, it } from 'vitest';
import { addDays, weekday } from './dates.js';
import type { Category } from './expenses.js';
import { mockExpenses } from './mock/index.js';
import { eurCentsToFeninga } from './money.js';
import { busiestPart, busiestWeekday, dearAndCheapDays, differenceOf, usualDay, type DailyExpense } from './patterns.js';
import { summarize } from './summary.js';

const TODAY = '2026-12-25'; // a Friday
const one = (date: string, amount: number, item = 'pijaca', category: Category = 'food'): DailyExpense => ({ date, item, amount, category });
/** One expense a day for so many days before today. */
const daily = (days: number, amountOf: (date: string) => number, today = TODAY) =>
  Array.from({ length: days }, (_, index) => addDays(today, -1 - index)).flatMap((date) => (amountOf(date) > 0 ? [one(date, amountOf(date))] : []));
const firstOf = (list: DailyExpense[]) => list.map(({ date }) => date).toSorted()[0] ?? null;
const isFriday = (date: string) => weekday(date) === 4;
const fridays = (friday: number, other: number) => (date: string) => (isFriday(date) ? friday : other);
const weekdayOf = (list: DailyExpense[], today = TODAY) => busiestWeekday(list, firstOf(list), today);

describe('today beside a usual day', () => {
  it('matches a hand-checked example: 23 KM is 9 KM more than usual', () => {
    const earlier = [1200, 1400, 1400, 1500, 9000].map((amount, index) => one(addDays(TODAY, -1 - index), amount));
    const compared = usualDay([one(TODAY, 2000), one(TODAY, 300), one(TODAY, 78_000, 'stanarina', 'other'), one(TODAY, 5000, 'struja', 'bills')], earlier)!;
    expect(compared).toEqual({ day: 2300, usual: 1400, without: true });
    expect(differenceOf(compared)).toEqual({ kind: 'more', by: 900 });
  });

  it('says "about the same" up to 1 KM or 10 %', () => {
    const kind = (day: number, usual: number) => differenceOf({ day, usual }).kind;
    expect([kind(500, 400), kind(501, 400), kind(300, 401)]).toEqual(['same', 'more', 'less']);
    expect([kind(11_000, 10_000), kind(11_001, 10_000), kind(9000, 10_000), kind(8999, 10_000)]).toEqual(['same', 'more', 'same', 'less']);
  });

  it('is empty with fewer than five earlier days, and when only rent was paid today', () => {
    const earlier = daily(4, () => 1000);
    expect(usualDay([one(TODAY, 2000)], earlier)).toBeNull();
    expect(usualDay([one(TODAY, 2000)], daily(5, () => 1000))).not.toBeNull();
    expect(usualDay([one(TODAY, 60_000, 'kirija', 'bills')], daily(5, () => 1000))).toBeNull();
    expect(usualDay([], daily(50, () => 1000))).toBeNull();
  });
});

describe('the most expensive weekday', () => {
  it('matches a hand-checked example: Fridays cost 62 KM', () => {
    const list = daily(84, (date) => (isFriday(date) ? (date < '2026-11-13' ? 6000 : 6400) : 2000));
    // 12 Fridays: 6 × 60 KM and 6 × 64 KM.
    expect(weekdayOf(list)).toEqual({ weekday: 4, average: 6200, days: 12, weeks: 12, from: addDays(TODAY, -84), until: '2026-12-24' });
  });

  it('needs eight whole weeks', () => {
    expect(weekdayOf(daily(55, fridays(6000, 2000)))).toBeNull();
    expect(weekdayOf(daily(56, fridays(6000, 2000)))).toMatchObject({ weekday: 4, weeks: 8, days: 8 });
    expect(busiestWeekday([], null, TODAY)).toBeNull();
    expect(busiestWeekday([one(TODAY, 500)], TODAY, TODAY)).toBeNull();
  });

  it('needs a clear difference', () => {
    expect(weekdayOf(daily(84, fridays(2500, 2000)))).toBeNull(); // 25 % is not clear
    expect(weekdayOf(daily(84, fridays(700, 400)))).toBeNull(); // 3 KM is nothing
    expect(weekdayOf(daily(84, () => 2000))).toBeNull();
    // Saturdays are almost the same, so "the most on Fridays" would only be half true.
    expect(weekdayOf(daily(84, (date) => (isFriday(date) ? 6000 : weekday(date) === 5 ? 5800 : 2000)))).toBeNull();
  });

  it('is not made by one coat, by rent or by a few written days', () => {
    const usual = daily(84, () => 2000);
    expect(weekdayOf([...usual, one('2026-12-18', 90_000, 'kaput', 'shopping')])).toBeNull();
    expect(weekdayOf([...usual, ...daily(84, (date) => (isFriday(date) ? 1 : 0)).map(({ date }) => one(date, 60_000, 'rata kredita', 'other'))])).toBeNull();
    let seen = 0;
    expect(weekdayOf(daily(84, (date) => (isFriday(date) ? (++seen <= 4 ? 9000 : 0) : 2000)))).toBeNull(); // the other Fridays may be forgotten
  });

  it('leaves out today, which is not over', () => {
    const list = daily(84, fridays(6000, 2000));
    expect(weekdayOf([...list, one(TODAY, 90_000)])).toEqual(weekdayOf(list));
  });

  it('is on Početna only on that day', () => {
    const busy = (today: string) => {
      const list = daily(84, fridays(6000, 2000), today);
      return summarize({ rows: [], daily: list, largest: [], first: firstOf(list), today, month: today.slice(0, 7) }).busyToday;
    };
    expect(busy('2026-12-25')).toMatchObject({ weekday: 4, average: 6000 });
    expect(busy('2026-12-24')).toBeNull();
  });
});

describe('the most expensive part of the month', () => {
  const dayOf = (date: string) => Number(date.slice(8));
  const partOf = (list: DailyExpense[], today = TODAY) => busiestPart(list, firstOf(list), today);

  it('matches a hand-checked example: the first ten days cost 50 KM a day', () => {
    // September, October and November, with 91 days. This month never counts.
    const list = daily(120, (date) => (date >= '2026-12-01' ? 9000 : dayOf(date) <= 10 ? 5000 : 2000));
    expect(partOf(list)).toEqual({ part: 'start', average: 5000, days: 30, from: '2026-09-01', until: '2026-11-30' });
    expect(partOf(daily(120, (date) => (dayOf(date) > 20 ? 5000 : 2000)))).toMatchObject({ part: 'end', days: 31 }); // 10 + 11 + 10
    expect(partOf(daily(120, (date) => (dayOf(date) > 10 && dayOf(date) <= 20 ? 5000 : 2000)))).toMatchObject({ part: 'middle', days: 30 });
  });

  it('must be the same in every month, and clear', () => {
    expect(partOf(daily(120, (date) => (dayOf(date) <= 10 && !date.startsWith('2026-10') ? 5000 : 2000)))).toBeNull();
    expect(partOf(daily(120, (date) => (dayOf(date) <= 10 ? 2500 : 2000)))).toBeNull();
    expect(partOf([...daily(120, () => 2000), one('2026-11-03', 200_000, 'frižider', 'shopping')])).toBeNull();
  });

  it('leaves out rent, and needs two whole months with enough written down', () => {
    const rent = ['2026-09-01', '2026-10-01', '2026-11-01'].map((date) => one(date, 78_000, 'stanarina', 'other'));
    expect(partOf([...daily(120, () => 2000), ...rent])).toBeNull();
    const start = (date: string) => (dayOf(date) <= 10 ? 5000 : 2000);
    expect(partOf(daily(70, start))).toBeNull(); // from 16 October, so only November is whole
    expect(partOf(daily(86, start))).toMatchObject({ from: '2026-10-01' });
    expect(partOf(daily(120, (date) => (date.startsWith('2026-10') && dayOf(date) > 7 ? 0 : start(date))))).toBeNull();
  });
});

describe('the most and the least expensive days', () => {
  const FROM = addDays(TODAY, -29);
  it('say what cost the most, and leave out days without anything and days with only a bill', () => {
    const list = [
      ...[500, 700, 900, 3000, 4000, 5000].map((amount, index) => one(addDays(TODAY, -2 - index), amount)),
      one('2026-12-10', 12_000, 'čizme', 'shopping'), one('2026-12-10', 3850, 'ručak'), one('2026-12-10', 78_000, 'kirija', 'bills'),
      one('2026-12-09', 100, 'internet', 'bills'),
      one(TODAY, 100, 'žvake'),
    ];
    const { dear, cheap } = dearAndCheapDays(list, FROM, TODAY);
    expect(dear[0]).toEqual({ date: '2026-12-10', amount: 15_850, item: 'čizme', itemAmount: 12_000, category: 'shopping' });
    expect(dear.map(({ amount }) => amount)).toEqual([15_850, 5000, 4000]);
    expect(cheap.map(({ amount }) => amount)).toEqual([500, 700, 900]); // not today, it isn't over
  });

  it('are empty with fewer than six days, or when every day is the same', () => {
    expect(dearAndCheapDays(daily(5, (date) => dateNumber(date)), FROM, TODAY)).toEqual({ dear: [], cheap: [] });
    expect(dearAndCheapDays(daily(6, (date) => dateNumber(date)), FROM, TODAY).dear).toHaveLength(3);
    expect(dearAndCheapDays(daily(20, () => 1000), FROM, TODAY)).toEqual({ dear: [], cheap: [] });
  });
  const dateNumber = (date: string) => Number(date.slice(8)) * 100;
});

describe('groups and euros', () => {
  it('count what every member paid, with euros as KM', () => {
    const list = mockExpenses.filter(({ space, date }) => space === 'group' && date <= '2026-12-27').map(({ date, item, category, amount, currency }) => one(date, currency === 'EUR' ? eurCentsToFeninga(amount) : amount, item, category));
    const { dear, cheap } = dearAndCheapDays(list, '2026-11-28', '2026-12-27');
    expect(dear).toHaveLength(3);
    const totalOf = (day: string) => list.filter(({ date, category }) => date === day && category !== 'bills').reduce((sum, { amount }) => sum + amount, 0);
    for (const { date, amount } of [...dear, ...cheap]) expect(totalOf(date)).toBe(amount);
  });

  it('compare a day in euros with days in KM', () => {
    // 10 € is 19,56 KM.
    expect(usualDay([one(TODAY, eurCentsToFeninga(1000))], daily(10, () => 1000))).toMatchObject({ day: 1956, usual: 1000 });
  });
});
