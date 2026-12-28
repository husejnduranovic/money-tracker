'use client';

import { formatKm, type Expense, type Summary } from '@money-tracker/shared';
import { BigAmount } from '@/components/app/amount';
import { SectionCard } from '@/components/app/section-card';
import { Skeleton } from '@/components/message';
import { BudgetSentence } from '@/features/budget/budget-why';
import { DetailsSlot, Opens, OpensMark, useDetails } from '@/features/details/details';
import { dayDetails } from '@/features/details/month-details';
import { bs } from '@/text/bs';
import { ExpenseRows } from './expense-rows';

/**
 * Beside "Dodaj trošak" on a computer, where there is room: how much was spent today, how much still can be, and what
 * is already written down, so that nothing is added twice.
 */
export function AddAside({ summary, latest, showAuthor, today }: { summary?: Pick<Summary, 'today' | 'budget'>; latest?: Expense[]; showAuthor: boolean; today: string }) {
  const details = useDetails();
  return (
    <aside aria-label={bs.add.beside} className="hidden min-w-0 flex-col gap-5 lg:flex">
      <SectionCard kind="important" title={bs.home.today}>
        <div className="can-open @container -mx-3 -my-2 rounded-2xl px-3 py-2">
          {summary ? (
            <div className="flex min-h-7 items-center justify-between gap-2">
              <BigAmount amount={summary.today} fit={44} className="min-w-0 leading-none" />
              <OpensMark />
              <Opens id={`danas-${today}`} label={`${bs.home.today}: ${formatKm(summary.today)}`} />
            </div>
          ) : (
            <span className="pulse block h-9 w-32 rounded-xl bg-muted" />
          )}
        </div>
        <DetailsSlot className="inset rounded-[1.25rem] p-4 pt-2.5">{(id) => dayDetails(id, { prefix: 'danas', today, onDate: (date) => details!.show(`danas-${date}`) })}</DetailsSlot>
        {summary?.budget && <BudgetSentence id="budzet-dodaj" budget={summary.budget} today={today} className="-mx-3 -my-2 min-h-control rounded-2xl px-3 py-2 text-[1rem] leading-6 text-muted-foreground" />}
      </SectionCard>
      <SectionCard title={bs.home.latest}>
        {!latest ? (
          <Skeleton rows={5} />
        ) : latest.length === 0 ? (
          <p className="text-muted-foreground">{bs.home.nothingYet}</p>
        ) : (
          <ExpenseRows className="-my-2" expenses={latest} showAuthor={showAuthor} today={today} />
        )}
      </SectionCard>
    </aside>
  );
}
