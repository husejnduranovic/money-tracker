import type { Expense } from '@money-tracker/shared';
import type { ReactNode } from 'react';
import { Km } from '@/components/app/amount';
import { dayLabel } from '@/text/bs';
import { groupByDay, sumOf } from './list';

/** Expenses under the day they belong to, with the total of each day. "lastIsOpen": the last day can go on on the next page, so its total isn't known yet. */
export function DayList({ expenses, today, lastIsOpen = false, row }: { expenses: Expense[]; today: string; lastIsOpen?: boolean; row: (expense: Expense) => ReactNode }) {
  const days = groupByDay(expenses);
  return days.map(([date, list], index) => (
    <section key={date} aria-label={dayLabel(date, today)}>
      <h3 className="flex flex-wrap justify-between gap-x-3 px-4 pb-2 text-[0.9375rem] font-medium text-foreground/85 tabular-nums">
        {dayLabel(date, today)}
        {!(lastIsOpen && index === days.length - 1) && <Km amount={sumOf(list)} className="ml-auto text-right" />}
      </h3>
      <ul className="layer divide-y divide-sage/10 rounded-[1.5rem]">
        {list.map((expense) => (
          <li key={expense.id}>{row(expense)}</li>
        ))}
      </ul>
    </section>
  ));
}
