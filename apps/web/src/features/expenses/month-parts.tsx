'use client';

import { addMonths, formatKm, monthOf, type Category, type Summary } from '@money-tracker/shared';
import { ChevronLeft, ChevronRight, Search, X } from 'lucide-react';
import type { ReactNode } from 'react';
import { BigAmount, percentOf } from '@/components/app/amount';
import { CategoryGlyph } from '@/components/app/category-icon';
import { Chip } from '@/components/app/composer';
import { CategoryRing } from '@/components/app/rings';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { cn } from '@/lib/utils';
import { bs, comparedWith, monthName } from '@/text/bs';

// The top of Troškovi and of a category, in the real app and in the demo.

const text = bs.expenses;

export interface MonthChoice {
  month: string;
  first: string;
  last: string;
  onChange: (month: string) => void;
}

/** "< decembar 2026. >" */
export function MonthPicker({ month, first, last, onChange, className }: MonthChoice & { className?: string }) {
  return (
    <div className={cn('flex flex-wrap items-center justify-between gap-2', className)}>
      <Button variant="outline" size="icon" className="rounded-full" aria-label={text.previousMonth} disabled={month <= first} onClick={() => onChange(addMonths(month, -1))}>
        <ChevronLeft className="size-5" aria-hidden />
      </Button>
      <h2 aria-live="polite" className="min-w-40 text-center text-[1.0625rem] font-semibold @max-[15rem]:order-first @max-[15rem]:w-full">
        {monthName(month)}
      </h2>
      <Button variant="outline" size="icon" className="rounded-full" aria-label={text.nextMonth} disabled={month >= last} onClick={() => onChange(addMonths(month, 1))}>
        <ChevronRight className="size-5" aria-hidden />
      </Button>
    </div>
  );
}

/** True when a finished month was compared with a whole one, and not the current one with a part. */
export const isWhole = (month: string, today: string) => month !== monthOf(today);

/** "108,40 KM manje nego do 27. novembra." Nothing when there is no fair comparison. */
export function comparison(total: number, before: { amount: number; until: string } | null, whole: boolean): string | null {
  if (!before) return null;
  const when = comparedWith(before.until, whole);
  if (total === before.amount) return text.same(when);
  return (total > before.amount ? text.more : text.less)(formatKm(Math.abs(total - before.amount)), when);
}

/** One number with its name, in a sunken place on a main card. */
export function Figure({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn('inset flex min-w-0 flex-col justify-between gap-1 rounded-[1.25rem] px-4 py-3', className)}>
      <dt className="text-[0.875rem] leading-5 text-balance text-muted-foreground">{label}</dt>
      <dd className="@container text-[1.1875rem] leading-6 font-semibold tabular-nums">{children}</dd>
    </div>
  );
}

const waiting = <span className="pulse block h-6 w-24 max-w-full rounded-lg bg-muted" />;

/** The main card of Troškovi: the month, its total, how it compares, and what to expect until its end. */
export function MonthCard({ choice, today, selected, children }: { choice: MonthChoice; today: string; /** Empty while it loads. */ selected?: Summary['selected']; /** Stands in place of the numbers, for example an error. */ children?: ReactNode }) {
  const largest = selected?.categories[0];
  const whole = isWhole(choice.month, today);
  const compared = selected && comparison(selected.total, selected.before, whole);
  return (
    <section aria-label={text.total} className="main-card pastel @container bg-pastel-mint p-5 sm:p-7">
      <MonthPicker {...choice} className="@2xl:justify-start" />
      {children || (
        <div className="grid gap-x-8 gap-y-5 pt-5 @2xl:grid-cols-[1fr_auto] @2xl:items-center">
          <div className="flex min-w-0 flex-wrap items-center justify-between gap-4 @2xl:col-start-1">
            <div className="@container min-w-0 flex-[1_1_11rem]">
              <p className="text-[0.9375rem] leading-5 text-muted-foreground">{text.total}</p>
              {selected ? <BigAmount amount={selected.total} fit={64} className="pt-1 leading-none" /> : <span className="pulse mt-1 block h-14 w-52 max-w-full rounded-xl bg-muted" />}
              <p className="min-h-6 max-w-[34ch] pt-3 text-[1rem] leading-6 text-pretty">{compared}</p>
            </div>
            {selected && largest && <MonthRing selected={selected} className="@2xl:hidden" size={112} />}
          </div>
          <dl className="grid grid-cols-2 gap-2.5 @2xl:col-start-1 @2xl:max-w-lg">
            <Figure label={text.perDay}>{selected ? formatKm(selected.perDay) : waiting}</Figure>
            {whole ? <Figure label={text.count}>{selected ? selected.count : waiting}</Figure> : <Figure label={text.expected}>{!selected ? waiting : selected.expected === null ? text.tooEarly : formatKm(selected.expected)}</Figure>}
          </dl>
          {selected && largest && <MonthRing selected={selected} className="hidden @2xl:col-start-2 @2xl:row-span-2 @2xl:row-start-1 @2xl:block" size={216} withName />}
        </div>
      )}
    </section>
  );
}

/** The ring of categories, directly on the card, with the largest one in the middle. */
function MonthRing({ selected, size, withName = false, className }: { selected: Summary['selected']; size: number; withName?: boolean; className?: string }) {
  const largest = selected.categories[0]!;
  const label = bs.home.ringLabel(selected.categories.map((one) => `${bs.categories[one.category]} ${percentOf(one.amount, selected.total)}`).join(', '));
  return (
    <div className={className}>
      <CategoryRing parts={selected.categories} label={label} size={size} stroke={withName ? 20 : 26} space={withName ? 7 : 9}>
        <CategoryGlyph category={largest.category} className={withName ? 'size-7' : 'size-6'} />
        {withName && (
          <>
            <span className="pt-1.5 text-[1rem] leading-5 font-semibold">{bs.categories[largest.category]}</span>
            <span className="text-[0.9375rem] leading-5 text-muted-foreground">{percentOf(largest.amount, selected.total)}</span>
          </>
        )}
      </CategoryRing>
    </div>
  );
}

/** Two or more views of the same thing. One is always on. */
export function Switch<Value extends string>({ label, value, options, onChange, className }: { label: string; value: Value; options: { value: Value; label: string }[]; onChange: (value: Value) => void; className?: string }) {
  return (
    <div role="group" aria-label={label} className={cn('switch grid auto-cols-fr grid-flow-col rounded-full p-1', className)}>
      {options.map((option) => (
        <button
          key={option.value}
          type="button"
          aria-pressed={option.value === value}
          onClick={() => onChange(option.value)}
          className={cn('press h-control rounded-full px-4 text-[0.9375rem] font-semibold whitespace-nowrap outline-none focus-visible:ring-3 focus-visible:ring-ring', option.value === value ? 'raised bg-(--raise) text-foreground' : 'text-muted-foreground hover:text-foreground')}
        >
          {option.label}
        </button>
      ))}
    </div>
  );
}

export function SearchField({ value, onChange }: { value: string; onChange: (text: string) => void }) {
  return (
    <div role="search" className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" aria-hidden />
      <Input value={value} onChange={(event) => onChange(event.target.value)} aria-label={text.search} placeholder={text.search} autoComplete="off" enterKeyHint="search" maxLength={120} className="h-13 rounded-full pr-12 pl-12 text-[1.0625rem]" />
      {value !== '' && (
        <button type="button" aria-label={text.clearSearch} onClick={() => onChange('')} className="absolute top-1/2 right-1 grid size-control -translate-y-1/2 place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring">
          <X className="size-5" aria-hidden />
        </button>
      )}
    </div>
  );
}

/** The categories of the month, the largest first. On a phone they slide sideways, on a computer they wrap. */
export function CategoryFilter({ categories, chosen, onChange }: { categories: { category: Category; amount: number }[]; chosen: Category | ''; onChange: (category: Category | '') => void }) {
  // A chosen category stays in the row in a month that doesn't have it. Otherwise nobody would see why the list is empty.
  const shown = chosen === '' || categories.some(({ category }) => category === chosen) ? categories : [...categories, { category: chosen, amount: 0 }];
  if (shown.length === 0) return null;
  return (
    <div role="group" aria-label={text.category} data-scroll className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 [scrollbar-width:none] md:mx-0 md:flex-wrap md:gap-y-0 md:px-0">
      <Chip active={chosen === ''} aria-pressed={chosen === ''} onClick={() => onChange('')}>
        {text.allShort}
      </Chip>
      {shown.map(({ category }) => (
        <Chip key={category} active={chosen === category} aria-pressed={chosen === category} onClick={() => onChange(chosen === category ? '' : category)}>
          <span aria-hidden className="size-2.5 rounded-full" style={{ background: `var(--category-${category})` }} />
          {bs.categories[category]}
        </Chip>
      ))}
    </div>
  );
}

