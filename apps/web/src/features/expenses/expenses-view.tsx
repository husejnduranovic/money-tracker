import { cleanName, daysInMonth, type Category, type Summary } from '@money-tracker/shared';
import type { ReactNode } from 'react';
import { Km } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { DayBars, MonthBars } from '@/components/app/charts';
import { SectionCard } from '@/components/app/section-card';
import { Skeleton } from '@/components/message';
import { cn } from '@/lib/utils';
import { bs, comparedWith, dayLabel } from '@/text/bs';
import { CategoryCards } from './category-cards';
import { isWhole, MonthCard, SearchField, Switch, type MonthChoice } from './month-parts';
import type { ExpensesPlace } from './use-place';

const text = bs.expenses;
const VIEWS: { value: ExpensesPlace; label: string }[] = [
  { value: 'categories', label: text.byCategories },
  { value: 'days', label: text.byDays },
];

/**
 * Troškovi, in the real app and in the demo. First where the money went, by category; "Po danima" and the search show
 * single expenses. "children" is that list.
 */
export function ExpensesView({ choice, view, onView, today, summary, failed, search, onSearch, hrefOf, children }: { choice: MonthChoice; view: ExpensesPlace; onView: (view: ExpensesPlace) => void; today: string; /** Empty while it loads. */ summary?: Summary; /** What went wrong, in place of the numbers. */ failed?: ReactNode; search: string; onSearch: (text: string) => void; hrefOf: (category: Category) => string; children: ReactNode }) {
  const selected = summary?.selected;
  const byCategories = view === 'categories' && search.trim() === '';
  return (
    <div className="flex flex-col gap-5 pt-3 lg:gap-6">
      <MonthCard choice={choice} today={today} selected={selected}>
        {failed}
      </MonthCard>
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
        {selected && selected.count + (summary?.months.reduce((sum, { amount }) => sum + amount, 0) ?? 0) > 0 && (
          // By days the phone shows only the list, so that it begins at once.
          <aside className={cn('flex min-w-0 flex-col gap-5 lg:sticky lg:top-6 lg:flex lg:gap-6', !byCategories && 'hidden')}>
            <SectionCard title={text.months}>
              <MonthBars key={choice.month} months={summary!.months} />
            </SectionCard>
            {selected.count > 0 && (
              <SectionCard title={text.days}>
                <DayBars key={choice.month} month={choice.month} days={selected.days} daysInMonth={daysInMonth(choice.month)} />
              </SectionCard>
            )}
            {selected.largest.length > 0 && (
              <SectionCard quiet title={text.largest}>
                <ul className="-my-2">
                  {selected.largest.map(({ id, item, category, date, amount }) => (
                    <li key={id} className="flex items-center gap-3.5 py-2">
                      <CategoryIcon category={category} />
                      <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
                        <span className="min-w-0 flex-[1_1_5.5rem]">
                          <span className="line-clamp-2 leading-6 wrap-anywhere">{cleanName(item)}</span>
                          <span className="block text-[0.9375rem] leading-5 text-muted-foreground">{dayLabel(date, today)}</span>
                        </span>
                        <Km amount={amount} className="ml-auto text-right font-medium" />
                      </span>
                    </li>
                  ))}
                </ul>
              </SectionCard>
            )}
          </aside>
        )}
      </div>
    </div>
  );
}

export function Nothing({ children }: { children: ReactNode }) {
  return <p className="layer rounded-[1.5rem] px-5 py-10 text-center text-pretty text-muted-foreground">{children}</p>;
}
