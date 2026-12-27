'use client';

import { ChevronRight, CircleAlert, CircleHelp } from 'lucide-react';
import { useEffect, useRef, type ReactNode } from 'react';
import { BigAmount, Km } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { Field } from '@/components/field';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { useToday } from '@/lib/use-today';
import { cn } from '@/lib/utils';
import { bs, dayWithDate, expenseCount } from '@/text/bs';
import { understoodAmount } from './expense-draft';
import { ExpenseFields } from './expense-fields';
import type { ResultRow, Rows } from './use-rows';

/** The date a row is compared with for "Danas" and "Jučer". The demo has its own. */
type Today = string;

/**
 * What came out of a sentence: the total as a large number, then each expense. Touching one opens its fields.
 * Nothing is saved before "Sačuvaj". The real app and the demo use the same card.
 */
export function ResultCard({
  rows,
  today,
  title = bs.add.preview,
  text = bs.add.previewText,
  notice,
  busy = false,
  scroll = false,
  onSave,
  onCancel,
  children,
}: {
  rows: Rows;
  today?: Today;
  title?: string;
  text?: string;
  /** A warning above the expenses. */
  notice?: ReactNode;
  busy?: boolean;
  /** Bring the card into view when it appears below the edge of the screen. */
  scroll?: boolean;
  /** Returns false when something must still be fixed. */
  onSave: () => Promise<boolean> | boolean;
  /** Also called when the last expense is removed. */
  onCancel?: () => void;
  /** Between the expenses and the button: the space, an error. */
  children?: ReactNode;
}) {
  const realToday = useToday();
  const formRef = useRef<HTMLFormElement>(null);
  const titleRef = useRef<HTMLHeadingElement>(null);

  // Keyboards and screen readers continue here, not at the old button.
  useEffect(() => {
    titleRef.current?.focus({ preventScroll: true });
    const form = formRef.current;
    if (scroll && form && form.getBoundingClientRect().bottom > window.innerHeight) form.scrollIntoView({ block: 'nearest' });
  }, [scroll]);

  async function submit() {
    if (busy || (await onSave())) return;
    requestAnimationFrame(() => formRef.current?.querySelector<HTMLElement>('[aria-invalid="true"]')?.focus());
  }

  return (
    <form
      ref={formRef}
      noValidate
      className="appear main-card pastel flex scroll-mt-20 flex-col bg-pastel-mint p-3 sm:p-4"
      onSubmit={(event) => {
        event.preventDefault();
        void submit();
      }}
    >
      <div className="@container px-2 pt-2 pb-4 sm:px-2.5">
        <h2 ref={titleRef} tabIndex={-1} className="text-[1.0625rem] font-semibold outline-none">
          {title}
        </h2>
        <div aria-live="polite" className="pt-2">
          <span className="sr-only">{bs.add.total}: </span>
          <BigAmount amount={rows.sum} fit={60} className="leading-none" />
          <p className="pt-2 text-[0.9375rem] leading-5 text-muted-foreground">
            {expenseCount(rows.rows.length)}
            {!rows.complete && <span className="font-medium text-foreground">. {bs.add.totalIncomplete}</span>}
          </p>
        </div>
      </div>
      {notice}
      <ul className="flex flex-col gap-1.5">
        {rows.rows.map((row, index) => (
          <Result
            key={row.id}
            row={row}
            number={index + 1}
            today={today ?? realToday}
            busy={busy}
            onChange={(update) => rows.change(row.id, update)}
            onToggle={() => rows.toggle(row.id)}
            onRemove={
              rows.rows.length === 1 && !onCancel
                ? undefined
                : () => {
                    if (rows.rows.length === 1) onCancel?.();
                    else {
                      rows.remove(row.id);
                      titleRef.current?.focus({ preventScroll: true });
                    }
                  }
            }
          />
        ))}
      </ul>
      {children && <div className="flex flex-col gap-3 px-2 pt-5 empty:hidden sm:px-2.5">{children}</div>}
      <p className="px-2 pt-4 pb-3 text-[0.9375rem] leading-5 text-pretty text-muted-foreground sm:px-2.5">{text}</p>
      <Button type="submit" className="h-14! rounded-full text-[1.0625rem]" disabled={busy}>
        {busy ? bs.common.saving : bs.common.save}
      </Button>
      {onCancel && (
        <Button type="button" variant="ghost" className="mt-1 rounded-full text-[0.9375rem]" disabled={busy} onClick={onCancel}>
          {bs.common.cancel}
        </Button>
      )}
    </form>
  );
}

function Result({
  row,
  number,
  today,
  busy,
  onChange,
  onToggle,
  onRemove,
}: {
  row: ResultRow;
  number: number;
  today: Today;
  busy: boolean;
  onChange: (update: Partial<ResultRow['draft']>) => void;
  onToggle: () => void;
  onRemove?: () => void;
}) {
  const { draft, problems, amountNote, maybeNotSpent, askAmount, open } = row;
  const itemRef = useRef<HTMLLIElement>(null);
  const amount = understoodAmount(draft);

  /** The pressed button disappears, so the keyboard continues in the same row. */
  function toggle() {
    onToggle();
    requestAnimationFrame(() => (itemRef.current?.querySelector<HTMLElement>('[aria-invalid="true"], [data-start]') ?? itemRef.current)?.focus());
  }

  if (open) {
    return (
      <li ref={itemRef} tabIndex={-1} role="group" aria-label={bs.add.row(number)} className={cn('flex flex-col gap-4 rounded-[1.25rem] p-4 outline-none', maybeNotSpent ? 'bg-note ring-1 ring-note-line/60' : 'bg-background')}>
        {/* A row without a name opens by itself. The question must be there too: "posudio 50 maraka" often has no name. */}
        {maybeNotSpent && (
          <p className="flex items-start gap-2.5 text-[0.9375rem] leading-5 font-medium text-note-text">
            <CircleHelp className="size-[18px] shrink-0" aria-hidden /> {bs.add.maybeNotSpent}
          </p>
        )}
        <ExpenseFields draft={draft} problems={problems} amountNote={amountNote} onChange={onChange} />
        <div className="flex gap-2">
          <Button type="button" variant="secondary" className="flex-1 rounded-full" disabled={busy} onClick={toggle}>
            {bs.add.done}
          </Button>
          {onRemove && (
            <Button type="button" variant="destructive" className="rounded-full" aria-label={bs.add.removeLabel(number)} disabled={busy} onClick={onRemove}>
              {bs.add.remove}
            </Button>
          )}
        </div>
      </li>
    );
  }

  const euros = draft.currency === 'EUR' && amount && bs.expenses.entered(`${draft.amount} ${bs.expenses.currencies.EUR}`);
  const category = draft.category && bs.categories[draft.category];
  const details = [draft.date && dayWithDate(draft.date, today), amountNote, euros].filter(Boolean);
  return (
    <li ref={itemRef} tabIndex={-1} className={cn('rounded-[1.25rem] outline-none', maybeNotSpent || (askAmount && (problems.amount || !amount)) ? 'bg-note ring-1 ring-note-line/60' : 'bg-background')}>
      <button
        type="button"
        data-start
        disabled={busy}
        aria-label={bs.expenses.editLabel([draft.item, amount ?? bs.add.noAmount, category, ...details].join(', '))}
        onClick={toggle}
        className="flex w-full items-center gap-3 rounded-[1.25rem] px-3 py-2.5 text-left outline-none focus-visible:ring-3 focus-visible:ring-ring"
      >
        {draft.category && <CategoryIcon category={draft.category} tone="ink" size="md" />}
        <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
          <span className="min-w-0 flex-[1_1_6rem]">
            <span className="block text-[1.0625rem] leading-6 font-medium wrap-anywhere">
              {draft.item} <span className="ml-0.5 text-[0.875rem] font-normal text-muted-foreground">{category}</span>
            </span>
            <span className="block text-[0.875rem] leading-5 text-muted-foreground wrap-anywhere">{details.join(' · ')}</span>
          </span>
          {amount && <Km text={amount} className="ml-auto text-right text-[1.0625rem] font-semibold" />}
        </span>
        <ChevronRight className="-mr-1 size-5 shrink-0 text-muted-foreground" aria-hidden />
      </button>
      {maybeNotSpent && (
        <div className="flex flex-wrap items-center gap-x-2.5 gap-y-1 px-3 pb-3">
          <CircleHelp className="size-[18px] shrink-0 text-note-text" aria-hidden />
          <p className="min-w-0 flex-[1_1_12rem] text-[0.9375rem] leading-5 font-medium text-note-text">{bs.add.maybeNotSpent}</p>
          {onRemove && (
            <Button type="button" variant="ghost" className="ml-auto rounded-full text-note-text" aria-label={bs.add.removeLabel(number)} disabled={busy} onClick={onRemove}>
              {bs.add.remove}
            </Button>
          )}
        </div>
      )}
      {askAmount && (
        <div className="flex items-start gap-2.5 px-3 pb-3.5">
          <CircleAlert className={cn('mt-0.5 size-[18px] shrink-0 text-note-text', !problems.amount && amount && 'invisible')} aria-hidden />
          <Field label={bs.add.amountIn(bs.expenses.currencies[draft.currency])} problem={problems.amount} problemClass="text-note-text font-medium" className="flex-1">
            {(field) => (
              <Input
                {...field}
                value={draft.amount}
                inputMode="decimal"
                autoComplete="off"
                placeholder={bs.expenses.amountPlaceholder}
                className="max-w-44 bg-field text-lg font-semibold tabular-nums"
                onChange={(event) => onChange({ amount: event.target.value })}
              />
            )}
          </Field>
        </div>
      )}
    </li>
  );
}
