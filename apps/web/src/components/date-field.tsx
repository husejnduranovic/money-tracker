'use client';

import { Popover } from '@base-ui/react/popover';
import { EARLIEST_DATE, formatDate, parseDate } from '@money-tracker/shared';
import { CalendarDays } from 'lucide-react';
import { useRef, useState } from 'react';
import { Calendar } from '@/components/calendar';
import type { FieldProps } from '@/components/field';
import { SheetTitle } from '@/components/picker';
import { Input } from '@/components/ui/input';
import { withDots } from '@/lib/date-typing';
import { useToday } from '@/lib/use-today';
import { bs } from '@/text/bs';

/**
 * A date, always written as 27.12.2026. It can be typed, or chosen in our own calendar. Nothing here comes from the
 * browser, whose date field and calendar follow its own language.
 * "value" and "onChange" use "2026-12-27", or empty text while what is typed isn't a date.
 */
export function DateField({ value, onChange, ...field }: FieldProps & { value: string; onChange: (date: string) => void }) {
  // What is being typed. Null: show the date itself.
  const [typed, setTyped] = useState<string | null>(null);
  const [open, setOpen] = useState(false);
  const placeRef = useRef<HTMLDivElement>(null);
  const startRef = useRef<HTMLButtonElement>(null);
  const today = useToday();

  return (
    <div ref={placeRef} className="relative">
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
      <Popover.Root open={open} onOpenChange={setOpen} modal>
        <Popover.Trigger
          aria-label={bs.expenses.openCalendar}
          className="absolute top-0 right-0 grid size-control cursor-pointer place-items-center rounded-lg text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
        >
          <CalendarDays className="size-5" aria-hidden />
        </Popover.Trigger>
        <Popover.Portal>
          <Popover.Backdrop className="sheet-backdrop" />
          <Popover.Positioner anchor={placeRef} align="end" sideOffset={8} collisionPadding={12} className="sheet-place">
            <Popover.Popup initialFocus={startRef} aria-label={bs.expenses.calendar} className="sheet">
              <SheetTitle title={bs.expenses.date} onClose={() => setOpen(false)} />
              <Calendar
                startRef={startRef}
                value={value}
                today={today}
                min={EARLIEST_DATE}
                max={today}
                onPick={(date) => {
                  setTyped(null);
                  onChange(date);
                  setOpen(false);
                }}
              />
            </Popover.Popup>
          </Popover.Positioner>
        </Popover.Portal>
      </Popover.Root>
    </div>
  );
}
