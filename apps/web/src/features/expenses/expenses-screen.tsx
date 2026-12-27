'use client';

import { EARLIEST_DATE, formatKm, monthOf, summarySchema, todayInSarajevo, type Category, type Expense } from '@money-tracker/shared';
import { useEffect, useState } from 'react';
import { Km } from '@/components/app/amount';
import { ScreenHeader } from '@/components/app/app-frame';
import { CategoryBars } from '@/components/app/tiles';
import { ConfirmDialog } from '@/components/confirm-dialog';
import { ErrorMessage, LoadError, Skeleton } from '@/components/message';
import { Button } from '@/components/ui/button';
import { spaceName, useCurrentSpace, useMe } from '@/features/session/session';
import { SpaceList } from '@/features/session/space-list';
import { useSwitchSpace } from '@/features/session/use-switch-space';
import { command, failureCode } from '@/lib/api';
import { refreshSpace, useApi } from '@/lib/use-api';
import { useToday } from '@/lib/use-today';
import { bs, dayLabel, expenseCount } from '@/text/bs';
import { EditExpense } from './edit-expense';
import { editButtonId, ExpenseRow } from './expense-row';
import { groupByDay, isFound, sumOf } from './list';
import { CategoryFilter, MonthCard, SearchField } from './month-parts';
import { useExpenseList } from './use-expense-list';

export function ExpensesScreen() {
  const { spaces } = useMe();
  const space = useCurrentSpace();
  const { change: changeSpace, error: switchError } = useSwitchSpace();
  const [month, setMonth] = useState(() => monthOf(todayInSarajevo()));
  const [category, setCategory] = useState<Category | ''>('');
  const [search, setSearch] = useState('');
  const summary = useApi(summarySchema, `/spaces/${space.id}/summary?month=${month}`);
  const selected = summary.data?.selected;
  return (
    <>
      <ScreenHeader title={bs.expenses.title} detail={space.type === 'private' ? bs.spaces.privateHint : bs.spaces.groupHint}>
        <SpaceList spaces={spaces.map((one) => ({ ...one, name: spaceName(one) }))} currentId={space.id} onChange={changeSpace} />
      </ScreenHeader>
      <ErrorMessage error={switchError} />
      <div className="grid grid-cols-1 items-start gap-5 pt-3 lg:grid-cols-[1.45fr_1fr] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-6 lg:order-2">
          <MonthCard month={month} first={monthOf(EARLIEST_DATE)} last={monthOf(todayInSarajevo())} onChange={setMonth} selected={selected}>
            {!selected && summary.error !== undefined && <LoadError error={summary.error} retry={() => void summary.mutate()} />}
          </MonthCard>
          {/* On a phone the names and amounts of the categories stand on the filters. */}
          {selected && selected.categories.length > 0 && (
            <section className="layer hidden rounded-[1.75rem] p-6 lg:block">
              <h2 className="pb-4 text-[1.1875rem] leading-6 font-semibold tracking-[-0.01em]">{bs.expenses.byCategory}</h2>
              <CategoryBars categories={selected.categories} total={selected.total} all />
            </section>
          )}
        </div>
        <div className="flex min-w-0 flex-col gap-4">
          <SearchField value={search} onChange={setSearch} />
          <CategoryFilter categories={selected?.categories ?? []} chosen={category} onChange={setCategory} />
          {/* The key closes an open edit form when the space or a filter changes. */}
          <ExpenseList key={`${space.id} ${month} ${category}`} spaceId={space.id} isGroup={space.type === 'group'} month={month} category={category} search={search} />
        </div>
      </div>
    </>
  );
}

function ExpenseList({ spaceId, isGroup, month, category, search }: { spaceId: string; isGroup: boolean; month: string; category: Category | ''; search: string }) {
  const list = useExpenseList(spaceId, month, category);
  const today = useToday();
  const [editingId, setEditingId] = useState<string | null>(null);
  const [toDelete, setToDelete] = useState<Expense | null>(null);
  const isSearching = search.trim() !== '';

  // The search looks at the whole month, so the pages that aren't here yet are loaded.
  const { hasMore, isLoadingMore, loadMore, error } = list;
  const mustLoad = isSearching && hasMore && !isLoadingMore && error === undefined;
  useEffect(() => {
    if (mustLoad) loadMore();
  }, [mustLoad, loadMore]);

  function refresh() {
    list.reload();
    void refreshSpace(spaceId);
  }

  function close(id: string) {
    setEditingId(null);
    requestAnimationFrame(() => document.getElementById(editButtonId(id))?.focus());
  }

  async function remove(expense: Expense) {
    try {
      await command(`/expenses/${expense.id}`, 'DELETE');
    } catch (failure) {
      if (failureCode(failure) !== 'not_found') throw failure; // already gone is fine
    }
    setEditingId(null);
    refresh();
  }

  if (!list.expenses) {
    return list.error ? <LoadError error={list.error} retry={list.reload} /> : <div className="layer rounded-[1.5rem] px-4"><Skeleton rows={5} /></div>;
  }
  const found = isSearching ? list.expenses.filter(({ item }) => isFound(item, search)) : list.expenses;
  // An open row stays while someone searches, so that what they changed in it isn't lost.
  const shown = isSearching ? list.expenses.filter((expense) => found.includes(expense) || expense.id === editingId) : found;
  const days = groupByDay(shown);
  return (
    <section aria-label={bs.expenses.list} className="flex flex-col gap-5">
      {list.error !== undefined && <LoadError error={list.error} retry={list.reload} />}
      <p role="status" className="px-1 text-[0.9375rem] leading-6 text-foreground/85 empty:hidden">
        {isSearching && error === undefined && (hasMore ? bs.expenses.searching : found.length > 0 && bs.expenses.found(expenseCount(found.length), formatKm(sumOf(found))))}
      </p>
      {found.length === 0 && !(isSearching && hasMore) && (
        <p className="layer rounded-[1.5rem] px-5 py-10 text-center text-pretty text-muted-foreground">{isSearching ? bs.expenses.notFound(search.trim()) : bs.expenses.empty}</p>
      )}
      {days.map(([date, expenses], index) => (
        <section key={date} aria-label={dayLabel(date, today)}>
          <h3 className="flex flex-wrap justify-between gap-x-3 px-4 pb-2 text-[0.9375rem] font-medium text-foreground/85 tabular-nums">
            {dayLabel(date, today)}
            {/* The last day can go on on the next page, and then its total isn't known yet. */}
            {!(hasMore && index === days.length - 1) && <Km amount={sumOf(expenses)} className="ml-auto text-right" />}
          </h3>
          <ul className="layer divide-y divide-sage/10 rounded-[1.5rem]">
            {expenses.map((expense) => (
              <li key={expense.id}>
                {editingId === expense.id ? (
                  <EditExpense
                    expense={expense}
                    onCancel={() => close(expense.id)}
                    onDelete={() => setToDelete(expense)}
                    onDone={() => {
                      close(expense.id);
                      refresh();
                    }}
                  />
                ) : expense.canEdit ? (
                  <ExpenseRow expense={expense} showAuthor={isGroup} onEdit={() => setEditingId(expense.id)} />
                ) : (
                  <div className="px-4">
                    <ExpenseRow expense={expense} showAuthor={isGroup} />
                  </div>
                )}
              </li>
            ))}
          </ul>
        </section>
      ))}
      {hasMore && !isSearching && (
        <Button variant="outline" className="rounded-full" disabled={isLoadingMore} onClick={loadMore}>
          {isLoadingMore ? bs.common.loading : bs.expenses.more}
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
