'use client';

import { savedExpensesSchema, todayInSarajevo, type Expense } from '@money-tracker/shared';
import { useRef, useState } from 'react';
import { useCurrentSpace, useMe } from '@/features/session/session';
import { failureCode, request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { refreshMe, refreshSpace } from '@/lib/use-api';
import { bs } from '@/text/bs';
import { emptyDraft, readDraft, type DraftProblems, type ExpenseDraft } from './expense-draft';

export function useAddExpense() {
  const { spaces } = useMe();
  const current = useCurrentSpace();
  const [spaceId, setSpaceId] = useState(current.id);
  const [draft, setDraft] = useState<ExpenseDraft>(() => emptyDraft(todayInSarajevo()));
  const [problems, setProblems] = useState<DraftProblems & { space?: string }>({});
  const [saved, setSaved] = useState<Expense | null>(null);
  // One key per expense. Retries send the same one, so the API never saves it twice.
  const saveKey = useRef<string>(undefined);
  const { busy, error, run } = useAction();

  // Undefined if the user lost access while the form was open. Then they must choose again:
  // another space is never picked for them.
  const space = spaces.find(({ id }) => id === spaceId);

  function change(update: Partial<ExpenseDraft>) {
    setDraft((old) => ({ ...old, ...update }));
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
      setDraft((old) => emptyDraft(old.date)); // several expenses often share a date
      void refreshSpace(space.id);
      void refreshMe(); // this is now the current space
    });
  }

  return { spaces, space, changeSpace, draft, change, problems, saved, busy, error, submit };
}
