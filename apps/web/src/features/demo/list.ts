import { eurCentsToFeninga, type ExpenseInput } from '@money-tracker/shared';
import { ME, type DemoExpense, type DemoSpaceId } from './data';

// Changes to the list of the demo. It exists only in the memory of the open page.

/** What the form gives, as an expense of the demo. Amounts are always kept in feninga. */
export function toDemoExpense({ item, category, date, amount, currency }: ExpenseInput, id: string, spaceId: DemoSpaceId = 'privatno'): DemoExpense {
  return { id, spaceId, item, category, date, amount: currency === 'EUR' ? eurCentsToFeninga(amount) : amount, originalAmount: amount, originalCurrency: currency, createdBy: ME, canEdit: true };
}

export const replace = (list: DemoExpense[], changed: DemoExpense) => list.map((expense) => (expense.id === changed.id ? changed : expense));

export const without = (list: DemoExpense[], id: string) => list.filter((expense) => expense.id !== id);
