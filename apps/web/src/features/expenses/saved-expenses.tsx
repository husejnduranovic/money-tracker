'use client';

import { cleanName, formatKm, monthOf, summarySchema, type Expense, type SpaceSummary } from '@money-tracker/shared';
import type { ReactNode } from 'react';
import useSWR from 'swr';
import { spaceName } from '@/features/session/session';
import { request } from '@/lib/api';
import { useToday } from '@/lib/use-today';
import { budgetSentence } from '@/text/bs';
import { SavedCard } from './saved-card';

/** The message after saving in the real app, with the new total of the month from the API. */
export function SavedExpenses({ expenses, space, children }: { expenses: Expense[]; space: SpaceSummary | undefined; children?: ReactNode }) {
  // Its own key for every save, so that a total from before it is never shown as the new one.
  const { data, error } = useSWR(
    space ? ['after saving', space.id, expenses[0]?.id] : null,
    ([, spaceId]) => request(summarySchema, `/spaces/${spaceId}/summary`),
    { revalidateOnFocus: false },
  );
  const today = useToday();
  const sum = (list: Expense[]) => list.reduce((all, { amount }) => all + amount, 0);
  const added = data ? sum(expenses.filter(({ date }) => monthOf(date) === data.selected.month)) : 0;
  return (
    <SavedCard
      items={expenses.map(({ item }) => cleanName(item)).join(', ')}
      total={formatKm(sum(expenses))}
      space={space ? spaceName(space) : ''}
      month={data ? { from: Math.max(0, data.month - added), to: data.month } : error || !space ? 'failed' : undefined}
      budget={data?.budget ? budgetSentence(data.budget, today) : undefined}
    >
      {children}
    </SavedCard>
  );
}
