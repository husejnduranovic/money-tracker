'use client';

import { detailsOf, expensesOfCut, usualRange } from '@money-tracker/shared';
import { useMemo, type ReactNode } from 'react';
import { DetailsProvider, type DetailsSource, type Query } from '@/features/details/details';
import { dayAddress } from '@/features/details/real-details';
import { firstOf, TODAY, type DemoExpense } from './data';
import { useDemo } from './demo-provider';

const none = () => undefined;
const between = (list: DemoExpense[], { from, until, category }: Query) => list.filter((one) => one.date >= from && one.date <= until && (!category || one.category === category));

/** The same details as in the real app, from the list in the memory of this page. Nothing is sent or saved. */
export function DemoDetails({ canAdd = true, children }: { canAdd?: boolean; children: ReactNode }) {
  const { expenses, spaceId, change, remove } = useDemo();
  const source = useMemo<DetailsSource>(
    () => ({
      today: TODAY,
      first: firstOf(expenses) ?? TODAY,
      showAuthor: spaceId !== 'privatno',
      useExpenses: (query) => ({
        data: detailsOf(between(expenses, query), query.from === query.until ? between(expenses, { ...usualRange(query.from), category: query.category }) : null),
        retry: none,
      }),
      useCut: (code) => ({
        data: detailsOf(expensesOfCut({ expenses, first: firstOf(expenses), today: TODAY }, code) ?? [], null),
        retry: none,
      }),
      actions: { save: async (id, input) => change(id, input), remove: async ({ id }) => remove(id), onChanged: none },
      addHref: canAdd ? (date) => `/demo/dodaj?datum=${date}` : undefined,
      dayHref: (date) => dayAddress('/demo/troskovi', date, TODAY),
    }),
    [expenses, spaceId, change, remove, canAdd],
  );
  return <DetailsProvider source={source}>{children}</DetailsProvider>;
}
