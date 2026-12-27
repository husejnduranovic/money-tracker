'use client';

import { savedExpensesSchema, type Expense, type SpaceSummary } from '@money-tracker/shared';
import { useRef, useState } from 'react';
import { failureCode, request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { useMe } from '@/features/session/session';
import { refreshMe, refreshSpace } from '@/lib/use-api';
import { useToday } from '@/lib/use-today';
import { emptyDraft, readDraft, type DraftProblems, type ExpenseDraft } from './expense-draft';

/** The manual form for one expense. */
export function useManualExpense(space: SpaceSummary | undefined) {
  // Until the user picks a date it is today, also when the form stays open past midnight.
  const [typed, setTyped] = useState<ExpenseDraft>(() => emptyDraft(''));
  const [datePicked, setDatePicked] = useState(false);
  const today = useToday();
  const draft = datePicked ? typed : { ...typed, date: today };
  const [problems, setProblems] = useState<DraftProblems>({});
  const [saved, setSaved] = useState<Expense | null>(null);
  // One key per expense. Retries send the same one, so the API never saves it twice.
  const saveKey = useRef<string>(undefined);
  const { id: openedBy } = useMe();
  const { busy, error, run } = useAction();

  function change(update: Partial<ExpenseDraft>) {
    setTyped((old) => ({ ...old, ...update }));
    if (update.date !== undefined) setDatePicked(true);
    setProblems((old) => {
      const left = { ...old };
      for (const field of Object.keys(update) as (keyof ExpenseDraft)[]) delete left[field];
      return left;
    });
  }

  /** Returns true when saved. On an error everything typed stays in the form. */
  async function submit(): Promise<boolean> {
    if (busy) return false;
    setSaved(null);
    const { input, problems: found } = readDraft(draft);
    if (!input || !space) {
      setProblems(found ?? {});
      return false;
    }
    return run(async () => {
      saveKey.current ??= crypto.randomUUID();
      try {
        const { expenses } = await request(
          savedExpensesSchema,
          `/spaces/${space.id}/expenses`,
          'POST',
          { saveKey: saveKey.current, openedBy, rows: [input] },
        );
        setSaved(expenses[0] ?? null);
      } catch (failure) {
        // An earlier try did succeed. The message says so; saving again makes a new expense.
        if (failureCode(failure) === 'already_saved') {
          saveKey.current = undefined;
          void refreshSpace(space.id);
        }
        throw failure;
      }
      saveKey.current = undefined;
      setTyped((old) => emptyDraft(old.date)); // a picked date stays, for several from the same day
      void refreshSpace(space.id);
      void refreshMe(); // this is now the current space
    });
  }

  return { draft, change, problems, saved, clearSaved: () => setSaved(null), busy, error, submit };
}
