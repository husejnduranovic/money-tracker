'use client';

import { formatDate, type Expense, type ExpenseInput } from '@money-tracker/shared';
import { useState } from 'react';
import { BigAmount } from '@/components/app/amount';
import { ErrorMessage } from '@/components/message';
import { Button } from '@/components/ui/button';
import { useAction } from '@/lib/use-action';
import { bs } from '@/text/bs';
import { draftOf, readDraft, type DraftProblems } from './expense-draft';
import { ExpenseFields } from './expense-fields';
import { typedNote } from './use-editor';

/** Small and quiet: only here people see again exactly what they typed. */
function Typed({ item }: { item: string }) {
  const note = typedNote(item);
  return note && <p className="text-[0.875rem] leading-5 text-muted-foreground wrap-anywhere">{note}</p>;
}

/** Takes the place of the expense in the list until it is saved or cancelled. */
export function EditExpense({
  expense,
  onSave,
  onDone,
  onDelete,
  onCancel,
}: {
  expense: Expense;
  onSave: (input: ExpenseInput) => Promise<unknown>;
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
    if (await run(async () => void (await onSave(input)))) onDone();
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
      <Typed item={expense.item} />
      <ExpenseFields draft={draft} problems={problems} onChange={(change) => setDraft((old) => ({ ...old, ...change }))} />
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

/** An expense that someone else in the group added: what there is to know about it, without fields. */
export function ExpenseNote({ expense, onClose }: { expense: Expense; onClose: () => void }) {
  return (
    <div className="flex flex-col items-start gap-2 p-4 sm:p-5">
      <BigAmount amount={expense.amount} className="text-[1.75rem]" />
      <p className="text-[0.9375rem] leading-6">
        {formatDate(expense.date)} · {bs.categories[expense.category]}
      </p>
      <p className="text-[0.9375rem] leading-6 text-muted-foreground">{bs.expenses.addedBy(expense.createdBy?.name ?? bs.common.formerMember)}</p>
      <Typed item={expense.item} />
      <Button variant="outline" className="mt-2" autoFocus onClick={onClose}>
        {bs.common.close}
      </Button>
    </div>
  );
}
