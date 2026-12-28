'use client';

import { EARLIEST_DATE, formatKm, monthOf, summarySchema, type Category } from '@money-tracker/shared';
import { useEffect, useState } from 'react';
import { ScreenHeader } from '@/components/app/app-frame';
import { ErrorMessage, LoadError, Skeleton } from '@/components/message';
import { RealDetails } from '@/features/details/real-details';
import { Button } from '@/components/ui/button';
import { spaceName, useCurrentSpace, useMe } from '@/features/session/session';
import { SpaceList } from '@/features/session/space-list';
import { useSwitchSpace } from '@/features/session/use-switch-space';
import { refreshSpace, useApi } from '@/lib/use-api';
import { useToday } from '@/lib/use-today';
import { bs, expenseCount } from '@/text/bs';
import { categoryHref } from './category-address';
import { DayList } from './day-list';
import { ExpensesView, Nothing } from './expenses-view';
import { isFound, sumOf } from './list';
import { CategoryFilter } from './month-parts';
import { realActions, useEditor } from './use-editor';
import { useExpenseList } from './use-expense-list';
import { usePlace } from './use-place';

export function ExpensesScreen() {
  const { spaces } = useMe();
  const space = useCurrentSpace();
  const today = useToday();
  const { change: changeSpace, error: switchError } = useSwitchSpace();
  const { view, choice, changeView } = usePlace(monthOf(EARLIEST_DATE), monthOf(today));
  const { month } = choice;
  const [category, setCategory] = useState<Category | ''>('');
  const [search, setSearch] = useState('');
  const summary = useApi(summarySchema, `/spaces/${space.id}/summary?month=${month}`);
  // The filter belongs to "Po danima". A search from the categories looks at everything.
  const chosen = view === 'days' ? category : '';
  return (
    <RealDetails space={space}>
      <ScreenHeader title={bs.expenses.title} detail={space.type === 'private' ? bs.spaces.privateHint : bs.spaces.groupHint}>
        <SpaceList spaces={spaces.map((one) => ({ ...one, name: spaceName(one) }))} currentId={space.id} onChange={changeSpace} />
      </ScreenHeader>
      <ErrorMessage error={switchError} />
      <ExpensesView
        key={space.id}
        choice={choice}
        view={view}
        onView={changeView}
        today={today}
        summary={summary.data}
        failed={!summary.data && summary.error !== undefined && <LoadError error={summary.error} retry={() => void summary.mutate()} />}
        search={search}
        onSearch={setSearch}
        hrefOf={(one) => categoryHref('/troskovi', one, month, monthOf(today))}
      >
        {view === 'days' && <CategoryFilter categories={summary.data?.selected.categories ?? []} chosen={category} onChange={setCategory} />}
        {/* The key closes an open edit form when the space or a filter changes. */}
        <ExpenseList key={`${space.id} ${month} ${chosen}`} spaceId={space.id} isGroup={space.type === 'group'} month={month} category={chosen} search={search} />
      </ExpensesView>
    </RealDetails>
  );
}

function ExpenseList({ spaceId, isGroup, month, category, search }: { spaceId: string; isGroup: boolean; month: string; category: Category | ''; search: string }) {
  const list = useExpenseList(spaceId, month, category);
  const today = useToday();
  const isSearching = search.trim() !== '';

  // The search looks at the whole month, so the pages that aren't here yet are loaded.
  const { hasMore, isLoadingMore, loadMore, error } = list;
  const mustLoad = isSearching && hasMore && !isLoadingMore && error === undefined;
  useEffect(() => {
    if (mustLoad) loadMore();
  }, [mustLoad, loadMore]);

  const editor = useEditor(
    realActions(() => void refreshSpace(spaceId)),
    { showAuthor: isGroup },
  );

  if (!list.expenses) {
    return list.error ? <LoadError error={list.error} retry={list.reload} /> : <div className="layer rounded-[1.5rem] px-4"><Skeleton rows={5} /></div>;
  }
  const found = isSearching ? list.expenses.filter(({ item }) => isFound(item, search)) : list.expenses;
  // An open row stays while someone searches, so that what they changed in it isn't lost.
  const shown = isSearching ? list.expenses.filter((expense) => found.includes(expense) || expense.id === editor.openId) : found;
  return (
    <section aria-label={bs.expenses.list} className="flex flex-col gap-5">
      {list.error !== undefined && <LoadError error={list.error} retry={list.reload} />}
      <p role="status" className="px-1 text-[0.9375rem] leading-6 text-foreground/85 empty:hidden">
        {isSearching && error === undefined && (hasMore ? bs.expenses.searching : found.length > 0 && bs.expenses.found(expenseCount(found.length), formatKm(sumOf(found))))}
      </p>
      {found.length === 0 && !(isSearching && hasMore) && <Nothing>{isSearching ? bs.expenses.notFound(search.trim()) : bs.expenses.empty}</Nothing>}
      <DayList expenses={shown} today={today} lastIsOpen={hasMore} row={(expense) => editor.row(expense)} />
      {hasMore && !isSearching && (
        <Button variant="outline" className="rounded-full" disabled={isLoadingMore} onClick={loadMore}>
          {isLoadingMore ? bs.common.loading : bs.expenses.showMore}
        </Button>
      )}
      {editor.dialog}
    </section>
  );
}
