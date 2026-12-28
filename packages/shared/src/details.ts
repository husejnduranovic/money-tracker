import { z } from 'zod';
import { addDays, countDays } from './dates.js';
import { calendarDateSchema, categorySchema, expenseSchema, type Category } from './expenses.js';
import { median } from './money.js';
import { isRentOrBill } from './savings.js';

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
  /**
   * Only for a single day: what it cost and what a usual day costs, both without rent, loans and bills. Empty when
   * there is too little to compare with, or nothing else was bought that day. "without" says if something was
   * really left out.
   */
  usual: z.object({ day: z.int(), usual: z.int(), without: z.boolean() }).nullable(),
});
export type Details = z.infer<typeof detailsSchema>;

/** The code of a cut (see cutCode), never its name: this stands in an address. */
export const cutFiltersSchema = z.strictObject({ id: z.string().regex(/^[0-9a-z]{1,20}$/) });

export const USUAL_DAYS_BACK = 90;
const ENOUGH_TO_COMPARE = 5; // days with expenses

interface Counted {
  id: string;
  date: string;
  category: Category;
  item: string;
  amount: number;
}

/** Which earlier days a day is compared with. */
export const usualRange = (date: string) => ({ from: addDays(date, -USUAL_DAYS_BACK), until: addDays(date, -1) });

/**
 * "Usual" is the middle one of the earlier days on which something was written down. Days without anything don't
 * count, because nobody knows if they were cheap or just forgotten.
 */
export function usualDay(day: readonly Omit<Counted, 'id'>[], earlier: readonly Omit<Counted, 'id'>[]): Details['usual'] {
  const own = sum(day.filter((one) => !isRentOrBill(one)));
  const days = new Map<string, number>();
  for (const one of earlier) if (!isRentOrBill(one)) days.set(one.date, (days.get(one.date) ?? 0) + one.amount);
  if (own === 0 || days.size < ENOUGH_TO_COMPARE) return null;
  return { day: own, usual: median([...days.values()]), without: [...day, ...earlier].some(isRentOrBill) };
}

const sum = (list: readonly { amount: number }[]) => list.reduce((total, { amount }) => total + amount, 0);

/** "expenses" are already the right ones. "earlier" is only for a single day. */
export function detailsOf<One extends Counted>(expenses: readonly One[], earlier: readonly Omit<Counted, 'id'>[] | null): { expenses: One[]; total: number; usual: Details['usual'] } {
  return {
    expenses: expenses.toSorted((a, b) => b.amount - a.amount || b.date.localeCompare(a.date) || a.id.localeCompare(b.id)),
    total: sum(expenses),
    usual: earlier && usualDay(expenses, earlier),
  };
}
