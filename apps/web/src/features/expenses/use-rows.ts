'use client';

import { formatKm, type ExpenseInput, type SuggestedExpense } from '@money-tracker/shared';
import { useState } from 'react';
import { bs } from '@/text/bs';
import { draftOfSuggestion, readDraft, totalOf, type DraftProblems, type ExpenseDraft } from './expense-draft';

export interface ResultRow {
  id: number;
  draft: ExpenseDraft;
  problems: DraftProblems;
  /** How the amount was calculated. Disappears when the user changes the amount. */
  amountNote?: string;
  /** It isn't clear that this money was spent, so the row asks. */
  maybeNotSpent: boolean;
  /** The amount wasn't clear, so the row has a field for it. It stays while the user types. */
  askAmount: boolean;
  /** All fields are shown, not only the summary. */
  open: boolean;
}

/** Something other than the amount must be filled in, and only the open row has a field for that. */
const needsFields = ({ item, category, date, currency }: DraftProblems) => Boolean(item ?? category ?? date ?? currency);

/** "12,50 KM" or "12,50 EUR", as it was said. */
export const amountIn = (amount: number, currency: SuggestedExpense['currency']) => formatKm(amount).replace('KM', bs.expenses.currencies[currency]);

export function toRow(suggestion: SuggestedExpense, id: number): ResultRow {
  const { calculation, currency, maybeNotSpent } = suggestion;
  const price = calculation && amountIn(calculation.price, currency);
  const { draft, problems } = draftOfSuggestion(suggestion);
  return {
    id,
    draft,
    problems,
    amountNote: calculation && price ? bs.add.calculation(calculation.quantity.replace('.', ','), price) : undefined,
    maybeNotSpent,
    askAmount: problems.amount !== undefined,
    open: needsFields(problems),
  };
}

export function changeRow(row: ResultRow, update: Partial<ExpenseDraft>): ResultRow {
  const problems = { ...row.problems };
  for (const field of Object.keys(update) as (keyof ExpenseDraft)[]) delete problems[field];
  const recalculated = update.amount !== undefined || update.currency !== undefined;
  return { ...row, draft: { ...row.draft, ...update }, problems, amountNote: recalculated ? undefined : row.amountNote };
}

/** Marks what is wrong. A row whose problem has no visible field opens. */
export function checkRow(row: ResultRow): { row: ResultRow; input: ExpenseInput | null } {
  const { input, problems: found } = readDraft(row.draft);
  const problems = found ?? {};
  const open = row.open || needsFields(problems) || (problems.amount !== undefined && !row.askAmount);
  return { input, row: { ...row, problems, open } };
}

/** Opens a row, or closes it if everything in it is right. */
export function toggleRow(row: ResultRow): ResultRow {
  if (!row.open) return { ...row, open: true };
  const { input, row: checked } = checkRow(row);
  return input ? { ...checked, open: false, askAmount: false } : checked;
}

/** The suggested expenses as rows that can be corrected. Used by the real preview and by the demo. */
export function useRows(suggestions: SuggestedExpense[]) {
  const [rows, setRows] = useState(() => suggestions.map(toRow));
  const at = (id: number, next: (row: ResultRow) => ResultRow) => setRows((old) => old.map((row) => (row.id === id ? next(row) : row)));

  return {
    rows,
    change: (id: number, update: Partial<ExpenseDraft>) => at(id, (row) => changeRow(row, update)),
    toggle: (id: number) => at(id, toggleRow),
    remove: (id: number) => setRows((old) => old.filter((row) => row.id !== id)),
    /** All rows, ready to save. Null if something must still be fixed, and then it is marked. */
    check: (): ExpenseInput[] | null => {
      const checked = rows.map(checkRow);
      setRows(checked.map(({ row }) => row));
      const inputs = checked.flatMap(({ input }) => input ?? []);
      return inputs.length === rows.length ? inputs : null;
    },
    ...totalOf(rows.map(({ draft }) => draft)),
  };
}

export type Rows = ReturnType<typeof useRows>;
