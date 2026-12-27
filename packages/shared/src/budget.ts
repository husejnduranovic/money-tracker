import { z } from 'zod';
import { daysInMonth, monthOf } from './dates.js';

// The monthly budget, by the rules in step 3 of docs/plan.md. Only whole feninga, always rounded down, so that the
// app never says that someone can spend more than there is.

export const budgetSchema = z.object({
  /** The whole budget of the month, and the part of it that should be left over. */
  amount: z.int().positive(),
  goal: z.int().nonnegative(),
  spent: z.int().nonnegative(),
  /** Today is one of them. */
  daysLeft: z.int().positive(),
  /** What today started with. It stays the same all day. */
  limit: z.int().nonnegative(),
  state: z.discriminatedUnion('kind', [
    z.object({ kind: z.literal('left'), today: z.int().nonnegative() }),
    /** Over the limit of today. "tomorrow" is the new amount for a day, or empty on the last day of the month. */
    z.object({ kind: z.literal('over'), by: z.int().positive(), tomorrow: z.int().positive().nullable() }),
    /** Within the budget, but only the part for the savings goal is left, or less. */
    z.object({ kind: z.literal('goal'), left: z.int().positive() }),
    z.object({ kind: z.literal('spent'), by: z.int().nonnegative() }),
  ]),
});
export type Budget = z.infer<typeof budgetSchema>;

const share = (amount: number, days: number) => (amount <= 0 ? 0 : (amount - (amount % days)) / days);

export function budgetOf({ amount, goal, spent, spentToday, today }: { amount: number; goal: number; spent: number; spentToday: number; today: string }): Budget {
  const daysLeft = daysInMonth(monthOf(today)) - Number(today.slice(8)) + 1;
  const free = amount - goal - spent;
  const limit = share(free + spentToday, daysLeft);
  const tomorrow = daysLeft === 1 ? null : share(free, daysLeft - 1);
  const state: Budget['state'] =
    spent >= amount
      ? { kind: 'spent', by: spent - amount }
      : limit > 0 && spentToday <= limit
        ? { kind: 'left', today: limit - spentToday }
        : // On the last day there is nothing to plan any more, so it only says how much it is over.
          limit > 0 && tomorrow !== 0
          ? { kind: 'over', by: spentToday - limit, tomorrow }
          : { kind: 'goal', left: amount - spent };
  return { amount, goal, spent, daysLeft, limit, state };
}
