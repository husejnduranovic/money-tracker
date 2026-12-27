import { formatDate, formatKm } from '@money-tracker/shared';
import type { ReactNode } from 'react';
import { BigAmount, percentOf } from '@/components/app/amount';
import { DayBars } from '@/components/app/charts';
import { BudgetRing, CategoryRing } from '@/components/app/rings';
import { Row } from '@/components/app/rows';
import { Soon } from '@/components/public/soon';
import { bs, expenseCount, site } from '@/text/bs';
import { BUDGET, DAYS_IN_MONTH, DAYS_LEFT, GOAL, newestFirst, sum, TODAY, totalsByCategory, totalsByDay, WEEK_START, YESTERDAY, type DemoExpense } from './data';

const text = site.app;

export function dayName(date: string): string {
  return date === TODAY ? text.today : date === YESTERDAY ? text.yesterday : formatDate(date).slice(0, 6);
}

const card = 'rounded-2xl bg-card';

/**
 * Početna. On a phone one column, on a computer a grid that uses the width. It looks at the width of its own
 * container, not of the screen, so the same component also makes the small pictures on the public pages.
 * "budget" is what the ring at the top shows: "soon" adds the mark, "no" shows what was spent instead.
 */
export function HomeView({ expenses, budget, entry, seeAll, highlight = 0 }: { expenses: DemoExpense[]; budget: 'yes' | 'soon' | 'no'; entry: ReactNode; seeAll: ReactNode; highlight?: number }) {
  const spent = sum(expenses);
  const left = Math.max(0, BUDGET - spent);
  // What can still be spent so that the goal is left over. Rounded down, so that it is never too much.
  const perDay = Math.floor((left - GOAL) / DAYS_LEFT);
  const categories = totalsByCategory(expenses);
  const days = totalsByDay(expenses);
  const latest = newestFirst(expenses).slice(0, 4);
  const totals = [
    { label: bs.home.today, amount: sum(expenses.filter(({ date }) => date === TODAY)) },
    { label: bs.home.week, amount: sum(expenses.filter(({ date }) => date >= WEEK_START)) },
    { label: bs.home.month, amount: spent },
  ];
  const spentRing = (size: number) => (
    <CategoryRing parts={categories} label={text.spentByCategory} size={size}>
      <p className="text-[17px] leading-6">{text.spent}</p>
      <BigAmount amount={spent} />
      <p className="text-[15px] leading-6 text-muted-foreground">{bs.months[11]}</p>
    </CategoryRing>
  );

  return (
    <div className="@container">
      <div className="mx-auto grid max-w-[430px] grid-cols-1 @2xl:max-w-none @2xl:grid-cols-12 @2xl:gap-5">
        <section aria-label={budget === 'no' ? text.spentByCategory : text.budget} className="relative pt-10 @2xl:col-span-6 @4xl:col-span-5 @2xl:row-span-2 @2xl:flex @2xl:flex-col @2xl:items-center @2xl:justify-center @2xl:rounded-2xl @2xl:border @2xl:border-sage/10 @2xl:bg-[radial-gradient(90%_70%_at_20%_0%,--alpha(var(--teal)/65%),transparent),radial-gradient(80%_60%_at_90%_0%,--alpha(var(--forest)/45%),transparent)] @2xl:bg-card @2xl:px-5 @2xl:py-7">
          {budget === 'soon' && (
            <p className="absolute top-3 left-1/2 flex -translate-x-1/2 items-center gap-2 text-sm text-foreground/85 @2xl:top-4 @2xl:left-4 @2xl:translate-x-0">
              {text.budget} <Soon />
            </p>
          )}
          {budget === 'no' ? (
            spentRing(264)
          ) : (
            <>
              <BudgetRing left={left / BUDGET} label={text.budgetLabel(percentOf(left, BUDGET), formatKm(BUDGET))}>
                <p className="text-[17px] leading-6">{text.left}</p>
                <BigAmount amount={left} />
                <p className="text-[15px] leading-6 text-foreground/75">{text.daysLeft(DAYS_LEFT)}</p>
              </BudgetRing>
              <p className="-mt-3 pb-6 text-center text-[14px] leading-5 text-foreground/75 @[22rem]:text-[15px] @2xl:mt-0 @2xl:pb-0">
                {perDay > 0 ? (
                  <>
                    {text.goal(formatKm(GOAL).replace(',00', ''))}
                    <span className="font-semibold whitespace-nowrap text-foreground">{formatKm(perDay)}</span>
                    {text.perDay}
                  </>
                ) : (
                  text.goalMissed
                )}
              </p>
            </>
          )}
        </section>

        <div className={`@2xl:col-span-6 @4xl:col-span-7 @2xl:self-start ${budget === 'no' ? 'pt-8 @2xl:pt-0' : ''}`}>{entry}</div>

        <section aria-label={bs.home.latest} className={`${card} mt-6 px-4 py-1 @2xl:col-span-6 @4xl:col-span-7 @2xl:mt-0 @2xl:px-5`}>
          <ul>
            {latest.map(({ id, item, date, category, amount }, index) => (
              <li key={id} className={index < highlight ? 'arrive grid' : ''} style={index < highlight ? { ['--wait' as string]: `${5.4 - index * 0.25}s` } : undefined}>
                <div className="min-h-0 overflow-clip">
                  <Row category={category} title={item} detail={dayName(date)} amount={amount} className="@2xl:py-3" />
                </div>
              </li>
            ))}
          </ul>
          {seeAll}
        </section>

        <section aria-label={text.byDay} className={`${card} hidden p-5 @2xl:col-span-6 @2xl:flex @2xl:flex-col @4xl:col-span-7`}>
          <dl className="grid grid-cols-2 gap-4 pb-5 @4xl:grid-cols-3">
            {totals.map(({ label, amount }, index) => (
              <div key={label} className={index === 2 ? 'order-first col-span-2 @4xl:order-none @4xl:col-span-1' : ''}>
                <dt className="text-sm text-muted-foreground">{label}</dt>
                <dd className="pt-0.5 text-lg @4xl:text-xl font-semibold tracking-tight tabular-nums">{formatKm(amount)}</dd>
              </div>
            ))}
          </dl>
          <DayBars days={days} daysInMonth={DAYS_IN_MONTH} label={text.byDayLabel('01.12.', '27.12.')} className="min-h-40" />
          <p className="flex items-center justify-between gap-3 pt-3 text-sm text-muted-foreground">
            {text.average(formatKm(Math.round(spent / days.length)))}
            {budget === 'soon' && <Soon />}
          </p>
        </section>

        <section aria-label={bs.expenses.byCategory} className="pt-12 @2xl:col-span-6 @4xl:col-span-5 @2xl:rounded-2xl @2xl:bg-card @2xl:p-5">
          {budget !== 'no' && <div className="@2xl:hidden">{spentRing(264)}</div>}
          <h2 className={`pb-4 text-[19px] leading-6 font-medium @2xl:pb-1 @2xl:text-base ${budget === 'no' ? '' : 'pt-8 @2xl:pt-0'}`}>{bs.expenses.byCategory}</h2>
          <ul className="rounded-2xl bg-card px-4 py-1 @2xl:px-0 @2xl:py-0">
            {categories.slice(0, 5).map(({ category, amount, count }, index) => (
              <li key={category} className={index === 4 ? 'hidden @2xl:block' : ''}>
                <Row category={category} title={bs.categories[category]} detail={expenseCount(count)} amount={amount} share={percentOf(amount, spent)} className="@2xl:py-2.5" />
              </li>
            ))}
          </ul>
        </section>
      </div>
    </div>
  );
}
