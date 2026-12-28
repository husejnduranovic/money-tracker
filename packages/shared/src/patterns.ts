import { z } from 'zod';
import { addDays, addMonths, calendarDateSchema, countDays, daysInMonth, monthOf, weekday } from './dates.js';
import type { Category } from './expenses.js';
import { divideAmount, median } from './money.js';
import { isRentOrBill } from './protected.js';

// When someone spends: today beside a usual day, the most expensive weekday and part of the month, and the most and
// least expensive days. All of it without rent, loans and bills, because they come once and would hide everything
// else. A day on which nothing was written down is never counted as cheap: nobody knows if it was cheap or forgotten.

export interface DailyExpense {
  date: string;
  category: Category;
  item: string;
  amount: number;
}

const sum = (list: readonly { amount: number }[]) => list.reduce((total, { amount }) => total + amount, 0);

/** The days with something other than rent and bills, and what was bought on each. */
function daysWith<One extends DailyExpense>(expenses: readonly One[], from: string, until: string): Map<string, One[]> {
  const days = new Map<string, One[]>();
  for (const one of expenses) if (one.date >= from && one.date <= until && !isRentOrBill(one)) days.set(one.date, [...(days.get(one.date) ?? []), one]);
  return days;
}

export const USUAL_DAYS_BACK = 90;
const ENOUGH_TO_COMPARE = 5; // days with expenses

/** Which earlier days a day is compared with. */
export const usualRange = (date: string) => ({ from: addDays(date, -USUAL_DAYS_BACK), until: addDays(date, -1) });

/**
 * What a day cost and what a usual one costs, both without rent and bills. "Usual" is the middle one of the earlier
 * days, so one large purchase changes nothing. "without" says if something was really left out.
 */
export const comparedDaySchema = z.object({ day: z.int(), usual: z.int(), without: z.boolean() });
export type ComparedDay = z.infer<typeof comparedDaySchema>;

/** "day" and "earlier" are already the right expenses. Empty with too little to compare, or when nothing else was bought that day. */
export function usualDay(day: readonly DailyExpense[], earlier: readonly DailyExpense[]): ComparedDay | null {
  const own = sum(day.filter((one) => !isRentOrBill(one)));
  const days = new Map<string, number>();
  for (const one of earlier) if (!isRentOrBill(one)) days.set(one.date, (days.get(one.date) ?? 0) + one.amount);
  if (own === 0 || days.size < ENOUGH_TO_COMPARE) return null;
  return { day: own, usual: median([...days.values()]), without: [...day, ...earlier].some(isRentOrBill) };
}

/** Up to 1 KM or 10 % is no real difference. */
export function differenceOf({ day, usual }: Pick<ComparedDay, 'day' | 'usual'>): { kind: 'more' | 'less' | 'same'; by: number } {
  const by = Math.abs(day - usual);
  if (by <= 100 || by * 10 <= usual) return { kind: 'same', by };
  return { kind: day > usual ? 'more' : 'less', by };
}

// ---- The most expensive weekday

const MOST_WEEKS = 12;
const ENOUGH_WEEKS = 8;
const DAYS_FOR_WEEKDAY = 5; // how many Fridays must have something written down
const CLEARLY_MORE = 130; // percent of an average other day
const MORE_THAN_NEXT = 110; // percent of the second most expensive weekday
const DIFFERENT_AMOUNT = 500;

/** Whole weeks up to yesterday, because today isn't over. Null with less than 8 weeks. */
function weeksBefore(first: string | null, today: string): { from: string; until: string; weeks: number } | null {
  const until = addDays(today, -1);
  if (first === null || first > until) return null;
  const weeks = Math.min(MOST_WEEKS, Math.floor(countDays(first, until) / 7));
  return weeks < ENOUGH_WEEKS ? null : { from: addDays(today, -weeks * 7), until, weeks };
}

export const busyWeekdaySchema = z.object({
  /** 0 is Monday. */
  weekday: z.int().min(0).max(6),
  /** On those of these days on which something was written down. */
  average: z.int().positive(),
  days: z.int().positive(),
  from: calendarDateSchema,
  until: calendarDateSchema,
  weeks: z.int(),
});
export type BusyWeekday = z.infer<typeof busyWeekdaySchema>;

/**
 * The weekday that costs clearly more than the others, or null. The middle amounts must say the same as the averages,
 * so that one coat bought on a Friday doesn't make Friday "the most expensive day".
 */
export function busiestWeekday(expenses: readonly DailyExpense[], first: string | null, today: string): BusyWeekday | null {
  const range = weeksBefore(first, today);
  if (!range) return null;
  const perWeekday: number[][] = [[], [], [], [], [], [], []];
  for (const [date, list] of daysWith(expenses, range.from, range.until)) perWeekday[weekday(date)]!.push(sum(list));
  const averageOf = (amounts: readonly number[]) => (amounts.length === 0 ? 0 : divideAmount(amounts.reduce((all, one) => all + one, 0), amounts.length));
  const ranked = perWeekday.map((amounts, index) => ({ weekday: index, amounts, average: averageOf(amounts) })).sort((a, b) => b.average - a.average);
  const [top, next] = ranked;
  const others = ranked.slice(1).flatMap(({ amounts }) => amounts);
  if (top!.amounts.length < Math.max(DAYS_FOR_WEEKDAY, range.weeks / 2) || others.length < range.weeks) return null;
  const other = averageOf(others);
  const isClear =
    top!.average - other >= DIFFERENT_AMOUNT &&
    top!.average * 100 >= other * CLEARLY_MORE &&
    top!.average * 100 >= next!.average * MORE_THAN_NEXT &&
    median(top!.amounts) * 100 >= median(others) * CLEARLY_MORE;
  return isClear ? { weekday: top!.weekday, average: top!.average, days: top!.amounts.length, ...range } : null;
}

// ---- The most expensive part of the month

const PARTS = [
  { part: 'start', from: 1, until: 10 },
  { part: 'middle', from: 11, until: 20 },
  { part: 'end', from: 21, until: 31 },
] as const;
const ENOUGH_DAYS_IN_MONTH = 8; // fewer days with expenses means a break from the app

export const busyPartSchema = z.object({
  part: z.enum(['start', 'middle', 'end']),
  /** For each calendar day of that part. */
  average: z.int().positive(),
  days: z.int().positive(),
  /** The whole months it was counted from, the first and the last. */
  from: calendarDateSchema,
  until: calendarDateSchema,
});
export type BusyPart = z.infer<typeof busyPartSchema>;

export const isInPart = (date: string, wanted: BusyPart['part']) => {
  const { from, until } = PARTS.find(({ part }) => part === wanted)!;
  return Number(date.slice(8)) >= from && Number(date.slice(8)) <= until;
};

/** From up to three whole months before this one. The same part must cost the most in every one of them. */
export function busiestPart(expenses: readonly DailyExpense[], first: string | null, today: string): BusyPart | null {
  if (!weeksBefore(first, today)) return null;
  const months = [3, 2, 1].map((back) => addMonths(monthOf(today), -back)).filter((month) => first! <= `${month}-03`);
  if (months.length < 2) return null;
  const [from, until] = [`${months[0]}-01`, `${months.at(-1)}-${daysInMonth(months.at(-1)!)}`];
  const days = [...daysWith(expenses, from, until)].map(([date, list]) => ({ date, amount: sum(list) }));
  if (months.some((month) => days.filter(({ date }) => monthOf(date) === month).length < ENOUGH_DAYS_IN_MONTH)) return null;

  const perDay = (month: string, part: (typeof PARTS)[number]) => {
    const count = Math.min(part.until, daysInMonth(month)) - part.from + 1;
    return { amount: sum(days.filter(({ date }) => monthOf(date) === month && isInPart(date, part.part))), count };
  };
  const averageOf = (list: { amount: number; count: number }[]) => divideAmount(sum(list), list.reduce((all, { count }) => all + count, 0));
  const isClearly = (own: number, other: number) => own - other >= DIFFERENT_AMOUNT && own * 100 >= other * CLEARLY_MORE;
  for (const part of PARTS) {
    const others = PARTS.filter((one) => one !== part);
    const everyMonth = months.every((month) => isClearly(averageOf([perDay(month, part)]), averageOf(others.map((other) => perDay(month, other)))));
    if (!everyMonth) continue;
    const own = months.map((month) => perDay(month, part));
    return { part: part.part, average: averageOf(own), days: own.reduce((all, { count }) => all + count, 0), from, until };
  }
  return null;
}

// ---- The most and the least expensive days

/** On fewer days than this "the three most expensive" are simply half of them. */
const ENOUGH_FOR_TOP = 6;
const TOP = 3;

export interface DayFact {
  date: string;
  amount: number;
  /** What cost the most on that day. */
  item: string;
  itemAmount: number;
  category: Category;
}

/** Today can be expensive, but not cheap: it isn't over yet. */
export function dearAndCheapDays(expenses: readonly DailyExpense[], from: string, today: string): { dear: DayFact[]; cheap: DayFact[] } {
  const days = [...daysWith(expenses, from, today)].map(([date, list]): DayFact => {
    const largest = list.reduce((best, one) => (one.amount > best.amount ? one : best));
    return { date, amount: sum(list), item: largest.item, itemAmount: largest.amount, category: largest.category };
  });
  const finished = days.filter(({ date }) => date !== today);
  if (finished.length < ENOUGH_FOR_TOP) return { dear: [], cheap: [] };
  const newestFirst = (a: DayFact, b: DayFact) => b.date.localeCompare(a.date);
  const dear = days.toSorted((a, b) => b.amount - a.amount || newestFirst(a, b)).slice(0, TOP);
  const cheap = finished.toSorted((a, b) => a.amount - b.amount || newestFirst(a, b)).slice(0, TOP);
  // When every day costs the same, there is nothing to say.
  return cheap.at(-1)!.amount < dear.at(-1)!.amount ? { dear, cheap } : { dear: [], cheap: [] };
}
