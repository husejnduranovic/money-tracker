import type { Expense } from '@money-tracker/shared';

/** The expenses of each day together, in the order they came. */
export function groupByDay(expenses: Expense[]): [string, Expense[]][] {
  const days = new Map<string, Expense[]>();
  for (const expense of expenses) days.set(expense.date, [...(days.get(expense.date) ?? []), expense]);
  return [...days];
}

export const sumOf = (expenses: Expense[]) => expenses.reduce((sum, { amount }) => sum + amount, 0);

/** Capital letters and the marks on č, ć, š, ž and đ don't matter: "caj" finds "Čaj". */
const simplify = (text: string) => text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd');

/** True when the name has every word of the search, also as a part of a word. */
export const isFound = (item: string, search: string) => {
  const name = simplify(item);
  return simplify(search).split(/\s+/).every((word) => name.includes(word));
};
