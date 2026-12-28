import { daysInMonth, monthOf, type Category, type Summary } from '@money-tracker/shared';
import { useState, type ReactNode } from 'react';
import { DayBars, MonthBars } from '@/components/app/charts';
import { SectionCard } from '@/components/app/section-card';
import { Skeleton } from '@/components/message';
import { DetailsSlot, useDetails } from '@/features/details/details';
import { dayDetails, monthDetails } from '@/features/details/month-details';
import { cn } from '@/lib/utils';
import { bs, comparedWith } from '@/text/bs';
import { CategoryCards } from './category-cards';
import { ExpenseRows } from './expense-rows';
import { BackToNow, isWhole, MonthCard, SearchField, Switch, type MonthChoice } from './month-parts';
import type { ExpensesPlace } from './use-place';

const text = bs.expenses;
const VIEWS: { value: ExpensesPlace; label: string }[] = [
  { value: 'categories', label: text.byCategories },
  { value: 'days', label: text.byDays },
];

/**
 * Troškovi, in the real app and in the demo. First where the money went, by category; "Po danima" and the search show
 * single expenses. "children" is that list. Give it a key with the space.
 */
export function ExpensesView({ choice, view, onView, today, summary, failed, search, onSearch, hrefOf, children }: { choice: MonthChoice; view: ExpensesPlace; onView: (view: ExpensesPlace) => void; today: string; /** Empty while it loads. */ summary?: Summary; /** What went wrong, in place of the numbers. */ failed?: ReactNode; search: string; onSearch: (text: string) => void; hrefOf: (category: Category) => string; children: ReactNode }) {
  const selected = summary?.selected;
  const details = useDetails();
  const months = useLast(summary?.months);
  const byCategories = view === 'categories' && search.trim() === '';
  return (
    <div className="flex flex-col gap-5 pt-3 lg:gap-6">
      <MonthCard choice={choice} today={today} selected={selected} hrefOf={hrefOf}>
        {failed}
      </MonthCard>
      <DetailsSlot className="layer rounded-[1.75rem] p-5 sm:p-6">{(id) => selected && monthDetails(id, { selected, budget: summary!.budget, today })}</DetailsSlot>
      <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-[1.5fr_1fr] lg:gap-6">
        <div className="@container flex min-w-0 flex-col gap-4">
          <div className="grid gap-3 @xl:grid-cols-[auto_1fr]">
            <Switch label={text.view} value={view} options={VIEWS} onChange={onView} />
            <SearchField value={search} onChange={onSearch} />
          </div>
          {!byCategories ? (
            children
          ) : selected ? (
            selected.categories.length > 0 ? (
              <>
                <CategoryCards categories={selected.categories} total={selected.total} hrefOf={hrefOf} />
                {selected.before && <p className="px-1 text-[0.875rem] leading-5 text-pretty text-muted-foreground">{text.changeNote(comparedWith(selected.before.until, isWhole(choice.month, today)))}</p>}
              </>
            ) : (
              <Nothing>{text.empty}</Nothing>
            )
          ) : (
            !failed && (
              <div className="layer rounded-[1.5rem] px-4">
                <Skeleton rows={5} />
              </div>
            )
          )}
        </div>
        {!failed && months && months.reduce((sum, { amount }) => sum + amount, selected?.count ?? 0) > 0 && (
          // By days the phone shows only the list, so that it begins at once.
          <aside className={cn('flex min-w-0 flex-col gap-5 lg:sticky lg:top-6 lg:flex lg:gap-6 lg:has-data-details:static', !byCategories && 'hidden')}>
            <SectionCard title={text.months}>
              <MonthBars months={months} selected={choice.month} onSelect={choice.onChange} />
              <BackToNow {...choice} />
            </SectionCard>
            <DaysCard choice={choice} today={today} days={selected?.days} />
            {selected && selected.largest.length > 0 && (
              <SectionCard quiet title={text.largest}>
                <ExpenseRows key={choice.month} className="-my-2" expenses={selected.largest} showAuthor={details?.showAuthor ?? false} today={today} />
              </SectionCard>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

/** The last value that was there. While another month loads, the chart stays, so nothing jumps. */
export function useLast<Value>(value: Value | undefined): Value | undefined {
  const [last, setLast] = useState(value);
  // By content: the demo counts everything again on every change, and gives a new list each time.
  if (value !== undefined && JSON.stringify(value) !== JSON.stringify(last)) setLast(value);
  return value ?? last;
}

/**
 * "Dan po dan" of one month, with the details of the chosen day under it. Going past the end of a month also changes
 * the month of the page. "hidden": there is too little for a chart, but a day can still be open.
 */
export function DaysCard({ choice: { month, last }, today, days, category, hidden = false }: { choice: MonthChoice; today: string; /** Empty while it loads. */ days?: number[]; category?: Category; hidden?: boolean }) {
  const details = useDetails();
  const isDayOpen = details?.open?.startsWith('dan-') === true;
  if (hidden && !isDayOpen) return null;
  const goTo = (date: string) => details?.show(`dan-${date}`, { mjesec: monthOf(date) === last ? null : monthOf(date) });
  return (
    <SectionCard title={text.daysIn(bs.months[Number(month.slice(5)) - 1]!)} className={hidden ? 'max-sm:hidden' : undefined}>
      {!hidden && (days ? <DayBars key={month} month={month} days={days} daysInMonth={daysInMonth(month)} /> : <span className="pulse block h-52 rounded-xl bg-muted" />)}
      <DetailsSlot className="inset rounded-[1.25rem] p-4 pt-2.5">{(id) => dayDetails(id, { prefix: 'dan', today, category, onDate: goTo })}</DetailsSlot>
    </SectionCard>
  );
}

export function Nothing({ children }: { children: ReactNode }) {
  return <p className="layer rounded-[1.5rem] px-5 py-10 text-center text-pretty text-muted-foreground">{children}</p>;
}
