import { eurCentsToFeninga, type Category, type ExpenseInput } from '@money-tracker/shared';
import { inMonth, newestFirst, type DemoExpense, type DemoSpaceId } from './data';

// Changes to the list of the demo. It exists only in the memory of the open page.

/** What the form gives, as an expense of the demo. Amounts are always kept in feninga. */
export function toDemoExpense({ item, category, date, amount, currency }: ExpenseInput, id: string, space: DemoSpaceId = 'privatno', by?: string): DemoExpense {
  return { id, space, by, item, category, date, amount: currency === 'EUR' ? eurCentsToFeninga(amount) : amount };
}

export const replace = (list: DemoExpense[], changed: DemoExpense) => list.map((expense) => (expense.id === changed.id ? changed : expense));

export const without = (list: DemoExpense[], id: string) => list.filter((expense) => expense.id !== id);

/** Puts a deleted expense back where it was. If it is there again already, nothing changes. */
export const putBack = (list: DemoExpense[], expense: DemoExpense, index: number) =>
  list.some(({ id }) => id === expense.id) ? list : [...list.slice(0, index), expense, ...list.slice(index)];

/** The expenses of a month and category, by day, newest first. */
export function byDay(list: DemoExpense[], month: string, category: Category | ''): [date: string, expenses: DemoExpense[]][] {
  const days = new Map<string, DemoExpense[]>();
  for (const expense of newestFirst(inMonth(list, month))) {
    if (category === '' || expense.category === category) days.set(expense.date, [...(days.get(expense.date) ?? []), expense]);
  }
  return [...days];
}
