import { describe, expect, it } from 'vitest';
import { addMonths } from '../dates.js';
import { expenseInputSchema } from '../expenses.js';
import { eurCentsToFeninga } from '../money.js';
import { MOCK_FIRST_DAY, MOCK_LAST_DAY, mockExpenses } from './index.js';

const months = Array.from({ length: 6 }, (_, index) => addMonths('2026-07', index));
const km = (list: typeof mockExpenses) => list.reduce((sum, { amount, currency }) => sum + (currency === 'EUR' ? eurCentsToFeninga(amount) : amount), 0);
const inMonth = (month: string, space = 'private') => mockExpenses.filter((one) => one.space === space && one.date.startsWith(month));

describe('the invented six months', () => {
  it('cost 2.600 to 3.200 KM a month, and more in the one with the holiday', () => {
    const totals = Object.fromEntries(months.map((month) => [month, km(inMonth(month)) / 100]));
    const { '2026-08': august = 0, ...others } = totals;
    for (const total of Object.values(others)) {
      expect(total).toBeGreaterThanOrEqual(2600);
      expect(total).toBeLessThanOrEqual(3200);
    }
    expect(august).toBeGreaterThan(3600);
  });

  it('can all be saved in the real app', () => {
    for (const { item, category, date, amount, currency } of mockExpenses) {
      // The end of December may still be in the future, and the app refuses only that.
      expect(expenseInputSchema.safeParse({ item, category, date: date > '2026-12-01' ? '2026-12-01' : date, amount, currency }).success).toBe(true);
      expect(date >= MOCK_FIRST_DAY && date <= MOCK_LAST_DAY).toBe(true);
    }
  });

  it('have every category, some euros, and a group with two people in every month', () => {
    expect(new Set(inMonth('2026-12').map(({ category }) => category)).size).toBe(9);
    expect(mockExpenses.filter(({ currency }) => currency === 'EUR').length).toBeGreaterThan(20);
    for (const month of months) expect(new Set(inMonth(month, 'group').map(({ by }) => by))).toEqual(new Set(['me', 'partner']));
  });
});
