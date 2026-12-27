'use client';

import { EARLIEST_DATE, formatDate, parseDate, todayInSarajevo } from '@money-tracker/shared';
import { CalendarDays } from 'lucide-react';
import { useRef, useState } from 'react';
import type { FieldProps } from '@/components/field';
import { Input } from '@/components/ui/input';
import { withDots } from '@/lib/date-typing';
import { bs } from '@/text/bs';

/**
 * A date, always written as 27.12.2026. A normal date field follows the language of the browser, so in an English
 * one it would be 12/27/2026. Here only the calendar behind the button comes from the browser.
 * "value" and "onChange" use "2026-12-27", or empty text while what is typed isn't a date.
 */
export function DateField({ value, onChange, ...field }: FieldProps & { value: string; onChange: (date: string) => void }) {
  // What is being typed. Null: show the date itself.
  const [typed, setTyped] = useState<string | null>(null);
  const pickerRef = useRef<HTMLInputElement>(null);

  return (
    <div className="relative">
      <Input
        {...field}
        value={typed ?? (value && formatDate(value))}
        inputMode="numeric"
        placeholder={bs.expenses.datePlaceholder}
        autoComplete="off"
        maxLength={14}
        className="pr-12 tabular-nums"
        onChange={(event) => {
          const text = withDots(typed ?? (value && formatDate(value)), event.target.value);
          setTyped(text);
          onChange(parseDate(text) ?? '');
        }}
        onBlur={() => value && setTyped(null)}
      />
      <input
        ref={pickerRef}
        type="date"
        tabIndex={-1}
        aria-hidden
        value={value}
        min={EARLIEST_DATE}
        max={todayInSarajevo()}
        className="pointer-events-none absolute right-0 bottom-0 h-full w-12 opacity-0"
        onChange={(event) => {
          if (!event.target.value) return;
          setTyped(null);
          onChange(event.target.value);
        }}
      />
      <button
        type="button"
        aria-label={bs.expenses.openCalendar}
        className="absolute top-0 right-0 grid size-control place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
        onClick={() => {
          try {
            pickerRef.current?.showPicker();
          } catch {
            pickerRef.current?.focus(); // an old browser: the date can still be typed
          }
        }}
      >
        <CalendarDays className="size-5" aria-hidden />
      </button>
    </div>
  );
}
