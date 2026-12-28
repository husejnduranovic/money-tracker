import { describe, expect, it } from 'vitest';
import { addDays, weekday } from './dates.js';
import type { Category } from './expenses.js';
import { MOCK_GOALS, mockExpenses } from './mock/index.js';
import { eurCentsToFeninga } from './money.js';
import { nameKey } from './names.js';
import { applyChoices, firstSuggestions, planFor, savingOf, savingsFacts, savingsFactsSchema, type ReadySavings, type SavingsExpense } from './savings.js';

const TODAY = '2026-12-27';
const one = (date: string, item: string, amount: number, category: Category = 'other'): SavingsExpense => ({ date, item, amount, category });
const facts = (expenses: SavingsExpense[], today = TODAY) => savingsFacts({ expenses, first: expenses.map(({ date }) => date).toSorted()[0] ?? null, today });
function ready(expenses: SavingsExpense[], today = TODAY): ReadySavings {
  const result = facts(expenses, today);
  if (result.status !== 'ready') throw new Error('Not enough expenses in this test');
  return result;
}
/** Enough days and expenses, but nothing in the last 30 days that could be cut. */
const quiet = Array.from({ length: 20 }, (_, index) => one(addDays(TODAY, -90 - index), 'hljeb', 200, 'food'));
const every = (days: number, count: number, item: string, amount: number, category: Category) => Array.from({ length: count }, (_, index) => one(addDays(TODAY, -days * index), item, amount, category));

describe('too little data', () => {
  it('needs 30 days and 20 expenses, and says how many there are', () => {
    expect(facts([])).toEqual({ status: 'not_enough', days: 0, expenses: 0 });
    const many = every(1, 25, 'kafa', 200, 'drinks');
    expect(facts(many)).toEqual({ status: 'not_enough', days: 25, expenses: 25 });
    expect(facts(every(3, 19, 'kafa', 200, 'drinks'))).toEqual({ status: 'not_enough', days: 55, expenses: 19 });
    expect(facts([...many, one(addDays(TODAY, -28), 'kafa', 200)]).status).toBe('not_enough'); // day 29
    expect(facts([...many, one(addDays(TODAY, -29), 'kafa', 200)]).status).toBe('ready'); // day 30
  });
});

describe('small expenses that happen often', () => {
  it('match a hand-checked example: 39 coffees in 30 days', () => {
    // 39 × 2 KM = 78 KM. 39 × 7 ÷ 30 = 9,1, so 9 times a week. Going down to 5 saves 78 × 4 ÷ 9 = 34,66 KM.
    const coffees = Array.from({ length: 39 }, (_, index) => one(addDays(TODAY, -(index % 30)), index % 2 ? 'kafa' : 'jučer dvije kafe', 200, 'drinks'));
    const { cuts, total } = ready([...quiet, ...coffees]);
    expect(total).toBe(7800);
    expect(cuts).toHaveLength(1);
    expect(cuts[0]).toMatchObject({ kind: 'habit', amount: 7800, times: 9, max: 9, suggested: 4 });
    expect(savingOf(cuts[0]!, 4)).toBe(3466);
    expect(savingOf(cuts[0]!, 9)).toBe(7800); // stopping completely saves exactly what it cost
    expect(savingOf(cuts[0]!, 99)).toBe(7800);
    expect(savingOf(cuts[0]!, -1)).toBe(0);
  });

  it('are not a few times, not large, and not everyday food or fuel', () => {
    const ids = (item: string, amount: number, category: Category, count = 12) => ready([...quiet, ...every(2, count, item, amount, category)]).cuts.filter(({ kind }) => kind === 'habit').length;
    expect(ids('burek', 400, 'food')).toBe(1);
    expect(ids('burek', 400, 'food', 7)).toBe(0);
    expect(ids('ručak', 1600, 'food')).toBe(0);
    expect(ids('hljeb i mlijeko', 400, 'food')).toBe(0);
    expect(ids('parking', 200, 'transport')).toBe(0);
    expect(ids('taksi', 800, 'transport')).toBe(1);
  });
});

describe('medicine, rent and bills', () => {
  it.each<[string, Category]>([
    ['lijekovi', 'health'],
    ['kafa', 'health'],
    ['kafa', 'bills'],
    ['Lijek za pritisak', 'other'],
    ['apoteka', 'shopping'],
    ['kirija', 'other'],
    ['rata kredita', 'other'],
    ['struja', 'other'],
    ['dječiji vrtić', 'other'],
    ['pelene', 'shopping'],
    ['doktor', 'other'],
    ['stan', 'other'],
    ['Stan', 'shopping'],
    ['režije', 'other'],
    ['Telemach', 'other'],
    ['inzulin', 'shopping'],
    ['tablete za pritisak', 'shopping'],
    ['lizing auta', 'transport'],
    ['mjesečna karta za autobus', 'transport'],
  ])('%s in "%s" is never something to cut', (item, category) => {
    expect(ready([...quiet, ...every(2, 14, item, 1000, category)]).cuts).toEqual([]);
    expect(ready([...quiet, ...every(30, 4, item, 9000, category)]).cuts).toEqual([]); // the same every month
  });

  it('an unknown expense that comes every month is not suggested, and no other cut counts it', () => {
    const monthly = ['2026-12-15', '2026-11-15', '2026-10-15'].map((date) => one(date, 'Emina', 40_000, 'other'));
    expect(ready([...quiet, ...monthly]).cuts).toEqual([]);
    const gifts = [one('2026-12-20', 'poklon', 9000, 'other'), one('2026-11-08', 'razglednica', 300, 'other')];
    const { cuts } = ready([...quiet, ...monthly, ...gifts]);
    expect(cuts).toMatchObject([{ kind: 'category', amount: 9000, isRest: true, max: 4 }]);
  });

  it('a bill that went up is only a name, without an amount', () => {
    const bills = [one('2026-12-10', 'struja', 9000, 'bills'), ...['2026-11-10', '2026-10-10', '2026-09-10'].map((date) => one(date, 'struja', 6000, 'bills'))];
    const same = ['2026-12-05', '2026-11-05', '2026-10-05'].map((date, index) => one(date, 'voda', 2000 + index, 'bills'));
    const rent = [one('2026-12-01', 'kirija', 70_000, 'bills'), ...['2026-11-01', '2026-10-01'].map((date) => one(date, 'kirija', 50_000, 'bills'))];
    const result = ready([...quiet, ...bills, ...same, ...rent]);
    expect(result.billsToCheck).toEqual(['Struja']);
    expect(result.cuts).toEqual([]);
    expect(result.above).toEqual([]);
    expect(result.possible).toBe(0);
  });
});

describe('subscriptions and categories', () => {
  it('finds what comes every month with the same amount, and known names', () => {
    const monthly = ['2026-12-15', '2026-11-15', '2026-10-15'].map((date) => one(date, 'kablovska', 3900, 'entertainment'));
    const { cuts } = ready([...quiet, ...monthly, one('2026-12-20', 'netflix', 1954, 'entertainment')]);
    expect(cuts).toMatchObject([
      { kind: 'subscription', name: 'Kablovska', amount: 3900, max: 1 },
      { kind: 'subscription', name: 'Netflix', amount: 1954, max: 1 },
    ]);
    expect(savingOf(cuts[0]!, 1)).toBe(3900);
  });

  it('compares a category with its usual average, and never suggests more than half', () => {
    // Before: 100 KM in each of two blocks of 30 days. Now 170 KM, so 70 KM above.
    const before = [-40, -50, -70, -80].map((days) => one(addDays(TODAY, days), `majica ${days}`, 5000, 'shopping'));
    const now = [one(addDays(TODAY, -3), 'cipele', 12_000, 'shopping'), one(addDays(TODAY, -5), 'šal', 5000, 'shopping')];
    const old = Array.from({ length: 20 }, () => one(addDays(TODAY, -89), 'hljeb', 200, 'food'));
    const result = ready([...old, ...before, ...now]);
    expect(result.above).toEqual([{ category: 'shopping', amount: 17_000, usual: 10_000 }]);
    expect(result.cuts).toMatchObject([{ kind: 'category', category: 'shopping', name: null, amount: 17_000, usual: 10_000, max: 8, suggested: 7 }]);
    expect(savingOf(result.cuts[0]!, 7)).toBe(7000);
  });
});

describe('a break from the app', () => {
  const lunches = Array.from({ length: 25 }, (_, index) => one(addDays(TODAY, -index), 'ručak', 2000, 'food'));

  it('is not a month without spending', () => {
    const { above, cuts } = ready([one('2026-07-05', 'ručak', 1000, 'food'), ...lunches]);
    expect([above, cuts]).toEqual([[], []]);
    // 500 KM in each of the three blocks that were written down, and nothing in the other two.
    const steady = [-40, -100, -130].map((days) => one(addDays(TODAY, days), 'ručak', 50_000, 'food'));
    expect(ready([one(addDays(TODAY, -195), 'hljeb', 100, 'other'), ...steady, ...lunches]).above).toEqual([]);
  });

  it('still counts a written month without that category, but one that never cost anything has nothing to compare with', () => {
    const before = [one(addDays(TODAY, -40), 'cipele', 9000, 'shopping'), one(addDays(TODAY, -89), 'šal', 1000, 'shopping')];
    expect(ready([...before, ...lunches]).above).toEqual([]);
    expect(ready([...before, one(addDays(TODAY, -70), 'ručak', 1000, 'food'), ...lunches]).above).toEqual([{ category: 'food', amount: 50_000, usual: 500 }]);
  });

  it('still suggests spending less in a category that is new', () => {
    const before = [-40, -89].map((days) => one(addDays(TODAY, days), 'hljeb', 1000, 'food'));
    const list = Array.from({ length: 20 }, (_, index) => one(addDays(TODAY, -index), 'hljeb', 50, 'food'));
    const result = ready([...before, ...list, one(addDays(TODAY, -3), 'cipele', 40_000, 'shopping')]);
    expect(result.above).toEqual([]);
    expect(result.cuts).toMatchObject([{ kind: 'category', category: 'shopping', amount: 40_000, usual: 0, max: 20 }]);
  });
});

describe('facts about days', () => {
  it('compares weekends with workdays, and names the most expensive days', () => {
    // 26 December 2026 is a Saturday. 4 whole weeks: 8 weekend days and 20 workdays.
    const list = Array.from({ length: 28 }, (_, index) => one(addDays(TODAY, -index), index === 1 ? 'večera' : 'kafa', index % 7 < 2 ? 2000 : 500, 'drinks'));
    const { week, dearDays, cheapDays } = ready([...list, one('2026-12-24', 'pokloni', 9000), one('2026-12-24', 'kirija', 50_000, 'bills'), one(addDays(TODAY, -29), 'kafa', 100, 'drinks')]);
    expect(week).toEqual({ weekend: 2000, workday: 950, weeks: 4 }); // (20 × 5 + 90) ÷ 20 = 9,50
    expect(dearDays[0]).toEqual({ date: '2026-12-24', amount: 9500, item: 'pokloni', itemAmount: 9000, category: 'other' });
    expect([dearDays.length, cheapDays.length, cheapDays[0]?.amount]).toEqual([3, 3, 100]);
  });

  it('say nothing when a comparison would not be fair, or would show no difference', () => {
    const days = (weekend: number, workday: number, only: (date: string) => boolean = () => true) =>
      ready(Array.from({ length: 56 }, (_, index) => addDays(TODAY, -index)).filter(only).map((date) => one(date, 'kafa', weekday(date) >= 5 ? weekend : workday, 'drinks'))).week;
    expect(days(2000, 1000)).toMatchObject({ weekend: 2000, workday: 1000 });
    expect(days(2000, 1900)).toBeNull(); // 1 KM
    expect(days(20_000, 19_000)).toBeNull(); // 10 KM, but only 5 %
    // Almost everything on weekends: five workdays are too few to say what a workday costs.
    let workdays = 0;
    expect(days(2000, 1000, (date) => weekday(date) >= 5 || ++workdays <= 5)).toBeNull();
    // Many expenses on one Saturday are still only one day.
    const gifts = Array.from({ length: 12 }, (_, index) => one('2026-12-19', `poklon ${index}`, 4000));
    const coffees = Array.from({ length: 56 }, (_, index) => addDays(TODAY, -index)).filter((date) => weekday(date) < 5).map((date) => one(date, 'kafa', 200, 'drinks'));
    expect(ready([...gifts, ...coffees]).week).toBeNull();
    // Three days with expenses are not "the three most expensive ones".
    expect(ready([...Array.from({ length: 20 }, () => one('2026-12-01', 'kafa', 200, 'drinks')), one(addDays(TODAY, -40), 'kafa', 200, 'drinks'), one('2026-12-05', 'šal', 900, 'shopping')]).dearDays).toEqual([]);
  });
});

describe('the invented six months', () => {
  const rows = (space: 'private' | 'group', today: string) =>
    mockExpenses
      .filter((expense) => expense.space === space && expense.date <= today)
      .map(({ date, item, category, amount, currency }) => ({ date, item, category, amount: currency === 'EUR' ? eurCentsToFeninga(amount) : amount }));

  it('match the expenses exactly on any day, and cuts never overlap', () => {
    for (let today = '2026-08-05'; today <= '2026-12-31'; today = addDays(today, 4)) {
      const all = rows('private', today);
      const result = ready(all, today);
      expect(savingsFactsSchema.parse(result)).toEqual(result);
      const latest = all.filter(({ date }) => date >= result.from);
      const sum = latest.reduce((total, { amount }) => total + amount, 0);
      expect(result.total).toBe(sum);
      const allowed = latest.filter(({ category }) => category !== 'bills' && category !== 'health').reduce((total, { amount }) => total + amount, 0);
      expect(result.cuts.reduce((total, { amount }) => total + amount, 0)).toBeLessThanOrEqual(allowed);
      for (const cut of result.cuts) {
        expect(['bills', 'health']).not.toContain(cut.category);
        if (cut.kind === 'habit') expect(cut.amount).toBe(latest.filter((expense) => nameKey(expense.item) === cut.id && expense.category !== 'health' && expense.category !== 'bills').reduce((total, { amount }) => total + amount, 0));
        expect(savingOf(cut, cut.max)).toBeLessThanOrEqual(cut.amount);
        expect(cut.suggested).toBeLessThanOrEqual(cut.max);
      }
      expect(new Set(result.cuts.map(({ id }) => id)).size).toBe(result.cuts.length);
      expect(result.possible).toBe(applyChoices(result.cuts, result.cuts.map(({ id, suggested }) => ({ id, less: suggested }))).total);
    }
  });

  it('has a first plan that reaches the goal, and not much more', () => {
    const { cuts, possible } = ready(rows('private', TODAY));
    for (const goal of [1, 5000, 15_000, 30_000, possible]) {
      const { total } = applyChoices(cuts, planFor(cuts, goal));
      expect(total).toBeGreaterThanOrEqual(goal);
      expect(total - goal).toBeLessThan(4600); // less than the largest step
    }
    // A goal that is too high: everything we suggest, and no more.
    expect(applyChoices(cuts, planFor(cuts, 1_000_000)).total).toBe(possible);
    expect(applyChoices(cuts, planFor(cuts, null)).total).toBe(0);
  });

  it('says that the group has too little in July, and gives it a plan for its goal in December', () => {
    expect(facts(rows('group', '2026-07-20'), '2026-07-20').status).toBe('not_enough');
    const { cuts, possible, week } = ready(rows('group', TODAY));
    expect(new Set(cuts.map(({ kind }) => kind)).size).toBe(3);
    expect(possible).toBeGreaterThan(2 * MOCK_GOALS.group);
    expect(applyChoices(cuts, planFor(cuts, MOCK_GOALS.group)).total).toBeGreaterThanOrEqual(MOCK_GOALS.group);
    expect(week).not.toBeNull();
    // The private one: 61,37 and 60,32 KM a day is the same, so there is nothing to say.
    expect(ready(rows('private', TODAY)).week).toBeNull();
  });
});

it('ignores choices that are not in the list, and cuts them at the most that is possible', () => {
  const { cuts } = ready([...quiet, ...every(2, 15, 'kafa', 200, 'drinks')]);
  const { cuts: planned, total } = applyChoices(cuts, [{ id: 'kirija', less: 5 }, { id: cuts[0]!.id, less: 1000 }]);
  expect(planned).toMatchObject([{ less: cuts[0]!.max, saving: 3000 }]);
  expect(total).toBe(3000);
});

describe('the first suggestions on the page', () => {
  const { cuts } = ready([...quiet, ...every(2, 15, 'kafa', 200, 'drinks'), ...every(2, 15, 'burek', 400, 'food'), one('2026-12-20', 'netflix', 1954, 'entertainment')]);

  it('start with what the goal needs, and only as far as needed, then come the others with our usual suggestion', () => {
    const needed = new Map(planFor(cuts, 1000).map(({ id, less }) => [id, less]));
    const list = firstSuggestions(cuts, 1000);
    expect(list.map(({ cut }) => cut.name).toSorted()).toEqual(['Burek', 'Kafa', 'Netflix']);
    for (const { cut, less } of list) expect(less).toBe(needed.get(cut.id) || cut.suggested);
    const isNeeded = list.map(({ cut }) => needed.get(cut.id)! > 0);
    expect(isNeeded).toEqual([true, false, false]);
    expect(list[1]!.saving).toBeGreaterThanOrEqual(list[2]!.saving);
  });

  it('are our usual suggestions without a goal, and each saves something', () => {
    const list = firstSuggestions(cuts, null);
    for (const { cut, less } of list) expect(less).toBe(cut.suggested);
    expect(list.map(({ saving }) => saving)).toEqual(list.map(({ saving }) => saving).toSorted((a, b) => b - a));
    expect(list.every(({ saving }) => saving > 0)).toBe(true);
    expect(firstSuggestions([], 5000)).toEqual([]);
  });
});
