import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { expenseFiltersSchema, expenseInputSchema } from './expenses.js';

const expense = { item: 'Kafa', category: 'drinks', date: '2026-12-24', amount: 200, currency: 'BAM' };
const accepts = (change: object) => expenseInputSchema.safeParse({ ...expense, ...change }).success;

beforeEach(() => {
  vi.useFakeTimers();
  vi.setSystemTime('2026-12-24T23:30:00Z'); // already the 25th in Sarajevo
});
afterEach(() => vi.useRealTimers());

describe('expenseInputSchema', () => {
  it('accepts a normal expense and trims the item', () => {
    expect(expenseInputSchema.parse({ ...expense, item: '  Kafa ' })).toEqual(expense);
  });

  it('allows today in Sarajevo, but not tomorrow', () => {
    expect(accepts({ date: '2026-12-25' })).toBe(true);
    expect(accepts({ date: '2026-12-26' })).toBe(false);
  });

  it.each([0, -100, 12.5, 100_000_001, '200', null])('rejects the amount %j', (amount) => {
    expect(accepts({ amount })).toBe(false);
  });

  it.each(['', '   ', 'a'.repeat(121), 'dva\nreda', 'nula\u0000'])('rejects the item %j', (item) => {
    expect(accepts({ item })).toBe(false);
  });

  it('rejects other currencies, unknown categories and extra fields', () => {
    expect(accepts({ currency: 'USD' })).toBe(false);
    expect(accepts({ category: 'rent' })).toBe(false);
    expect(accepts({ createdById: '01900000-0000-7000-8000-000000000000' })).toBe(false);
  });
});

describe('expenseFiltersSchema', () => {
  it.each([{ month: '2026-13' }, { month: '1999-12' }, { limit: '101' }, { after: 'x' }, { spaceId: 'x' }])(
    'rejects %j',
    (filters) => {
      expect(expenseFiltersSchema.safeParse(filters).success).toBe(false);
    },
  );
});
