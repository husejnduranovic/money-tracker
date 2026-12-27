import { cleanName, simplify, type Expense } from '@money-tracker/shared';

/** The expenses of each day together, in the order they came. */
export function groupByDay(expenses: Expense[]): [string, Expense[]][] {
  const days = new Map<string, Expense[]>();
  for (const expense of expenses) days.set(expense.date, [...(days.get(expense.date) ?? []), expense]);
  return [...days];
}

export const sumOf = (expenses: Expense[]) => expenses.reduce((sum, { amount }) => sum + amount, 0);

/** True when the shown name or the typed words have every word of the search, also as a part of a word. Capital letters and the marks on č, ć, š, ž and đ don't matter. */
export const isFound = (item: string, search: string) => {
  const name = simplify(`${cleanName(item)} ${item}`);
  return simplify(search).split(/\s+/).every((word) => name.includes(word));
};
