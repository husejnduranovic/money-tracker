'use client';

import { savedExpensesSchema, type Expense, type SpaceSummary, type SuggestedExpense } from '@money-tracker/shared';
import { useRef } from 'react';
import { failureCode, request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { useMe } from '@/features/session/session';
import { refreshMe, refreshSpace } from '@/lib/use-api';
import { useRows } from './use-rows';
import type { SavedRow } from './wrong-readings';

export interface Saved {
  expenses: Expense[];
  rows: SavedRow[];
}

/** The suggested expenses, which the user corrects and confirms. Only then are they saved. */
export function usePreview(suggestions: SuggestedExpense[], space: SpaceSummary | undefined) {
  const rows = useRows(suggestions);
  // One key per preview. Retries and double-clicks send the same one, so nothing is saved twice.
  const saveKey = useRef<string>(undefined);
  const { id: openedBy } = useMe();
  const { busy, error, run } = useAction();

  /** Returns what was saved, and what each row was before, or null. On an error everything stays in the preview. */
  async function save(): Promise<Saved | null> {
    const inputs = rows.check();
    if (!inputs || !space) return null;

    let saved: Expense[] | null = null;
    await run(async () => {
      saveKey.current ??= crypto.randomUUID();
      const body = { saveKey: saveKey.current, openedBy, source: 'text', rows: inputs };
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
    const of = (index: number) => suggestions[rows.rows[index]!.id]!; // a row keeps the number of its suggestion
    return saved && { expenses: saved, rows: inputs.map((input, index) => ({ suggested: of(index), saved: input })) };
  }

  return { rows, busy, error, save };
}
