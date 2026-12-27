'use client';

import { divideAmount, formatDate, formatKm, type MonthAmount } from '@money-tracker/shared';
import { useState, type KeyboardEvent, type PointerEvent } from 'react';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';
import { Km } from './amount';

/** "2.698", in whole KM, for a label over a bar. The exact amount is one tap away. */
const short = (amount: number) => formatKm(divideAmount(amount, 100) * 100).replace(/,\d\d KM$/, '');
const shortMonth = (month: string) => bs.months[Number(month.slice(5)) - 1]!.slice(0, 3);

/** What stands above a chart: the chosen bar with its exact amount. */
function Chosen({ label, amount }: { label: string; amount: number }) {
  return (
    <p aria-live="polite" className="flex min-h-7 flex-wrap items-baseline justify-between gap-x-3 pb-3 text-[0.9375rem] leading-6 text-muted-foreground">
      {label}
      <Km amount={amount} className="text-[1.1875rem] font-semibold text-foreground" />
    </p>
  );
}

/** One bar per month. The last one is bright. Tap a bar for its exact amount. "average" draws a thin line. */
export function MonthBars({ months, average, className }: { months: MonthAmount[]; average?: number; className?: string }) {
  const [chosen, setChosen] = useState<string | null>(null);
  const last = months.at(-1)!;
  const shown = months.find(({ month }) => month === chosen) ?? last;
  const largest = Math.max(1, average ?? 0, ...months.map(({ amount }) => amount));
  const height = (amount: number) => `${(amount * 100) / largest}%`;
  return (
    <div>
      <Chosen label={`${bs.months[Number(shown.month.slice(5)) - 1]} ${shown.month.slice(0, 4)}.`} amount={shown.amount} />
      <div className={cn('chart-floor relative flex h-44 items-stretch gap-2 px-1 pt-6 sm:gap-3', className)}>
        {/* Behind the bars, so that it never runs through an amount. */}
        {average !== undefined && average > 0 && (
          <span aria-hidden className="pointer-events-none absolute inset-x-1 top-6 bottom-0">
            <span className="absolute inset-x-0 border-t-2 border-dotted border-foreground/40" style={{ bottom: height(average) }} />
          </span>
        )}
        {months.map(({ month, amount }) => {
          const isShown = month === shown.month;
          return (
            <button
              key={month}
              type="button"
              aria-pressed={isShown}
              aria-label={`${bs.months[Number(month.slice(5)) - 1]} ${month.slice(0, 4)}., ${formatKm(amount)}`}
              onClick={() => setChosen(month)}
              className="group relative flex min-w-0 flex-1 items-end justify-center rounded-t-xl outline-none focus-visible:ring-3 focus-visible:ring-ring"
            >
              <span className={cn('chart-bar relative block w-full max-w-12', month === last.month && 'chart-bar-now', isShown && 'chart-bar-shown', amount === 0 && 'min-h-0!')} style={{ height: height(amount) }}>
                <span className={cn('absolute inset-x-[-0.5rem] bottom-full pb-1 text-center text-[0.75rem] leading-4 tabular-nums', isShown ? 'font-semibold text-foreground' : 'text-muted-foreground')}><span className="chart-label">{short(amount)}</span></span>
              </span>
            </button>
          );
        })}
      </div>
      <div aria-hidden className="flex gap-2 px-1 pt-2 text-[0.8125rem] leading-4 sm:gap-3">
        {months.map(({ month }) => (
          <span key={month} className={cn('min-w-0 flex-1 text-center', month === shown.month ? 'font-semibold text-foreground' : 'text-muted-foreground')}>
            {shortMonth(month)}
          </span>
        ))}
      </div>
    </div>
  );
}

/**
 * One thin bar per day of a month. Thirty bars are too thin to hit one by one, so the whole chart is one control:
 * tap or slide a finger over it, or use the arrow keys, and the exact amount of that day stands above.
 */
export function DayBars({ month, days, daysInMonth, label = bs.expenses.days, className }: { month: string; days: number[]; daysInMonth: number; label?: string; className?: string }) {
  const [chosen, setChosen] = useState<number | null>(null);
  const shown = Math.min(chosen ?? days.length, days.length);
  const largest = Math.max(1, ...days);
  const dateOf = (day: number) => formatDate(`${month}-${String(day).padStart(2, '0')}`);
  const amount = days[shown - 1] ?? 0;

  function point(event: PointerEvent<HTMLDivElement>) {
    if (event.type === 'pointermove' && event.pointerType !== 'mouse' && event.buttons === 0) return;
    const box = event.currentTarget.getBoundingClientRect();
    if (box.width === 0) return;
    setChosen(Math.min(days.length, Math.max(1, Math.ceil(((event.clientX - box.left) * daysInMonth) / box.width))));
  }
  function move(event: KeyboardEvent) {
    const to = { ArrowLeft: shown - 1, ArrowDown: shown - 1, ArrowRight: shown + 1, ArrowUp: shown + 1, Home: 1, End: days.length }[event.key];
    if (to === undefined) return;
    event.preventDefault();
    setChosen(Math.min(days.length, Math.max(1, to)));
  }

  return (
    <div className="flex flex-1 flex-col">
      <Chosen label={dateOf(shown)} amount={amount} />
      <div
        role="slider"
        tabIndex={0}
        aria-label={label}
        aria-valuemin={1}
        aria-valuemax={days.length}
        aria-valuenow={shown}
        aria-valuetext={`${dateOf(shown)}, ${formatKm(amount)}`}
        onPointerDown={point}
        onPointerMove={point}
        onKeyDown={move}
        className={cn('chart-floor flex h-36 cursor-pointer touch-pan-y items-end rounded-t-lg outline-none focus-visible:ring-3 focus-visible:ring-ring', className)}
      >
        {Array.from({ length: daysInMonth }, (_, index) => {
          const value = days[index] ?? 0;
          return (
            <span key={index} aria-hidden className={cn('flex h-full flex-1 items-end justify-center px-px', index === shown - 1 && 'chart-day')}>
              {value > 0 && <span className={cn('chart-bar block w-full max-w-3.5 rounded-t-[5px]!', (index === days.length - 1 || index === shown - 1) && 'chart-bar-now')} style={{ height: `${Math.max(3, (value * 100) / largest)}%` }} />}
            </span>
          );
        })}
      </div>
      <div aria-hidden className="flex pt-2 text-[0.8125rem] leading-4 text-muted-foreground tabular-nums">
        {Array.from({ length: daysInMonth }, (_, index) => (
          <span key={index} className="flex w-0 flex-1 justify-center">
            {index === 0 || (index + 1) % 5 === 0 ? index + 1 : ''}
          </span>
        ))}
      </div>
    </div>
  );
}
