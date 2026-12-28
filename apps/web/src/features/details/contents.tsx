'use client';

import { addDays, formatDate, formatKm, weekday, type Category, type Expense } from '@money-tracker/shared';
import { ChevronDown, ChevronLeft, ChevronRight, Plus } from 'lucide-react';
import { useState, type MouseEvent, type ReactNode } from 'react';
import { BigAmount, Km } from '@/components/app/amount';
import { LinkButton } from '@/components/link-button';
import { LoadError, Skeleton } from '@/components/message';
import { Button } from '@/components/ui/button';
import { ExpenseRows } from '@/features/expenses/expense-rows';
import { sumOf } from '@/features/expenses/list';
import { Switch } from '@/features/expenses/month-parts';
import { holdPlace } from '@/lib/hold-place';
import { cn } from '@/lib/utils';
import { bs, dayLabel, usualSentence } from '@/text/bs';
import { DetailsFrame, useDetails, type Loaded, type Query } from './details';

const text = bs.details;
const SHOWN = 8;

/** The number and its words. With room for it they stand beside the expenses, otherwise above them. */
function Beside({ about, children }: { about: ReactNode; children: ReactNode }) {
  return (
    <div className="grid gap-x-10 gap-y-3 @3xl:grid-cols-[minmax(0,1fr)_minmax(0,1.6fr)]">
      <div className="@container min-w-0">{about}</div>
      <div className="min-w-0">{children}</div>
    </div>
  );
}

const Words = ({ children }: { children: ReactNode }) => <p className="max-w-[52ch] pt-2 text-[1rem] leading-6 text-pretty">{children}</p>;
const total = (amount: number | undefined) => (amount === undefined ? <span className="pulse mt-2 block h-9 w-36 rounded-xl bg-muted" /> : <BigAmount amount={amount} fit={38} className="pt-2 leading-none" />);

/** One day: its expenses, compared with a usual day, and the way to the days beside it. */
export function DayDetails({ date, category, onDate }: { date: string; category?: Category; onDate: (date: string) => void }) {
  const { today, first, showAuthor, useExpenses, addHref, dayHref } = useDetails()!;
  const { data, error, retry } = useExpenses({ from: date, until: date, category });
  const label = dayLabel(date, today);
  const usual = data?.usual && usualSentence(data.usual, date === today);
  const goTo = (event: MouseEvent<HTMLElement>, days: number) => {
    holdPlace(event.currentTarget);
    onDate(addDays(date, days));
  };
  const step = 'raised press grid size-control shrink-0 place-items-center rounded-full bg-secondary outline-none focus-visible:ring-3 focus-visible:ring-ring disabled:opacity-40';
  return (
    <DetailsFrame steady title={`${bs.weekdays[weekday(date)]}, ${formatDate(date)}`} detail={[label !== formatDate(date) && label, category && bs.categories[category]].filter(Boolean).join(' · ')}>
      <Beside
        about={
          <>
            <div className="flex items-end justify-between gap-3">
              <div className="@container min-w-0 flex-1" aria-live="polite">
                {total(data?.total)}
              </div>
              <div className="flex gap-2">
                <button type="button" className={step} aria-label={text.previousDay} disabled={date <= first} onClick={(event) => goTo(event, -1)}>
                  <ChevronLeft className="size-5" aria-hidden />
                </button>
                <button type="button" className={step} aria-label={text.nextDay} disabled={date >= today} onClick={(event) => goTo(event, 1)}>
                  <ChevronRight className="size-5" aria-hidden />
                </button>
              </div>
            </div>
            {usual && (
              <>
                <p className="pt-3 text-[1.0625rem] leading-6 font-semibold text-pretty">{usual}</p>
                <p className="max-w-[46ch] pt-0.5 text-[0.875rem] leading-5 text-pretty text-muted-foreground">{text.usualNote(formatKm(data.usual!.usual))} {(!category || data.usual!.without) && text.usualWithout}</p>
              </>
            )}
          </>
        }
      >
        {error !== undefined && !data ? (
          <LoadError error={error} retry={retry} />
        ) : !data ? (
          <Skeleton rows={3} />
        ) : data.expenses.length === 0 ? (
          <p className="py-3 text-[1.0625rem] leading-6 text-muted-foreground">{text.emptyDay}</p>
        ) : (
          <ExpenseRows key={date} expenses={data.expenses} showAuthor={showAuthor} limit={SHOWN} />
        )}
        <div className="flex flex-wrap gap-2 pt-3">
          {addHref && (
            <LinkButton href={addHref(date)} variant="outline" className="h-auto! min-h-control flex-[1_1_auto] rounded-full py-2 whitespace-normal">
              <Plus aria-hidden /> {text.addOnDay}
            </LinkButton>
          )}
          {category && (
            <LinkButton href={dayHref(date)} variant="outline" className="flex-[1_1_auto] rounded-full">
              {text.wholeDay} <ChevronRight aria-hidden />
            </LinkButton>
          )}
        </div>
      </Beside>
    </DetailsFrame>
  );
}

export interface Part {
  label: string;
  query: Query;
  /** For a number that leaves something out, such as bills. */
  only?: (expense: Expense) => boolean;
}

/**
 * Any other number: the expenses it is made of. "words" explain it when it isn't simply their sum. With two parts, as
 * in "more than last month", a switch shows the expenses of one or the other.
 */
export function ListDetails({ title, detail, amount, words = [], parts }: { title: string; detail?: string; /** The number that was tapped, if it isn't the sum of the expenses. */ amount?: number; words?: string[]; parts: Part[] }) {
  const { useExpenses } = useDetails()!;
  const [chosen, setChosen] = useState('0');
  const part = parts[Number(chosen)] ?? parts[0]!;
  const loaded = useExpenses(part.query);
  const expenses = loaded.data && (part.only ? loaded.data.expenses.filter(part.only) : loaded.data.expenses);
  return (
    <DetailsFrame title={title} detail={detail}>
      <Beside
        about={
          <>
            {total(amount ?? (expenses && sumOf(expenses)))}
            {words.map((sentence) => (
              <Words key={sentence}>{sentence}</Words>
            ))}
          </>
        }
      >
        {parts.length > 1 && <Switch label={text.which} value={chosen} options={parts.map(({ label }, index) => ({ value: String(index), label }))} onChange={setChosen} className="mb-2" />}
        <LoadedRows key={part.label} loaded={loaded} expenses={expenses} withSum={amount !== undefined} />
      </Beside>
    </DetailsFrame>
  );
}

/** The expenses behind one suggested cut. */
export function CutDetails({ code, name, words }: { code: string; name: string; words: string[] }) {
  const loaded = useDetails()!.useCut(code);
  return (
    <DetailsFrame title={name} detail={text.last30}>
      <Beside about={<>{total(loaded.data?.total)}{words.map((sentence) => <Words key={sentence}>{sentence}</Words>)}</>}>
        <LoadedRows loaded={loaded} expenses={loaded.data?.expenses} />
      </Beside>
    </DetailsFrame>
  );
}

function LoadedRows({ loaded, expenses, withSum = false }: { loaded: Loaded; expenses?: Expense[]; withSum?: boolean }) {
  const { today, showAuthor } = useDetails()!;
  if (!expenses) return loaded.error !== undefined ? <LoadError error={loaded.error} retry={loaded.retry} /> : <Skeleton rows={4} />;
  if (expenses.length === 0) return <p className="py-3 text-[1.0625rem] leading-6 text-muted-foreground">{text.emptyDay}</p>;
  return (
    <>
      {withSum && (
        <p className="flex flex-wrap justify-between gap-x-3 pt-2 text-[0.9375rem] leading-6 text-muted-foreground">
          {text.together} <Km amount={sumOf(expenses)} className="ml-auto font-semibold text-foreground" />
        </p>
      )}
      <ExpenseRows expenses={expenses} showAuthor={showAuthor} today={today} limit={SHOWN} />
    </>
  );
}

/** A number that is a single expense. */
export function OneDetails({ title, expense }: { title: string; expense: Expense }) {
  const { today, showAuthor } = useDetails()!;
  return (
    <DetailsFrame title={title}>
      <Beside about={total(expense.amount)}>
        <ExpenseRows expenses={[expense]} showAuthor={showAuthor} today={today} />
      </Beside>
    </DetailsFrame>
  );
}

/** A calculated number: one or two simple sentences with the real numbers, and the parts it was added up from. */
export function WordsDetails({ title, amount, words, rows = [] }: { title: string; amount?: number; words: string[]; rows?: { label: string; amount: number }[] }) {
  return (
    <DetailsFrame title={title}>
      {amount !== undefined && <div className="@container">{total(amount)}</div>}
      {words.map((sentence) => (
        <Words key={sentence}>{sentence}</Words>
      ))}
      {rows.length > 0 && (
        <dl className="mt-3 max-w-xl divide-y divide-border">
          {rows.map((row) => (
            <div key={row.label} className="flex flex-wrap justify-between gap-x-3 py-2.5 leading-6">
              <dt className="min-w-0 wrap-anywhere">{row.label}</dt>
              <dd className="ml-auto font-medium">
                <Km amount={row.amount} />
              </dd>
            </div>
          ))}
        </dl>
      )}
    </DetailsFrame>
  );
}

/** The way to the expenses for places where a whole card would be too much. */
export function ShowExpenses({ id, name }: { id: string; name: string }) {
  const details = useDetails();
  if (!details) return null;
  const isOpen = details.open === id;
  return (
    <Button variant="ghost" className="-mr-2 -mb-2 gap-1 rounded-full text-muted-foreground" aria-expanded={isOpen} aria-label={`${text.show}: ${name}`} onClick={() => (isOpen ? details.close() : details.show(id))}>
      {isOpen ? text.hide : text.show}
      <ChevronDown className={cn('transition-transform motion-reduce:transition-none', isOpen && 'rotate-180')} aria-hidden />
    </Button>
  );
}
