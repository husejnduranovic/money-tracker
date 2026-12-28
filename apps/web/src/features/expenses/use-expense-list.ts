'use client';

import { expensePageSchema, type Category, type ExpensePage } from '@money-tracker/shared';
import { useCallback, useEffect } from 'react';
import useSWRInfinite from 'swr/infinite';
import { request } from '@/lib/api';
import { onRefresh } from '@/lib/use-api';

/** The filtered expenses of a space, loaded page by page. */
export function useExpenseList(spaceId: string, month: string, category: Category | '') {
  const { data, error, isLoading, isValidating, size, setSize, mutate } = useSWRInfinite<
    ExpensePage,
    unknown
  >(
    (_index: number, previous: ExpensePage | null) => {
      if (previous && !previous.next) return null;
      const query = new URLSearchParams({ month });
      if (category) query.set('category', category);
      if (previous?.next) query.set('after', previous.next);
      return `/spaces/${spaceId}/expenses?${query}`;
    },
    (path: string) => request(expensePageSchema, path),
    { revalidateAll: true },
  );
  // An expense can also be changed in the details of a day, beside this list.
  useEffect(() => onRefresh(spaceId, () => void mutate()), [spaceId, mutate]);
  return {
    expenses: data?.flatMap((page) => page.expenses),
    hasMore: Boolean(data?.at(-1)?.next),
    error,
    isLoading,
    isLoadingMore: isValidating && data !== undefined && data.length < size,
    loadMore: useCallback(() => void setSize((now) => now + 1), [setSize]),
    reload: () => void mutate(),
  };
}
