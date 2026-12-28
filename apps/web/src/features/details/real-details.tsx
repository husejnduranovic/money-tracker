'use client';

import { detailsSchema, EARLIEST_DATE, monthOf, type SpaceSummary } from '@money-tracker/shared';
import { useMemo, type ReactNode } from 'react';
import { realActions } from '@/features/expenses/use-editor';
import { refreshSpace, useApi } from '@/lib/use-api';
import { useToday } from '@/lib/use-today';
import { DetailsProvider, type DetailsSource, type Loaded } from './details';

function useLoaded(path: string): Loaded {
  const { data, error, mutate } = useApi(detailsSchema, path);
  return { data, error, retry: () => void mutate() };
}

/** Details of one space, from the API. The API checks on every request who may see them. */
export function RealDetails({ space, canAdd = true, children }: { space: Pick<SpaceSummary, 'id' | 'type'>; /** False on "Dodaj trošak" itself. */ canAdd?: boolean; children: ReactNode }) {
  const today = useToday();
  const { id, type } = space;
  const source = useMemo<DetailsSource>(
    () => ({
      today,
      first: EARLIEST_DATE,
      showAuthor: type === 'group',
      useExpenses: ({ from, until, category }) => useLoaded(`/spaces/${id}/details?${new URLSearchParams({ from, until, ...(category && { category }) })}`),
      useCut: (cut) => useLoaded(`/spaces/${id}/savings/cut?${new URLSearchParams({ id: cut })}`),
      actions: realActions(() => void refreshSpace(id)),
      addHref: canAdd ? (date) => `/dodaj?datum=${date}` : undefined,
      dayHref: (date) => dayAddress('/troskovi', date, today),
    }),
    [id, type, today, canAdd],
  );
  return <DetailsProvider source={source}>{children}</DetailsProvider>;
}

/** Troškovi with one day open. */
export const dayAddress = (base: string, date: string, today: string) => `${base}?${new URLSearchParams({ ...(monthOf(date) !== monthOf(today) && { mjesec: monthOf(date) }), detalji: `dan-${date}` })}`;
