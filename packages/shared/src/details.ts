import { z } from 'zod';
import { calendarDateSchema, countDays } from './dates.js';
import { categorySchema, expenseSchema } from './expenses.js';
import { comparedDaySchema, usualDay, type DailyExpense } from './patterns.js';

// What a number is made of: exactly the expenses that add up to it. The API and the demo use the same code.

/** The longest range that a number in the app is made of is 12 weeks, on Uštedi. */
export const MAX_DETAIL_DAYS = 92;

export const detailsFiltersSchema = z
  .strictObject({ from: calendarDateSchema, until: calendarDateSchema, category: categorySchema.optional() })
  .refine(({ from, until }) => from <= until && countDays(from, until) <= MAX_DETAIL_DAYS);
export type DetailsFilters = z.infer<typeof detailsFiltersSchema>;

export const detailsSchema = z.object({
  /** The largest first. */
  expenses: z.array(expenseSchema),
  total: z.int(),
  /** Only for a single day: beside a usual one. Empty when there is nothing fair to compare. */
  usual: comparedDaySchema.nullable(),
});
export type Details = z.infer<typeof detailsSchema>;

/** The code of a cut (see cutCode), never its name: this stands in an address. */
export const cutFiltersSchema = z.strictObject({ id: z.string().regex(/^[0-9a-z]{1,20}$/) });

interface Counted extends DailyExpense {
  id: string;
}

const sum = (list: readonly { amount: number }[]) => list.reduce((total, { amount }) => total + amount, 0);

/** "expenses" are already the right ones. "earlier" is only for a single day. */
export function detailsOf<One extends Counted>(expenses: readonly One[], earlier: readonly DailyExpense[] | null): { expenses: One[]; total: number; usual: Details['usual'] } {
  return {
    expenses: expenses.toSorted((a, b) => b.amount - a.amount || b.date.localeCompare(a.date) || a.id.localeCompare(b.id)),
    total: sum(expenses),
    usual: earlier && usualDay(expenses, earlier),
  };
}
