import {
  amountToInput,
  eurCentsToFeninga,
  expenseInputSchema,
  formatKm,
  MAX_AMOUNT,
  parseAmount,
  type Category,
  type Currency,
  type Expense,
  type ExpenseInput,
  type SuggestedExpense,
} from '@money-tracker/shared';
import { bs } from '@/text/bs';

/** What is in the form, exactly as typed. */
export interface ExpenseDraft {
  item: string;
  amount: string;
  currency: Currency;
  category: Category | '';
  date: string;
}

export type DraftProblems = Partial<Record<keyof ExpenseDraft, string>>;

export function emptyDraft(date: string): ExpenseDraft {
  return { item: '', amount: '', currency: 'BAM', category: '', date };
}

export function draftOf(expense: Expense): ExpenseDraft {
  return {
    item: expense.item,
    amount: amountToInput(expense.originalAmount),
    currency: expense.originalCurrency,
    category: expense.category,
    date: expense.date,
  };
}

/** A row of the preview, and what the user must fill in because it wasn't said or isn't clear. */
export function draftOfSuggestion(suggestion: SuggestedExpense): {
  draft: ExpenseDraft;
  problems: DraftProblems;
} {
  const { item, amount, currency, category, date, otherCurrency, unconfirmed } = suggestion;
  const draft: ExpenseDraft = {
    item,
    amount: amount === null ? '' : amountToInput(amount),
    currency,
    category,
    date: date ?? '',
  };
  const problems = { ...readDraft(draft).problems };
  const text = bs.add.problems;
  if (amount === null) {
    problems.amount = otherCurrency ? text.otherCurrency : unconfirmed ? text.unconfirmed : text.amount;
  }
  if (date === null) problems.date = text.date;
  return { draft, problems };
}

/** "60; 2,50", from hundredths. Each number once. */
export function writtenNumbers(hundredths: number[]): string {
  return [...new Set(hundredths)].map((number) => amountToInput(number).replace(/,00$/, '')).join('; ');
}

/** The amount in feninga as we understood it. Null when it isn't clear. */
function feningaOf({ amount, currency }: ExpenseDraft): number | null {
  const parsed = parseAmount(amount);
  if (parsed === null || parsed < 1 || parsed > MAX_AMOUNT) return null;
  return currency === 'EUR' ? eurCentsToFeninga(parsed) : parsed;
}

/** The KM amount as we understood it, shown while typing. Null when it isn't clear. */
export function understoodAmount(draft: ExpenseDraft): string | null {
  const feninga = feningaOf(draft);
  return feninga === null ? null : formatKm(feninga);
}

/** The sum of all rows with a clear amount, and whether some rows are missing from it. */
export function totalOf(drafts: ExpenseDraft[]): { total: string; complete: boolean } {
  const amounts = drafts.map(feningaOf);
  const sum = amounts.reduce<number>((total, amount) => total + (amount ?? 0), 0);
  return { total: formatKm(sum), complete: !amounts.includes(null) };
}

function amountProblem(text: string): string {
  if (text.trim() === '') return bs.expenses.problems.amountMissing;
  const parsed = parseAmount(text);
  return parsed !== null && parsed > MAX_AMOUNT
    ? bs.expenses.problems.amountTooLarge
    : bs.expenses.problems.amount;
}

/** Turns the form into an expense, or says what to fix. Uses the same rules as the API. */
export function readDraft(
  draft: ExpenseDraft,
): { input: ExpenseInput; problems: null } | { input: null; problems: DraftProblems } {
  const result = expenseInputSchema.safeParse({ ...draft, amount: parseAmount(draft.amount) });
  if (result.success) return { input: result.data, problems: null };
  const wrong = new Set(result.error.issues.map((issue) => issue.path[0]));
  const problems: DraftProblems = {};
  if (wrong.has('item')) problems.item = bs.expenses.problems.item;
  if (wrong.has('amount')) problems.amount = amountProblem(draft.amount);
  if (wrong.has('category')) problems.category = bs.expenses.problems.category;
  if (wrong.has('date')) problems.date = bs.expenses.problems.date;
  return { input: null, problems };
}
