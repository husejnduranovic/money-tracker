'use client';

import { addMonths, formatKm, type Category } from '@money-tracker/shared';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { BigAmount, percentOf } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { Chip } from '@/components/app/composer';
import { CategoryRing } from '@/components/app/rings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';

// The top of Troškovi, in the real app and in the demo.

interface CategoryTotal {
  category: Category;
  amount: number;
}

/** "2026-12" -> "decembar 2026." */
function monthName(month: string): string {
  return `${bs.months[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}.`;
}

/** The month, its total and a ring of its categories. */
export function MonthCard({
  month,
  first,
  last,
  onChange,
  selected,
  className,
  children,
}: {
  month: string;
  first: string;
  last: string;
  onChange: (month: string) => void;
  /** Empty while it loads. */
  selected?: { total: number; categories: CategoryTotal[] };
  className?: string;
  /** Stands in place of the total, for example an error. */
  children?: ReactNode;
}) {
  const largest = selected?.categories[0];
  return (
    <section aria-label={bs.expenses.total} className={cn('pastel @container bg-pastel-mint p-5 sm:p-6', className)}>
      <div className="flex flex-wrap items-center justify-between gap-2">
        <Button variant="outline" size="icon" className="rounded-full" aria-label={bs.expenses.previousMonth} disabled={month <= first} onClick={() => onChange(addMonths(month, -1))}>
          <ChevronLeft className="size-5" aria-hidden />
        </Button>
        <h2 aria-live="polite" className="text-center text-[1.0625rem] font-semibold @max-[15rem]:order-first @max-[15rem]:w-full">
          {monthName(month)}
        </h2>
        <Button variant="outline" size="icon" className="rounded-full" aria-label={bs.expenses.nextMonth} disabled={month >= last} onClick={() => onChange(addMonths(month, 1))}>
          <ChevronRight className="size-5" aria-hidden />
        </Button>
      </div>
      {children || (
        <div className="flex flex-wrap items-end justify-between gap-4 pt-5">
          <div className="@container min-w-0 flex-[1_1_10rem]">
            <p className="text-[0.9375rem] leading-5 text-muted-foreground">{bs.expenses.total}</p>
            {selected ? <BigAmount amount={selected.total} fit={52} className="pt-1 leading-none" /> : <span className="pulse mt-1 block h-12 w-44 max-w-full rounded-xl bg-muted" />}
            <p className="min-h-5 pt-3 text-[0.9375rem] leading-5 text-muted-foreground">{selected && largest && bs.home.mostly(bs.categories[largest.category], percentOf(largest.amount, selected.total))}</p>
          </div>
          {selected && largest && (
            <div className="grid size-24 shrink-0 place-items-center rounded-full bg-ink [--track-rim:rgb(255_255_255/9%)] shadow-[inset_0_3px_8px_#000,0_1px_0_rgb(255_255_255/75%)]">
              <CategoryRing parts={selected.categories} label={bs.home.ringLabel(selected.categories.map((one) => `${bs.categories[one.category]} ${percentOf(one.amount, selected.total)}`).join(', '))} size={84} stroke={27} space={10}>
                <CategoryIcon category={largest.category} tone="ink" size="sm" />
              </CategoryRing>
            </div>
          )}
        </div>
      )}
    </section>
  );
}

export function SearchField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  return (
    <div role="search" className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input value={value} onChange={(event) => onChange(event.target.value)} aria-label={bs.expenses.search} placeholder={bs.expenses.search} autoComplete="off" enterKeyHint="search" maxLength={120} className="h-13 rounded-full pr-12 pl-12 text-[1.0625rem]" />
      {value !== '' && (
        <button type="button" aria-label={bs.expenses.clearSearch} onClick={() => onChange('')} className="absolute top-1/2 right-1 grid size-control -translate-y-1/2 place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring">
          <X className="size-5" aria-hidden />
        </button>
      )}
    </div>
  );
}

/** The categories of the month, the largest first. On a phone they slide sideways, on a computer they wrap. */
export function CategoryFilter({ categories, chosen, onChange }: { categories: CategoryTotal[]; chosen: Category | ''; onChange: (category: Category | '') => void }) {
  // A chosen category stays in the row in a month that doesn't have it. Otherwise nobody would see why the list is empty.
  const shown = chosen === '' || categories.some(({ category }) => category === chosen) ? categories : [...categories, { category: chosen, amount: 0 }];
  if (shown.length === 0) return null;
  return (
    <div role="group" aria-label={bs.expenses.category} data-scroll className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:gap-y-0 md:px-0">
      <Chip active={chosen === ''} aria-pressed={chosen === ''} onClick={() => onChange('')}>
        {bs.expenses.allShort}
      </Chip>
      {shown.map(({ category, amount }) => (
        <Chip key={category} active={chosen === category} aria-pressed={chosen === category} onClick={() => onChange(chosen === category ? '' : category)}>
          <span aria-hidden className="size-2.5 rounded-full" style={{ background: `var(--category-${category})` }} />
          {bs.categories[category]} <span className="text-muted-foreground tabular-nums lg:hidden">{formatKm(amount)}</span>
        </Chip>
      ))}
    </div>
  );
}
