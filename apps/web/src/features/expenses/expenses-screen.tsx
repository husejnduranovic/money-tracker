'use client';

import {
  addMonths,
  categorySchema,
  EARLIEST_DATE,
  formatDate,
  formatKm,
  monthOf,
  summarySchema,
  todayInSarajevo,
  type Category,
  type Expense,
} from '@money-tracker/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useState } from 'react';
import { Km } from '@/components/app/amount';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { Field } from '@/components/field';
import { Empty, LoadError, Loading } from '@/components/message';
import { Button } from '@/components/ui/button';
import { NativeSelect, NativeSelectOption } from '@/components/ui/native-select';
import { useCurrentSpace } from '@/features/session/session';
import { SpaceSwitcher } from '@/features/session/space-switcher';
import { command, failureCode } from '@/lib/api';
import { refreshSpace, useApi } from '@/lib/use-api';
import { bs } from '@/text/bs';
import { CategoryChart } from './category-chart';
import { EditExpense } from './edit-expense';
import { ExpenseRow } from './expense-row';
import { useExpenseList } from './use-expense-list';

/** "2026-12" -> "decembar 2026." */
function monthName(month: string): string {
  return `${bs.months[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}.`;
}

function groupByDay(expenses: Expense[]): [string, Expense[]][] {
  const days = new Map<string, Expense[]>();
  for (const expense of expenses) {
    days.set(expense.date, [...(days.get(expense.date) ?? []), expense]);
  }
  return [...days];
}

export function ExpensesScreen() {
  const space = useCurrentSpace();
  const [month, setMonth] = useState(() => monthOf(todayInSarajevo()));
  const [category, setCategory] = useState<Category | ''>('');
  return (
    <div className="flex max-w-2xl flex-col gap-6">
      <h1 className="text-2xl font-semibold">{bs.expenses.title}</h1>
      <div className="grid gap-4 sm:grid-cols-2">
        <SpaceSwitcher />
        <Field label={bs.expenses.category}>
          {(field) => (
            <NativeSelect
              {...field}
              value={category}
              onChange={(event) =>
                setCategory(event.target.value && categorySchema.parse(event.target.value))
              }
            >
              <NativeSelectOption value="">{bs.expenses.allCategories}</NativeSelectOption>
              {categorySchema.options.map((option) => (
                <NativeSelectOption key={option} value={option}>
                  {bs.categories[option]}
                </NativeSelectOption>
              ))}
            </NativeSelect>
          )}
        </Field>
      </div>
      <div className="flex items-center justify-between gap-2">
        <Button
          variant="outline"
          size="icon"
          aria-label={bs.expenses.previousMonth}
          disabled={month <= monthOf(EARLIEST_DATE)}
          onClick={() => setMonth(addMonths(month, -1))}
        >
          <ChevronLeft aria-hidden />
        </Button>
        <p aria-live="polite" className="font-medium">
          {monthName(month)}
        </p>
        <Button
          variant="outline"
          size="icon"
          aria-label={bs.expenses.nextMonth}
          disabled={month >= monthOf(todayInSarajevo())}
          onClick={() => setMonth(addMonths(month, 1))}
        >
          <ChevronRight aria-hidden />
        </Button>
      </div>
      <MonthByCategory spaceId={space.id} month={month} />
      {/* The key closes an open edit form when the space or a filter changes. */}
      <ExpenseList
        key={`${space.id} ${month} ${category}`}
        spaceId={space.id}
        isGroup={space.type === 'group'}
        month={month}
        category={category}
      />
    </div>
  );
}

function MonthByCategory({ spaceId, month }: { spaceId: string; month: string }) {
  const { data, error, mutate } = useApi(summarySchema, `/spaces/${spaceId}/summary?month=${month}`);
  if (!data) return error ? <LoadError error={error} retry={() => void mutate()} /> : <Loading />;
  const { selected } = data;
  return (
    <section className="flex flex-col gap-4">
      <div className="flex flex-wrap justify-between gap-x-3">
        <h2 className="font-medium">{bs.expenses.total}</h2>
        <Km amount={selected.total} className="ml-auto text-right font-semibold" />
      </div>
      {selected.categories.length > 0 && (
        <>
          <h3 className="text-sm text-muted-foreground">{bs.expenses.byCategory}</h3>
          <CategoryChart selected={selected} />
        </>
      )}
    </section>
  );
}

function ExpenseList({
  spaceId,
  isGroup,
  month,
  category,
}: {
  spaceId: string;
  isGroup: boolean;
  month: string;
  category: Category | '';
}) {
  const list = useExpenseList(spaceId, month, category);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Expense | null>(null);

  function refresh() {
    list.reload();
    void refreshSpace(spaceId);
  }

  async function remove(expense: Expense) {
    try {
      await command(`/expenses/${expense.id}`, 'DELETE');
    } catch (error) {
      if (failureCode(error) !== 'not_found') throw error; // already gone is fine
    }
    refresh();
  }

  if (!list.expenses) {
    return list.error ? <LoadError error={list.error} retry={list.reload} /> : <Loading />;
  }
  return (
    <section className="flex flex-col gap-4">
      <h2 className="font-medium">{bs.expenses.list}</h2>
      {list.error !== undefined && <LoadError error={list.error} retry={list.reload} />}
      {list.expenses.length === 0 && <Empty>{bs.expenses.empty}</Empty>}
      {groupByDay(list.expenses).map(([date, expenses]) => (
        <section key={date}>
          <h3 className="border-b pb-1 text-sm text-muted-foreground">{formatDate(date)}</h3>
          <ul className="divide-y">
            {expenses.map((expense) => (
              <li key={expense.id}>
                {editingId === expense.id ? (
                  <EditExpense
                    expense={expense}
                    onCancel={() => setEditingId(null)}
                    onDone={() => {
                      setEditingId(null);
                      refresh();
                    }}
                  />
                ) : (
                  <ExpenseRow
                    expense={expense}
                    showAuthor={isGroup}
                    onEdit={() => setEditingId(expense.id)}
                    onDelete={() => setToDelete(expense)}
                  />
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {list.hasMore && (
        <Button variant="outline" disabled={list.isLoadingMore} onClick={list.loadMore}>
          {list.isLoadingMore ? bs.common.loading : bs.expenses.more}
        </Button>
      )}
      <ConfirmDialog
        open={toDelete !== null}
        onClose={() => setToDelete(null)}
        title={bs.expenses.deleteTitle}
        text={toDelete ? bs.expenses.deleteText(toDelete.item, formatKm(toDelete.amount)) : ''}
        confirmLabel={bs.common.delete}
        busyLabel={bs.common.deleting}
        onConfirm={async () => {
          if (toDelete) await remove(toDelete);
        }}
      />
    </section>
  );
}
