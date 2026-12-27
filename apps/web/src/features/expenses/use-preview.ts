'use client';

import {
  formatKm,
  savedExpensesSchema,
  type Expense,
  type ExpenseInput,
  type SpaceSummary,
  type SuggestedExpense,
} from '@money-tracker/shared';
import { useRef, useState } from 'react';
import { failureCode, request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { refreshMe, refreshSpace } from '@/lib/use-api';
import { bs } from '@/text/bs';
import {
  draftOfSuggestion,
  readDraft,
  totalOf,
  type DraftProblems,
  type ExpenseDraft,
} from './expense-draft';

export interface PreviewRow {
  id: number;
  draft: ExpenseDraft;
  problems: DraftProblems;
  /** How the amount was calculated. Disappears when the user changes the amount. */
  amountNote?: string;
}

function toRow(suggestion: SuggestedExpense, id: number): PreviewRow {
  const { calculation, currency } = suggestion;
  const price = calculation && formatKm(calculation.price).replace('KM', bs.expenses.currencies[currency]);
  return {
    id,
    ...draftOfSuggestion(suggestion),
    amountNote:
      calculation && price
        ? bs.add.calculation(calculation.quantity.replace('.', ','), price)
        : undefined,
  };
}

/** The suggested expenses, which the user corrects and confirms. Only then are they saved. */
export function usePreview(suggestions: SuggestedExpense[], space: SpaceSummary | undefined) {
  const [rows, setRows] = useState(() => suggestions.map(toRow));
  // One key per preview. Retries and double-clicks send the same one, so nothing is saved twice.
  const saveKey = useRef<string>(undefined);
  const { busy, error, run } = useAction();

  function change(id: number, update: Partial<ExpenseDraft>) {
    setRows((old) =>
      old.map((row) => {
        if (row.id !== id) return row;
        const problems = { ...row.problems };
        for (const field of Object.keys(update) as (keyof ExpenseDraft)[]) delete problems[field];
        const recalculated = update.amount !== undefined || update.currency !== undefined;
        return {
          ...row,
          draft: { ...row.draft, ...update },
          problems,
          amountNote: recalculated ? undefined : row.amountNote,
        };
      }),
    );
  }

  function remove(id: number) {
    setRows((old) => old.filter((row) => row.id !== id));
  }

  /** Returns what was saved, or null. On an error everything stays in the preview. */
  async function save(): Promise<Expense[] | null> {
    const inputs: ExpenseInput[] = [];
    const checked = rows.map((row) => {
      const { input, problems } = readDraft(row.draft);
      if (input) inputs.push(input);
      return { ...row, problems: problems ?? {} };
    });
    setRows(checked);
    if (inputs.length !== rows.length || !space) return null;

    let saved: Expense[] | null = null;
    await run(async () => {
      saveKey.current ??= crypto.randomUUID();
      const body = { saveKey: saveKey.current, source: 'text', rows: inputs };
      try {
        const path = `/spaces/${space.id}/expenses`;
        saved = (await request(savedExpensesSchema, path, 'POST', body)).expenses;
      } catch (failure) {
        // An earlier try did succeed. The message says so; saving again makes new expenses.
        if (failureCode(failure) === 'already_saved') {
          saveKey.current = undefined;
          void refreshSpace(space.id);
        }
        throw failure;
      }
      void refreshSpace(space.id);
      void refreshMe(); // this is now the current space
    });
    return saved;
  }

  return { rows, change, remove, ...totalOf(rows.map(({ draft }) => draft)), busy, error, save };
}
