'use client';

import { cleanName, expenseSchema, formatKm, simplify, type Expense, type ExpenseInput } from '@money-tracker/shared';
import { useId, useState, type ReactNode } from 'react';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { command, failureCode, request } from '@/lib/api';
import { bs } from '@/text/bs';
import { EditExpense, ExpenseNote } from './edit-expense';
import { editButtonId, ExpenseRow } from './expense-row';

/** How an expense is changed. The demo changes only its own list. */
export interface ExpenseActions {
  save: (id: string, input: ExpenseInput) => Promise<unknown>;
  remove: (expense: Expense) => Promise<unknown>;
  /** After either of them. */
  onChanged: () => void;
}

export const realActions = (onChanged: () => void): ExpenseActions => ({
  save: (id, input) => request(expenseSchema, `/expenses/${id}`, 'PATCH', input),
  remove: async ({ id }) => {
    try {
      await command(`/expenses/${id}`, 'DELETE');
    } catch (failure) {
      if (failureCode(failure) !== 'not_found') throw failure; // already gone is fine
    }
  },
  onChanged,
});

/** What was typed, when the list shows something shorter. A difference only in capital letters says nothing. */
export const typedNote = (item: string) => (simplify(cleanName(item)) === simplify(item.trim()) ? null : bs.expenses.typed(item));

/**
 * One list of expenses in which one at a time can be open. An open one shows its fields and what was typed. One that
 * someone else added shows the same, but without fields.
 */
export function useEditor(actions: ExpenseActions, { showAuthor }: { showAuthor: boolean }) {
  const list = useId();
  const [openId, setOpenId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Expense | null>(null);

  function close(id: string) {
    setOpenId(null);
    requestAnimationFrame(() => document.getElementById(editButtonId(list, id))?.focus());
  }

  /** "today" adds the day, "plain" leaves out the category where the whole page is about it. */
  function row(expense: Expense, options: { today?: string; plain?: boolean } = {}): ReactNode {
    if (openId !== expense.id) return <ExpenseRow expense={expense} showAuthor={showAuthor} {...options} buttonId={editButtonId(list, expense.id)} onOpen={() => setOpenId(expense.id)} />;
    if (!expense.canEdit) return <ExpenseNote expense={expense} onClose={() => close(expense.id)} />;
    return (
      <EditExpense
        expense={expense}
        onSave={(input) => actions.save(expense.id, input)}
        onCancel={() => close(expense.id)}
        onDelete={() => setToDelete(expense)}
        onDone={() => {
          close(expense.id);
          actions.onChanged();
        }}
      />
    );
  }

  const dialog = (
    <ConfirmDialog
      open={toDelete !== null}
      onClose={() => setToDelete(null)}
      title={bs.expenses.deleteTitle}
      text={toDelete ? bs.expenses.deleteText(cleanName(toDelete.item), formatKm(toDelete.amount)) : ''}
      confirmLabel={bs.common.delete}
      busyLabel={bs.common.deleting}
      onConfirm={async () => {
        if (!toDelete) return;
        await actions.remove(toDelete);
        setOpenId(null);
        actions.onChanged();
      }}
    />
  );
  return { openId, row, dialog };
}
