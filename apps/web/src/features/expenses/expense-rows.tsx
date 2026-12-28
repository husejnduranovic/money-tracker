'use client';

import { formatKm, type Expense } from '@money-tracker/shared';
import { ChevronDown } from 'lucide-react';
import { useState } from 'react';
import { useDetails, type DetailsSource } from '@/features/details/details';
import { cn } from '@/lib/utils';
import { bs, expenseCount } from '@/text/bs';
import { ExpenseRow } from './expense-row';
import { sumOf } from './list';
import { useEditor } from './use-editor';

interface Rows {
  expenses: Expense[];
  showAuthor: boolean;
  /** Adds the day to each one. */
  today?: string;
  /** How many are shown at first. The rest stands in one row, with its sum, so that everything still adds up. */
  limit?: number;
  className?: string;
}

/** A short list of expenses. Tap one to change it. In a picture on a public page they are only rows. */
export function ExpenseRows(rows: Rows) {
  const details = useDetails();
  if (details) return <EditableRows {...rows} actions={details.actions} />;
  return (
    <ul className={rows.className}>
      {rows.expenses.map((expense) => (
        <li key={expense.id}>
          <ExpenseRow expense={expense} showAuthor={rows.showAuthor} today={rows.today} />
        </li>
      ))}
    </ul>
  );
}

function EditableRows({ expenses, showAuthor, today, limit = Infinity, className, actions }: Rows & { actions: DetailsSource['actions'] }) {
  const editor = useEditor(actions, { showAuthor });
  const [isWhole, setWhole] = useState(false);
  // One more is shown, not hidden behind "Još 1".
  const count = isWhole || expenses.length <= limit + 1 ? expenses.length : limit;
  const rest = expenses.slice(count);
  return (
    <>
      <ul className={cn('-mx-4', className)}>
        {expenses.slice(0, count).map((expense) => (
          <li key={expense.id}>{editor.row(expense, { today })}</li>
        ))}
      </ul>
      {rest.length > 0 && (
        <button type="button" onClick={() => setWhole(true)} className="raised press mt-2 flex min-h-control w-full items-center justify-center gap-2 rounded-full bg-secondary px-4 py-2 text-[0.9375rem] leading-5 font-medium outline-none focus-visible:ring-3 focus-visible:ring-ring">
          {bs.details.more(expenseCount(rest.length), formatKm(sumOf(rest)))} <ChevronDown className="size-[18px] shrink-0 text-muted-foreground" aria-hidden />
        </button>
      )}
      {editor.dialog}
    </>
  );
}
