import { budgetOf } from './budget.js';
import { addMonths, daysInMonth, monthOf, monthRange, startOfWeek, weekday } from './dates.js';
import type { Category, CategoryMonth, MonthAmount, Summary } from './expenses.js';
import { divideAmount, median } from './money.js';
import { busiestWeekday, usualDay, usualRange, type DailyExpense } from './patterns.js';
import { isRentOrBill } from './protected.js';

// Every total in the app is calculated here, from the amounts in feninga. The API and the demo use the same code,
// so they can't show different numbers for the same expenses.

/** Expenses of one day and category together. A single expense is one too, with count 1. */
export interface DayTotal {
  date: string;
  category: Category;
  amount: number;
  count: number;
}

export const MONTHS_IN_CHART = 6;
const LARGEST = 5;
/** With fewer expenses "expected until the end of the month" would be a guess. */
const ENOUGH_BEFORE = 20; // in up to three earlier months together
const ENOUGH_NOW = 10; // in this month, when there is no earlier one

const sum = (list: readonly { amount: number }[]) => list.reduce((total, { amount }) => total + amount, 0);
const countOf = (rows: readonly DayTotal[]) => rows.reduce((all, { count }) => all + count, 0);
const inMonth = (rows: readonly DayTotal[], month: string) => rows.filter(({ date }) => monthOf(date) === month);
const dayOf = (date: string) => Number(date.slice(8));
const dateIn = (month: string, day: number) => `${month}-${String(day).padStart(2, '0')}`;

/**
 * A month counts for comparisons only if this person was already writing down expenses near its start. Otherwise
 * someone who began on 20 November would see that December is "three times more expensive".
 */
export const isWholeMonth = (month: string, first: string | null) => first !== null && first <= dateIn(month, 7);

/** The last day that counts in a month: today in the current one, otherwise its end. */
const lastDayOf = (month: string, today: string) => (month === monthOf(today) ? dayOf(today) : daysInMonth(month));

/** The same part of the month before. The current month until today is compared with the last one until that day. */
export function partBefore(month: string, today: string, first: string | null): { from: string; until: string } | null {
  const earlier = addMonths(month, -1);
  if (!isWholeMonth(earlier, first)) return null;
  const end = daysInMonth(earlier);
  // A finished month is compared with a whole month, also when that one was longer.
  const until = month === monthOf(today) ? Math.min(dayOf(today), end) : end;
  return { from: dateIn(earlier, 1), until: dateIn(earlier, until) };
}

const upTo = (rows: readonly DayTotal[], { from, until }: { from: string; until: string }) => rows.filter(({ date }) => date >= from && date <= until);

/**
 * The last of the six months in a chart. The chart goes back in whole steps of six months from the current one, so
 * that its bars stay in their places when someone taps one of them.
 */
export function lastInChart(month: string, today: string): string {
  let last = monthOf(today);
  if (month > last) return month;
  while (addMonths(last, -MONTHS_IN_CHART) >= month) last = addMonths(last, -MONTHS_IN_CHART);
  return last;
}

/** Six months, up to the given one. A month without expenses is there with zero. */
export function monthsUpTo(rows: readonly DayTotal[], month: string): MonthAmount[] {
  return Array.from({ length: MONTHS_IN_CHART }, (_, index) => {
    const one = addMonths(month, index + 1 - MONTHS_IN_CHART);
    return { month: one, amount: sum(inMonth(rows, one)) };
  });
}

/**
 * What the current month will probably cost: what is spent already, plus what usually comes after this day. "Usually"
 * is the middle one of the last three months, so rent on the first doesn't count twice and one holiday changes
 * nothing. Without an earlier month it is the average per day, without bills, because those come once. Empty when too
 * little is written down, or when nothing usually came after this day: "you will spend what you have spent" with days
 * still left says nothing.
 */
function expectedRest(rows: readonly DayTotal[], month: string, today: string, first: string | null): Summary['selected']['expectedFrom'] {
  const day = dayOf(today);
  const left = daysInMonth(month) - day;
  if (left === 0) return { rest: 0, months: [] };
  const earlier = [1, 2, 3].map((count) => addMonths(month, -count)).filter((one) => isWholeMonth(one, first));
  if (earlier.length > 0) {
    if (countOf(earlier.flatMap((one) => inMonth(rows, one))) < ENOUGH_BEFORE) return null;
    const months = earlier.map((one) => ({ month: one, amount: sum(inMonth(rows, one).filter(({ date }) => dayOf(date) > day)) }));
    const rest = median(months.map(({ amount }) => amount));
    return rest === 0 ? null : { rest, months };
  }
  if (day < 7 || !isWholeMonth(month, first) || countOf(inMonth(rows, month)) < ENOUGH_NOW) return null;
  const rest = divideAmount(sum(inMonth(rows, month).filter(({ category }) => category !== 'bills')) * left, day);
  return rest === 0 ? null : { rest, months: [] };
}

/** What was spent in the same part of the month before. Zero is nothing to compare with. */
function amountBefore(rows: readonly DayTotal[], part: ReturnType<typeof partBefore>): { amount: number; until: string } | null {
  const amount = part ? sum(upTo(rows, part)) : 0;
  return part && amount > 0 ? { amount, until: part.until } : null;
}

/** The average of up to five whole months before this one. */
function averageBefore(rows: readonly DayTotal[], month: string, first: string | null): CategoryMonth['average'] {
  const earlier = monthsUpTo(rows, month).slice(0, -1).filter((one) => isWholeMonth(one.month, first));
  const total = sum(earlier);
  return total === 0 ? null : { amount: divideAmount(total, earlier.length), months: earlier.length, total };
}

/**
 * Everything on Početna and at the top of Troškovi. "rows" must hold what "summaryRanges" says. "first" is the day of
 * the very first expense in this space. "largestOf" holds the largest expense of each category in this month. "daily"
 * holds single expenses, as "dailyRanges" says: only their names show which of them are rent.
 */
export function summarize({ rows, largest, largestOf = [], daily, first, today, month, budget = null, goal = 0 }: { daily: readonly DailyExpense[]; budget?: number | null; goal?: number; largestOf?: readonly { category: Category; item: string; amount: number }[]; rows: readonly DayTotal[]; largest: readonly Summary['selected']['largest'][number][]; first: string | null; today: string; month: string }): Summary {
  const selected = inMonth(rows, month);
  const days = lastDayOf(month, today);
  const part = partBefore(month, today, first);
  const total = sum(selected);
  const expectedFrom = month === monthOf(today) ? expectedRest(rows, month, today, first) : null;

  const categoryOf = (category: Category): Summary['selected']['categories'][number] => {
    const all = rows.filter((one) => one.category === category);
    const own = inMonth(all, month);
    const top = largestOf.find((one) => one.category === category);
    return {
      category,
      amount: sum(own),
      count: countOf(own),
      before: amountBefore(all, part)?.amount ?? null,
      usual: averageBefore(all, month, first)?.amount ?? null,
      months: monthsUpTo(all, month).filter((one) => one.month === month || isWholeMonth(one.month, first)).map(({ amount }) => amount),
      last: own.reduce((last, { date }) => (date > last ? date : last), own[0]!.date),
      largest: top ? { item: top.item, amount: top.amount } : null,
    };
  };
  const perDay: number[] = Array.from({ length: days }, () => 0);
  for (const { date, amount } of selected) perDay[dayOf(date) - 1]! += amount;
  const fixed: number[] = perDay.map(() => 0);
  for (const one of daily) if (monthOf(one.date) === month && isRentOrBill(one)) fixed[dayOf(one.date) - 1]! += one.amount;
  const past = usualRange(today);
  const busiest = busiestWeekday(daily, first, today);

  const week = startOfWeek(today);
  const spentToday = sum(rows.filter(({ date }) => date === today));
  const spentThisMonth = sum(inMonth(rows, monthOf(today)));
  return {
    today: spentToday,
    week: sum(rows.filter(({ date }) => date >= week && date <= today)),
    month: spentThisMonth,
    selected: {
      month,
      total,
      count: countOf(selected),
      before: amountBefore(rows, part),
      perDay: divideAmount(total, days),
      expected: expectedFrom && total + expectedFrom.rest,
      expectedFrom,
      categories: [...new Set(selected.map(({ category }) => category))]
        .map(categoryOf)
        .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category)),
      days: perDay.map((amount, index) => amount - fixed[index]!),
      fixedDays: fixed,
      largest: [...largest].sort((a, b) => b.amount - a.amount || b.date.localeCompare(a.date) || a.id.localeCompare(b.id)).slice(0, LARGEST),
    },
    months: monthsUpTo(rows, lastInChart(month, today)),
    budget: budget === null ? null : budgetOf({ amount: budget, goal, spent: spentThisMonth, spentToday, today }),
    comparedToday: usualDay(daily.filter(({ date }) => date === today), daily.filter(({ date }) => date >= past.from && date <= past.until)),
    busyToday: busiest?.weekday === weekday(today) ? busiest : null,
  };
}

/** The page of one category. "rows" holds every category, because the share needs the whole month. */
export function categoryFigures({ rows, first, today, month, category }: { rows: readonly DayTotal[]; first: string | null; today: string; month: string; category: Category }): Omit<CategoryMonth, 'expenses'> {
  const own = rows.filter((row) => row.category === category);
  return {
    category,
    month,
    total: sum(inMonth(own, month)),
    monthTotal: sum(inMonth(rows, month)),
    before: amountBefore(own, partBefore(month, today, first)),
    months: monthsUpTo(own, lastInChart(month, today)),
    average: averageBefore(own, month, first),
  };
}

/** Which days have to be loaded for "summarize", as from (included) and before (not included). */
export function summaryRanges(month: string, today: string): { from: string; before: string }[] {
  const current = monthOf(today);
  const last = lastInChart(month, today);
  return [
    // From five months before the selected one, for its average, to the end of the chart.
    { from: monthRange(addMonths(month, 1 - MONTHS_IN_CHART)).from, before: monthRange(last).before },
    // The week can begin in the month before.
    ...(last === current ? [] : [{ from: monthRange(addMonths(current, -1)).from, before: monthRange(current).before }]),
  ];
}

/** Which single expenses "summarize" needs, both days included: the selected month, and what today is compared with. */
export const dailyRanges = (month: string, today: string): { from: string; until: string }[] => [
  { from: `${month}-01`, until: `${month}-${daysInMonth(month)}` },
  { from: usualRange(today).from, until: today },
];
