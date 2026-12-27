'use client';

import { monthSchema } from '@money-tracker/shared';
import { useSearchParams } from 'next/navigation';

export type ExpensesPlace = 'categories' | 'days';

/**
 * The month and the view are kept only in the address, so that "back" and a reload return to exactly the same place.
 * Next.js notices history.replaceState and gives the new address to useSearchParams.
 */
export function usePlace(first: string, last: string) {
  const params = useSearchParams();
  const asked = monthSchema.safeParse(params.get('mjesec'));
  const month = asked.success && asked.data >= first && asked.data <= last ? asked.data : last;
  const view: ExpensesPlace = params.get('prikaz') === 'dani' ? 'days' : 'categories';

  function show(nextMonth: string, nextView: ExpensesPlace) {
    const query = new URLSearchParams();
    if (nextMonth !== last) query.set('mjesec', nextMonth);
    if (nextView === 'days') query.set('prikaz', 'dani');
    window.history.replaceState(null, '', `${window.location.pathname}${query.size > 0 ? `?${query}` : ''}`);
  }
  return {
    view,
    choice: { month, first, last, onChange: (next: string) => show(next, view) },
    changeView: (next: ExpensesPlace) => show(month, next),
  };
}
