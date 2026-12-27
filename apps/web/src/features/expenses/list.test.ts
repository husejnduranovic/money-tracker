import { expect, it } from 'vitest';
import type { Expense } from '@money-tracker/shared';
import { groupByDay, isFound, sumOf } from './list';

const one = (date: string, amount: number) => ({ id: `${date} ${amount}`, date, amount }) as Expense;

it('puts the expenses of a day together and adds them up', () => {
  const days = groupByDay([one('2026-12-27', 300), one('2026-12-26', 1400), one('2026-12-26', 4000)]);
  expect(days.map(([date, list]) => [date, sumOf(list)])).toEqual([['2026-12-27', 300], ['2026-12-26', 5400]]);
});

it.each([
  ['Čaj od nane', 'caj', true],
  ['Čaj od nane', 'NANE čaj', true],
  ['Đevrek', 'dev', true],
  ['Kafa', 'kafa mlijeko', false],
  ['Kafa', '  ', true],
])('%j with the search %j', (item, search, found) => expect(isFound(item, search)).toBe(found));
