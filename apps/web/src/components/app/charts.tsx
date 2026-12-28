'use client';

import { divideAmount, formatDate, formatKm, weekday, type MonthAmount } from '@money-tracker/shared';
import { useRef, useState, type KeyboardEvent, type ReactNode } from 'react';
import { useDetails } from '@/features/details/details';
import { holdPlace } from '@/lib/hold-place';
import { cn } from '@/lib/utils';
import { bs, monthName } from '@/text/bs';
import { Km } from './amount';

/** "2.698", in whole KM, for a label over a bar. The exact amount stands above the chart. */
const short = (amount: number) => formatKm(divideAmount(amount, 100) * 100).replace(/,\d\d KM$/, '');
const shortMonth = (month: string) => bs.months[Number(month.slice(5)) - 1]!.slice(0, 3);

/** What stands above a chart: the chosen bar with its exact amount. */
function Chosen({ label, amount, note }: { label: string; amount?: number; /** What isn't in the amount. */ note?: string }) {
  return (
    <p aria-live="polite" className="flex min-h-7 flex-wrap items-baseline justify-between gap-x-3 pb-3 text-[0.9375rem] leading-6 text-muted-foreground">
      {label}
      {amount !== undefined && <Km amount={amount} className="text-[1.1875rem] font-semibold text-foreground" />}
      {note && <span className="w-full">{note}</span>}
    </p>
  );
}

/**
 * One bar per month, with the chosen one bright. With "onSelect" a tap on a bar, or anywhere above it, shows that month
 * on the whole page. Without it this is only a picture. "average" draws a dotted line.
 */
export function MonthBars({ months, selected = months.at(-1)!.month, onSelect, average, className }: { months: MonthAmount[]; selected?: string; onSelect?: (month: string) => void; average?: number; className?: string }) {
  const shown = months.find(({ month }) => month === selected);
  const largest = Math.max(1, average ?? 0, ...months.map(({ amount }) => amount));
  const height = (amount: number) => `${(amount * 100) / largest}%`;
  const column = 'group relative flex min-w-0 flex-1 items-end justify-center rounded-t-xl';
  const bar = (month: string, amount: number): ReactNode => (
    <span className={cn('chart-bar relative block w-full max-w-12', month === selected && 'chart-bar-now', onSelect && month === selected && 'chart-bar-shown', amount === 0 && 'min-h-0!')} style={{ height: height(amount) }}>
      <span className={cn('absolute inset-x-[-0.5rem] bottom-full pb-1 text-center text-[0.75rem] leading-4 tabular-nums', month === selected ? 'font-semibold text-foreground' : 'text-muted-foreground')}><span className="chart-label">{short(amount)}</span></span>
    </span>
  );
  return (
    <div>
      <Chosen label={shown ? monthName(shown.month) : bs.details.chooseMonth} amount={shown?.amount} />
      <div className={cn('chart-floor relative flex h-44 lg:h-60 items-stretch gap-2 px-1 pt-6 sm:gap-3', className)}>
        {/* Behind the bars, so that it never runs through an amount. */}
        {average !== undefined && average > 0 && (
          <span aria-hidden className="pointer-events-none absolute inset-x-1 top-6 bottom-0">
            <span className="absolute inset-x-0 border-t-2 border-dotted border-foreground/40" style={{ bottom: height(average) }} />
          </span>
        )}
        {months.map(({ month, amount }) =>
          onSelect ? (
            <button
              key={month}
              type="button"
              aria-pressed={month === selected}
              aria-label={`${monthName(month)}, ${formatKm(amount)}`}
              onClick={(event) => {
                holdPlace(event.currentTarget);
                onSelect(month);
              }}
              className={cn(column, 'chart-column -mt-6 pt-6 outline-none focus-visible:ring-3 focus-visible:ring-ring', month === selected && 'chart-day')}
            >
              {bar(month, amount)}
            </button>
          ) : (
            <span key={month} className={column}>
              {bar(month, amount)}
            </span>
          ),
        )}
      </div>
      <div aria-hidden className="flex gap-2 px-1 pt-2 text-[0.8125rem] leading-4 sm:gap-3">
        {months.map(({ month }) => (
          <span key={month} className={cn('min-w-0 flex-1 text-center', month === selected ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
            {shortMonth(month)}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * One thin bar per day of a month. The whole column of a day can be tapped, and opens the details of that day under the
 * name "dan-2026-12-21" (see features/details). For the keyboard the chart is one stop: arrows go from day to day, and
 * Enter opens one. In a picture on a public page nothing can be tapped. "fixed" is the rent and the bills of each day:
 * they would make every other bar tiny, so they are only written out for the day that is chosen.
 */
export function DayBars({ month, days, fixed = [], daysInMonth, label = bs.expenses.dayByDay, className }: { month: string; days: number[]; fixed?: number[]; daysInMonth: number; label?: string; className?: string }) {
  const details = useDetails();
  const [pointed, setPointed] = useState<number | null>(null); // under the mouse, or with the focus
  const chartRef = useRef<HTMLDivElement>(null);
  const largest = Math.max(1, ...days);
  const dateOf = (day: number) => `${month}-${String(day).padStart(2, '0')}`;
  const nameOf = (day: number) => `${bs.weekdays[weekday(dateOf(day))]}, ${formatDate(dateOf(day))}`;
  const openDay = details?.open?.startsWith(`dan-${month}-`) ? Number(details.open.slice(-2)) : null;
  const shown = pointed ?? openDay ?? (details ? null : days.length);
  const stop = Math.min(days.length, pointed ?? openDay ?? days.length); // where the keyboard enters

  function move(event: KeyboardEvent, day: number) {
    const to = { ArrowLeft: day - 1, ArrowDown: day - 1, ArrowRight: day + 1, ArrowUp: day + 1, Home: 1, End: days.length }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    chartRef.current?.querySelector<HTMLElement>(`[data-day="${Math.min(days.length, Math.max(1, to))}"]`)?.focus();
  }

  return (
    <div className="flex flex-1 flex-col">
      <Chosen label={shown === null ? bs.details.chooseDay : nameOf(shown)} amount={shown === null ? undefined : (days[shown - 1] ?? 0)} note={shown !== null && fixed[shown - 1] ? bs.details.andFixed(formatKm(fixed[shown - 1]!)) : undefined} />
      <div ref={chartRef} role="group" aria-label={label} onPointerLeave={() => setPointed(null)} className={cn('chart-floor flex h-36 lg:h-48 items-stretch', className)}>
        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1;
          const value = days[index] ?? 0;
          const isOpen = day === openDay;
          const look = cn('flex min-w-0 flex-1 items-end justify-center px-px', isOpen && 'chart-day');
          const bar = value > 0 && <span className={cn('chart-bar block w-full max-w-3.5 rounded-t-[5px]!', (isOpen || (openDay === null && day === days.length)) && 'chart-bar-now')} style={{ height: `${Math.max(3, (value * 100) / largest)}%` }} />;
          if (!details || day > days.length) return <span key={day} aria-hidden className={look}>{bar}</span>;
          return (
            <button
              key={day}
              type="button"
              data-day={day}
              tabIndex={day === stop ? 0 : -1}
              aria-expanded={isOpen}
              aria-label={[nameOf(day), formatKm(value), fixed[index] && bs.details.andFixed(formatKm(fixed[index]))].filter(Boolean).join(', ')}
              onClick={() => (isOpen ? details.close() : details.show(`dan-${dateOf(day)}`))}
              onKeyDown={(event) => move(event, day)}
              onFocus={() => setPointed(day)}
              onBlur={() => setPointed(null)}
              onPointerEnter={(event) => event.pointerType === 'mouse' && setPointed(day)}
              className={cn(look, 'chart-column rounded-t-md outline-none focus-visible:ring-3 focus-visible:ring-ring')}
            >
              {bar}
            </button>
          );
        })}
      </div>
      <div aria-hidden className="flex pt-1.5 text-[0.8125rem] leading-5 text-muted-foreground tabular-nums">
        {Array.from({ length: daysInMonth }, (_, index) => {
          const day = index + 1;
          const isOpen = day === openDay;
          // The number of the open day stands under its column, so the ones close to it make room.
          const isNamed = isOpen || ((day === 1 || day % 5 === 0) && (openDay === null || Math.abs(day - openDay) > 2));
          return (
            <span key={day} className="flex w-0 flex-1 justify-center">
              {isNamed && <span className={cn(isOpen && 'shrink-0 rounded-full bg-mint px-1.5 font-semibold text-ink')}>{day}</span>}
            </span>
          );
        })}
      </div>
    </div>
  );
}
