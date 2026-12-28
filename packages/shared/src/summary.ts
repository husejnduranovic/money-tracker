import { budgetOf } from './budget.js';
import { addMonths, daysInMonth, monthOf, monthRange, startOfWeek } from './dates.js';
import type { Category, CategoryMonth, MonthAmount, Summary } from './expenses.js';
import { divideAmount, median } from './money.js';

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
const LARGEST = 3;

const sum = (list: readonly { amount: number }[]) => list.reduce((total, { amount }) => total + amount, 0);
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
 * nothing. Without an earlier month it is the average per day, without bills, because those come once.
 */
function expectedRest(rows: readonly DayTotal[], month: string, today: string, first: string | null): Summary['selected']['expectedFrom'] {
  const day = dayOf(today);
  const left = daysInMonth(month) - day;
  if (left === 0) return { rest: 0, months: [] };
  const earlier = [1, 2, 3].map((count) => addMonths(month, -count)).filter((one) => isWholeMonth(one, first));
  if (earlier.length > 0) {
    const months = earlier.map((one) => ({ month: one, amount: sum(inMonth(rows, one).filter(({ date }) => dayOf(date) > day)) }));
    return { rest: median(months.map(({ amount }) => amount)), months };
  }
  if (day < 7 || !isWholeMonth(month, first)) return null;
  return { rest: divideAmount(sum(inMonth(rows, month).filter(({ category }) => category !== 'bills')) * left, day), months: [] };
}

/**
 * Everything on Početna and at the top of Troškovi. "rows" must hold what "summaryRanges" says. "first" is the day of the very first expense in this space.
 */
export function summarize({ rows, largest, first, today, month, budget = null, goal = 0 }: { budget?: number | null; goal?: number; rows: readonly DayTotal[]; largest: readonly Summary['selected']['largest'][number][]; first: string | null; today: string; month: string }): Summary {
  const selected = inMonth(rows, month);
  const days = lastDayOf(month, today);
  const part = partBefore(month, today, first);
  const before = part && upTo(rows, part);
  const total = sum(selected);
  const expectedFrom = month === monthOf(today) ? expectedRest(rows, month, today, first) : null;

  const byCategory = new Map<Category, { amount: number; count: number }>();
  for (const { category, amount, count } of selected) {
    const old = byCategory.get(category) ?? { amount: 0, count: 0 };
    byCategory.set(category, { amount: old.amount + amount, count: old.count + count });
  }
  const perDay: number[] = Array.from({ length: days }, () => 0);
  for (const { date, amount } of selected) perDay[dayOf(date) - 1]! += amount;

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
      count: selected.reduce((all, { count }) => all + count, 0),
      before: part && before && { amount: sum(before), until: part.until },
      perDay: divideAmount(total, days),
      expected: expectedFrom && total + expectedFrom.rest,
      expectedFrom,
      categories: [...byCategory]
        .map(([category, figures]) => ({ category, ...figures, before: before && sum(before.filter((one) => one.category === category)) }))
        .sort((a, b) => b.amount - a.amount || a.category.localeCompare(b.category)),
      days: perDay,
      largest: [...largest].sort((a, b) => b.amount - a.amount || b.date.localeCompare(a.date) || a.id.localeCompare(b.id)).slice(0, LARGEST),
    },
    months: monthsUpTo(rows, lastInChart(month, today)),
    budget: budget === null ? null : budgetOf({ amount: budget, goal, spent: spentThisMonth, spentToday, today }),
  };
}

/** The page of one category. "rows" holds every category, because the share needs the whole month. */
export function categoryFigures({ rows, first, today, month, category }: { rows: readonly DayTotal[]; first: string | null; today: string; month: string; category: Category }): Omit<CategoryMonth, 'expenses'> {
  const own = rows.filter((row) => row.category === category);
  const part = partBefore(month, today, first);
  const earlier = monthsUpTo(own, month).slice(0, -1).filter((one) => isWholeMonth(one.month, first));
  return {
    category,
    month,
    total: sum(inMonth(own, month)),
    monthTotal: sum(inMonth(rows, month)),
    before: part && { amount: sum(upTo(own, part)), until: part.until },
    months: monthsUpTo(own, lastInChart(month, today)),
    average: earlier.length === 0 ? null : { amount: divideAmount(sum(earlier), earlier.length), months: earlier.length, total: sum(earlier) },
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
