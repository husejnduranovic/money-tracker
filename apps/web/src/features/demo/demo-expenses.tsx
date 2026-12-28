'use client';

import { formatKm, type Category, type Expense } from '@money-tracker/shared';
import { useState } from 'react';
import { categoryHref, expensesHref } from '@/features/expenses/category-address';
import { CategoryView } from '@/features/expenses/category-view';
import { DayList } from '@/features/expenses/day-list';
import { ExpensesView, Nothing } from '@/features/expenses/expenses-view';
import { isFound, sumOf } from '@/features/expenses/list';
import { CategoryFilter } from '@/features/expenses/month-parts';
import { useEditor } from '@/features/expenses/use-editor';
import { usePlace } from '@/features/expenses/use-place';
import { bs, expenseCount } from '@/text/bs';
import { categoryOf, demoSpaces, inMonth, newestFirst, summaryOf, TODAY } from './data';
import { DEMO_LINKS, DemoFrame } from './demo-frame';
import { useDemo } from './demo-provider';

const FIRST = '2026-07';
const LAST = TODAY.slice(0, 7);

/** The same list and fields as in the real app, but every change stays in the memory of this page. */
function useDemoEditor() {
  const { change, remove, spaceId } = useDemo();
  return useEditor(
    {
      save: async (id, input) => change(id, input),
      remove: async ({ id }) => remove(id),
      onChanged: () => undefined,
    },
    { showAuthor: spaceId !== 'privatno' },
  );
}

export function DemoExpenses() {
  const { expenses, spaceId } = useDemo();
  const { view, choice, changeView } = usePlace(FIRST, LAST);
  const [category, setCategory] = useState<Category | ''>('');
  const [search, setSearch] = useState('');
  const chosen = view === 'days' ? category : '';
  const summary = summaryOf(expenses, spaceId, choice.month);
  const list = newestFirst(inMonth(expenses, choice.month)).filter((expense) => chosen === '' || expense.category === chosen);

  return (
    <DemoFrame current="expenses" title={bs.expenses.title}>
      <ExpensesView key={spaceId} choice={choice} view={view} onView={changeView} today={TODAY} summary={summary} search={search} onSearch={setSearch} hrefOf={(one) => categoryHref(DEMO_LINKS.expenses, one, choice.month, LAST)}>
        {view === 'days' && <CategoryFilter categories={summary.selected.categories} chosen={category} onChange={setCategory} />}
        <DemoList key={`${spaceId} ${choice.month} ${chosen}`} list={list} search={search} />
      </ExpensesView>
    </DemoFrame>
  );
}

function DemoList({ list, search }: { list: Expense[]; search: string }) {
  const editor = useDemoEditor();
  const isSearching = search.trim() !== '';
  const found = isSearching ? list.filter(({ item }) => isFound(item, search)) : list;
  const shown = isSearching ? list.filter((expense) => found.includes(expense) || expense.id === editor.openId) : list;
  return (
    <section aria-label={bs.expenses.list} className="flex flex-col gap-5">
      <p role="status" className="px-1 text-[0.9375rem] leading-6 text-foreground/85 empty:hidden">
        {isSearching && found.length > 0 && bs.expenses.found(expenseCount(found.length), formatKm(sumOf(found)))}
      </p>
      {found.length === 0 && <Nothing>{isSearching ? bs.expenses.notFound(search.trim()) : bs.expenses.empty}</Nothing>}
      <DayList expenses={shown} today={TODAY} row={(expense) => editor.row(expense)} />
      {editor.dialog}
    </section>
  );
}

export function DemoCategory({ category }: { category: Category }) {
  const { expenses, spaceId } = useDemo();
  const { choice } = usePlace(FIRST, LAST);
  const editor = useDemoEditor();
  return (
    <DemoFrame current="expenses">
      <CategoryView
        key={spaceId}
        category={category}
        backHref={expensesHref(DEMO_LINKS.expenses, choice.month, LAST)}
        spaceName={demoSpaces.find(({ id }) => id === spaceId)!.name}
        choice={choice}
        today={TODAY}
        figures={categoryOf(expenses, category, choice.month)}
        isOpen={({ id }) => id === editor.openId}
        row={(expense) => editor.row(expense, { today: TODAY, plain: true })}
      >
        {editor.dialog}
      </CategoryView>
    </DemoFrame>
  );
}
