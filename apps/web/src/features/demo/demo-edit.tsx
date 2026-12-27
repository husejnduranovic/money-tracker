'use client';

import { amountToInput, type ExpenseInput } from '@money-tracker/shared';
import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import { readDraft, type DraftProblems, type ExpenseDraft } from '@/features/expenses/expense-draft';
import { ExpenseFields } from '@/features/expenses/expense-fields';
import { bs } from '@/text/bs';
import type { DemoExpense } from './data';

export const amountToDraft = ({ item, originalAmount, originalCurrency, category, date }: DemoExpense): ExpenseDraft => ({ item, amount: amountToInput(originalAmount), currency: originalCurrency, category, date });

/** The form in place of a row, with the same fields and rules as in the real app. */
export function DemoEdit({ start, onSave, onCancel, onDelete }: { start: ExpenseDraft; onSave: (input: ExpenseInput) => void; onCancel: () => void; onDelete: () => void }) {
  const [draft, setDraft] = useState(start);
  const [problems, setProblems] = useState<DraftProblems>({});
  const itemRef = useRef<HTMLInputElement>(null);

  useEffect(() => itemRef.current?.focus(), []);

  return (
    <form
      noValidate
      aria-label={bs.expenses.editTitle}
      className="flex flex-col gap-4 rounded-2xl border border-mint/40 bg-mint/[0.04] p-4"
      onSubmit={(event) => {
        event.preventDefault();
        const { input, problems: found } = readDraft(draft);
        setProblems(found ?? {});
        if (input) onSave(input);
      }}
    >
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <ExpenseFields draft={draft} problems={problems} itemRef={itemRef} onChange={(change) => setDraft((old) => ({ ...old, ...change }))} />
      </div>
      <div className="flex flex-wrap gap-2">
        <Button type="submit" className="rounded-full px-6">
          {bs.common.save}
        </Button>
        <Button type="button" variant="secondary" className="rounded-full" onClick={onCancel}>
          {bs.common.cancel}
        </Button>
        <Button type="button" variant="destructive" className="ml-auto rounded-full" onClick={onDelete}>
          {bs.common.delete}
        </Button>
      </div>
    </form>
  );
}
