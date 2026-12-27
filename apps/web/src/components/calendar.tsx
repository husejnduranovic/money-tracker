'use client';

import { addDays, addMonths, formatDate, monthOf, startOfWeek, weekday } from '@money-tracker/shared';
import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef, useState, type KeyboardEvent, type Ref } from 'react';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { bs, dayLabel } from '@/text/bs';

const clamp = (date: string, min: string, max: string) => (date < min ? min : date > max ? max : date);

/** The same day in another month, or its last day: 31.12. -> 30.11. */
export function moveMonths(date: string, count: number): string {
  const month = addMonths(monthOf(date), count);
  const last = addDays(`${addMonths(month, 1)}-01`, -1);
  const same = `${month}-${date.slice(8)}`;
  return same > last ? last : same;
}

/** Whole weeks from Monday to Sunday. A day of another month is null. */
export function weeksOf(month: string): (string | null)[][] {
  const weeks: (string | null)[][] = [];
  for (let monday = startOfWeek(`${month}-01`); monday < `${addMonths(month, 1)}-01`; monday = addDays(monday, 7)) {
    weeks.push(Array.from({ length: 7 }, (_, index) => addDays(monday, index)).map((day) => (monthOf(day) === month ? day : null)));
  }
  return weeks;
}

/** Where a key moves in the calendar, as in most calendars. Null for other keys. */
export function moveByKey(date: string, key: string, shift: boolean): string | null {
  switch (key) {
    case 'ArrowLeft':
      return addDays(date, -1);
    case 'ArrowRight':
      return addDays(date, 1);
    case 'ArrowUp':
      return addDays(date, -7);
    case 'ArrowDown':
      return addDays(date, 7);
    case 'Home':
      return startOfWeek(date);
    case 'End':
      return addDays(startOfWeek(date), 6);
    case 'PageUp':
      return moveMonths(date, shift ? -12 : -1);
    case 'PageDown':
      return moveMonths(date, shift ? 12 : 1);
    default:
      return null;
  }
}

/** One month in Bosnian, weeks from Monday. Days before "min" and after "max" can't be chosen. */
export function Calendar({ value, today, min, max, onPick, startRef }: { value: string; today: string; min: string; max: string; onPick: (date: string) => void; startRef?: Ref<HTMLButtonElement> }) {
  // The day the keyboard is on. Only this one is reached with Tab.
  const [day, setDay] = useState(() => clamp(value || today, min, max));
  const month = monthOf(day);
  const gridRef = useRef<HTMLTableElement>(null);
  const byKey = useRef(false);

  useEffect(() => {
    if (!byKey.current) return;
    byKey.current = false;
    gridRef.current?.querySelector<HTMLElement>('[tabindex="0"]')?.focus();
  }, [day]);

  function onKeyDown(event: KeyboardEvent) {
    const next = moveByKey(day, event.key, event.shiftKey);
    if (!next) return;
    event.preventDefault();
    byKey.current = true;
    setDay(clamp(next, min, max));
  }

  const near = [today, addDays(today, -1)];
  return (
    <div className="p-4 pt-2 sm:p-4">
      <div className="flex items-center justify-between">
        <Button type="button" variant="secondary" size="icon" className="rounded-full" aria-label={bs.expenses.previousMonth} disabled={month <= monthOf(min)} onClick={() => setDay(clamp(moveMonths(day, -1), min, max))}>
          <ChevronLeft className="size-5" aria-hidden />
        </Button>
        <p aria-live="polite" className="text-[1.0625rem] font-semibold">
          {bs.months[Number(month.slice(5)) - 1]} {month.slice(0, 4)}.
        </p>
        <Button type="button" variant="secondary" size="icon" className="rounded-full" aria-label={bs.expenses.nextMonth} disabled={month >= monthOf(max)} onClick={() => setDay(clamp(moveMonths(day, 1), min, max))}>
          <ChevronRight className="size-5" aria-hidden />
        </Button>
      </div>
      <table ref={gridRef} role="grid" aria-label={bs.expenses.calendar} className="mt-3 w-full table-fixed border-collapse sm:w-[19.25rem]" onKeyDown={onKeyDown}>
        <thead>
          <tr>
            {bs.weekdays.map((name) => (
              <th key={name} scope="col" abbr={name} className="h-8 text-[0.8125rem] font-medium text-muted-foreground">
                {name.slice(0, 3)}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {weeksOf(month).map((week) => (
            <tr key={week.find(Boolean)}>
              {week.map((date, index) => (
                <td key={index} aria-selected={date !== null && date === value} className="p-0 text-center">
                  {date && (
                    <button
                      ref={date === day ? startRef : undefined}
                      type="button"
                      tabIndex={date === day ? 0 : -1}
                      disabled={date < min || date > max}
                      aria-current={date === today ? 'date' : undefined}
                      aria-label={`${bs.weekdays[weekday(date)]}, ${formatDate(date)}`}
                      onClick={() => onPick(date)}
                      className={cn(
                        'mx-auto grid h-control w-full max-w-control cursor-pointer place-items-center rounded-full text-base tabular-nums outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:cursor-default disabled:text-muted-foreground/45',
                        date === value ? 'bg-mint font-bold text-ink' : 'enabled:hover:bg-sage/12',
                        date === today && date !== value && 'font-bold text-mint ring-1 ring-mint/50 ring-inset',
                      )}
                    >
                      {Number(date.slice(8))}
                    </button>
                  )}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
      <div className="grid grid-cols-2 gap-2 pt-3">
        {near.map((date) => (
          <Button key={date} type="button" variant="secondary" className="rounded-full" aria-pressed={date === value} onClick={() => onPick(date)}>
            {dayLabel(date, today)}
          </Button>
        ))}
      </div>
    </div>
  );
}
