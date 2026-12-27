'use client';

import { expenseSchema, type Expense } from '@money-tracker/shared';
import { useState } from 'react';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { request } from '@/lib/api';
import { useAction } from '@/lib/use-action';
import { bs } from '@/text/bs';
import { draftOf, readDraft, type DraftProblems } from './expense-draft';
import { ExpenseFields } from './expense-fields';

/** Takes the place of the expense in the list until it is saved or cancelled. */
export function EditExpense({
  expense,
  onDone,
  onDelete,
  onCancel,
}: {
  expense: Expense;
  onDone: () => void;
  /** Asks first. */
  onDelete: () => void;
  onCancel: () => void;
}) {
  const [draft, setDraft] = useState(() => draftOf(expense));
  const [problems, setProblems] = useState<DraftProblems>({});
  const { busy, error, run } = useAction();

  async function submit() {
    const { input, problems: found } = readDraft(draft);
    setProblems(found ?? {});
    if (!input) return;
    const done = await run(async () => {
      await request(expenseSchema, `/expenses/${expense.id}`, 'PATCH', input);
    });
    if (done) onDone();
  }

  return (
    <form
      noValidate
      aria-label={bs.expenses.editTitle}
      className="flex flex-col gap-4 p-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <ExpenseFields
        draft={draft}
        problems={problems}
        onChange={(change) => setDraft((old) => ({ ...old, ...change }))}
      />
      <ErrorMessage error={error} />
      <div className="flex flex-wrap gap-2">
        <Button type="submit" disabled={busy}>
          {busy ? bs.common.saving : bs.common.save}
        </Button>
        <Button type="button" variant="outline" disabled={busy} onClick={onCancel}>
          {bs.common.cancel}
        </Button>
        <Button type="button" variant="destructive" className="ml-auto" disabled={busy} onClick={onDelete}>
          {bs.common.delete}
        </Button>
      </div>
    </form>
  );
}
