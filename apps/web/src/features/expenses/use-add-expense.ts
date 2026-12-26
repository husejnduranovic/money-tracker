'use client';

import { savedExpensesSchema, type Expense } from '@money-tracker/shared';
import { useRef, useState } from 'react';
import { useCurrentSpace, useMe } from '@/features/session/session';
import { failureCode, request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { refreshMe, refreshSpace } from '@/lib/use-api';
import { useToday } from '@/lib/use-today';
import { bs } from '@/text/bs';
import { emptyDraft, readDraft, type DraftProblems, type ExpenseDraft } from './expense-draft';

export function useAddExpense() {
  const { spaces } = useMe();
  const current = useCurrentSpace();
  const [spaceId, setSpaceId] = useState(current.id);
  // Until the user picks a date it is today, also when the form stays open past midnight.
  const [typed, setTyped] = useState<ExpenseDraft>(() => emptyDraft(''));
  const [datePicked, setDatePicked] = useState(false);
  const today = useToday();
  const draft = datePicked ? typed : { ...typed, date: today };
  const [problems, setProblems] = useState<DraftProblems & { space?: string }>({});
  const [saved, setSaved] = useState<Expense | null>(null);
  // One key per expense. Retries send the same one, so the API never saves it twice.
  const saveKey = useRef<string>(undefined);
  const { busy, error, run } = useAction();

  // Undefined if the user lost access while the form was open. Then they must choose again:
  // another space is never picked for them.
  const space = spaces.find(({ id }) => id === spaceId);

  function change(update: Partial<ExpenseDraft>) {
    setTyped((old) => ({ ...old, ...update }));
    if (update.date !== undefined) setDatePicked(true);
    setProblems((old) => {
      const left = { ...old };
      for (const field of Object.keys(update) as (keyof ExpenseDraft)[]) delete left[field];
      return left;
    });
  }

  function changeSpace(id: string) {
    setSpaceId(id);
    setProblems((old) => ({ ...old, space: undefined }));
  }

  /** Returns true when saved. On an error everything typed stays in the form. */
  async function submit(): Promise<boolean> {
    if (busy) return false;
    setSaved(null);
    const { input, problems: found } = readDraft(draft);
    if (!input || !space) {
      setProblems({ ...found, space: space ? undefined : bs.expenses.problems.space });
      return false;
    }
    return run(async () => {
      saveKey.current ??= crypto.randomUUID();
      try {
        const { expenses } = await request(
          savedExpensesSchema,
          `/spaces/${space.id}/expenses`,
          'POST',
          { saveKey: saveKey.current, rows: [input] },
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

  return { spaces, space, changeSpace, draft, change, problems, saved, busy, error, submit };
}
