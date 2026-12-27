'use client';

import { daysInMonth, groupByName, monthOf, type Category, type CategoryMonth, type Expense } from '@money-tracker/shared';
import { ArrowLeft, ChevronDown } from 'lucide-react';
import Link from 'next/link';
import { useState, type ReactNode } from 'react';
import { BigAmount, Km, percentOf } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { DayBars, MonthBars } from '@/components/app/charts';
import { SectionCard } from '@/components/app/section-card';
import { Skeleton } from '@/components/message';
import { cn } from '@/lib/utils';
import { bs, dayLabel, monthName, timesCount } from '@/text/bs';
import { Nothing } from './expenses-view';
import { comparison, Figure, isWhole, MonthPicker, type MonthChoice } from './month-parts';

const text = bs.expenses;
const waiting = <span className="pulse block h-6 w-24 max-w-full rounded-lg bg-muted" />;

/** One amount per day, up to today. */
function daysOf(expenses: Expense[], month: string, today: string): number[] {
  const days = Array.from({ length: month === monthOf(today) ? Number(today.slice(8)) : daysInMonth(month) }, () => 0);
  for (const { date, amount } of expenses) days[Number(date.slice(8)) - 1]! += amount;
  return days;
}

/** One category in one month: how much, is that more than usual, and on what. In the real app and in the demo. */
export function CategoryView({ category, backHref, spaceName, choice, today, figures, failed, isOpen, row, children }: { category: Category; backHref: string; spaceName: string; choice: MonthChoice; today: string; /** Empty while it loads. */ figures?: CategoryMonth; failed?: ReactNode; /** An expense that is being changed keeps its group open. */ isOpen: (expense: Expense) => boolean; row: (expense: Expense) => ReactNode; children?: ReactNode }) {
  const whole = isWhole(choice.month, today);
  const compared = figures && comparison(figures.total, figures.before, whole);
  return (
    <>
      <header className="flex items-center gap-3 pt-3 pb-1 lg:pt-6">
        <Link href={backHref} aria-label={text.back} className="raised press -ml-1 grid size-control shrink-0 place-items-center rounded-full bg-(--raise) outline-none focus-visible:ring-3 focus-visible:ring-ring">
          <ArrowLeft className="size-5" aria-hidden />
        </Link>
        <CategoryIcon category={category} size="tile" />
        <div className="min-w-0">
          <h1 className="text-2xl leading-8 font-bold tracking-tight">{bs.categories[category]}</h1>
          <p className="truncate text-[0.9375rem] leading-5 text-foreground/85">{spaceName}</p>
        </div>
      </header>
      <div className="grid grid-cols-1 items-start gap-5 pt-3 lg:grid-cols-[1.05fr_1fr] lg:gap-6">
        <div className="flex min-w-0 flex-col gap-5 lg:sticky lg:top-6 lg:gap-6">
          <section aria-label={text.total} className="main-card pastel @container bg-pastel-sand p-5 sm:p-7">
            <MonthPicker {...choice} />
            {failed || (
              <div className="@container pt-5">
                <p className="text-[0.9375rem] leading-5 text-muted-foreground">{text.total}</p>
                {figures ? <BigAmount amount={figures.total} fit={60} className="pt-1 leading-none" /> : <span className="pulse mt-1 block h-14 w-52 max-w-full rounded-xl bg-muted" />}
                <p className="min-h-6 pt-3 text-[1rem] leading-6 text-pretty">{compared}</p>
                <dl className="grid grid-cols-2 gap-2.5 pt-5">
                  <Figure label={text.average}>
                    {!figures ? waiting : figures.average ? <Km amount={figures.average.amount} /> : <span className="text-[1rem]">{text.noAverage}</span>}
                    {figures?.average && <span className="block pt-0.5 text-[0.8125rem] leading-4 font-normal text-muted-foreground">{text.averageOf(figures.average.months)}</span>}
                  </Figure>
                  <Figure label={text.shareLabel}>
                    {figures ? percentOf(figures.total, figures.monthTotal) : waiting}
                    {figures && (
                      <span className="block pt-0.5 text-[0.8125rem] leading-4 font-normal text-muted-foreground">
                        {text.of} <Km amount={figures.monthTotal} />
                      </span>
                    )}
                  </Figure>
                </dl>
              </div>
            )}
          </section>
          {figures && (figures.total > 0 || figures.average) && (
            <SectionCard title={text.months}>
              <MonthBars key={choice.month} months={figures.months} average={figures.average?.amount} />
            </SectionCard>
          )}
        </div>
        {figures ? (
          figures.expenses.length === 0 ? (
            <Nothing>{text.emptyCategory(monthName(choice.month))}</Nothing>
          ) : (
            <div className="flex min-w-0 flex-col gap-5 lg:gap-6">
              <NameList key={choice.month} expenses={figures.expenses} today={today} isOpen={isOpen} row={row} />
              <SectionCard title={text.days}>
                <DayBars key={choice.month} month={choice.month} days={daysOf(figures.expenses, choice.month, today)} daysInMonth={daysInMonth(choice.month)} />
              </SectionCard>
            </div>
          )
        ) : (
          !failed && (
            <div className="layer rounded-[1.5rem] px-4">
              <Skeleton rows={5} />
            </div>
          )
        )}
      </div>
      {children}
    </>
  );
}

/** The expenses, with equal ones joined: "Kafa, 14 puta, 31,00 KM". Tap to see each one. */
function NameList({ expenses, today, isOpen, row }: { expenses: Expense[]; today: string; isOpen: (expense: Expense) => boolean; row: (expense: Expense) => ReactNode }) {
  const [opened, setOpened] = useState<ReadonlySet<string>>(new Set());
  const toggle = (key: string) =>
    setOpened((old) => {
      const next = new Set(old);
      if (!next.delete(key)) next.add(key);
      return next;
    });
  return (
    <section>
      <h2 className="px-1 pb-3 text-[1.1875rem] leading-6 font-semibold tracking-[-0.01em] lg:pt-1">{text.onWhat}</h2>
      <ul className="layer divide-y divide-sage/10 rounded-[1.5rem]">
        {groupByName(expenses).map((group) => {
          if (group.count === 1) return <li key={group.key}>{row(group.expenses[0]!)}</li>;
          const isShown = opened.has(group.key) || group.expenses.some(isOpen);
          const listId = `grupa-${group.expenses[0]!.id}`;
          return (
            <li key={group.key}>
              <button type="button" aria-expanded={isShown} aria-controls={listId} onClick={() => toggle(group.key)} className="press-card group flex min-h-control w-full cursor-pointer items-center gap-3.5 rounded-2xl px-4 py-3 text-left outline-none hover:bg-sage/[0.07] focus-visible:ring-3 focus-visible:ring-ring">
                <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
                  <span className="min-w-0 flex-[1_1_5.5rem]">
                    <span className="line-clamp-3 text-[1.0625rem] leading-6 wrap-anywhere">{group.name}</span>
                    <span className="block text-[0.9375rem] leading-5 text-muted-foreground">
                      {timesCount(group.count)} · {text.lastTime(dayLabel(group.expenses[0]!.date, today).toLowerCase())}
                    </span>
                  </span>
                  <Km amount={group.amount} className="ml-auto text-right font-medium" />
                </span>
                <ChevronDown className={cn('size-5 shrink-0 text-muted-foreground transition-transform motion-reduce:transition-none', isShown && 'rotate-180')} aria-hidden />
              </button>
              {isShown && (
                <ul id={listId} aria-label={group.name} className="inset mx-2 mb-2 divide-y divide-sage/10 rounded-[1.125rem]">
                  {group.expenses.map((expense) => (
                    <li key={expense.id}>{row(expense)}</li>
                  ))}
                </ul>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
