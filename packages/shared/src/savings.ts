import { z } from 'zod';
import { addDays, calendarDateSchema, countDays, weekday } from './dates.js';
import { categorySchema } from './expenses.js';
import { divideAmount } from './money.js';
import { groupByName, nameKey } from './names.js';
import { busiestPart, busiestWeekday, busyPartSchema, busyWeekdaySchema, dearAndCheapDays, type DailyExpense } from './patterns.js';
import { hasWord, isProtected, isRentOrBill } from './protected.js';

// "Uštedi": what someone could spend less on. Everything here is counted by code from their own expenses, and only in
// whole feninga. The AI later gets the finished numbers and only puts them into words.
//
// A "month" here is the last 30 days, so that the page is equally good on the 3rd and on the 28th.

export const ENOUGH_DAYS = 30;
export const ENOUGH_EXPENSES = 20;
export const DAYS_BACK = 180; // the last 30 days, and up to five times 30 days before them
const MONTH = 30;

/** One step of a cut in a whole category: 10 KM. */
export const CATEGORY_STEP = 1000;
const SMALL = 1500; // on average up to 15 KM is a small expense
const OFTEN = 8; // times in 30 days, about twice a week
const ABOVE_AMOUNT = 1500;
const ABOVE_PERCENT = 15;
/** A comparison of weekends and workdays needs this many different days with expenses on each side, and a difference that says something. */
const ENOUGH_DAYS_PER_SIDE = 6;
const DIFFERENT_AMOUNT = 200;
const DIFFERENT_PERCENT = 10;

export const cutSchema = z.object({
  id: z.string().min(1).max(200),
  /** habit: a small expense that happens often. category: more than usual. subscription: comes every month. */
  kind: z.enum(['habit', 'category', 'subscription']),
  category: categorySchema,
  /** What it is, for example "Kafa". Empty for a whole category. */
  name: z.string().nullable(),
  /** What it cost in the last 30 days. */
  amount: z.int().positive(),
  /** habit: how many times a week now. */
  times: z.int().positive().nullable(),
  /** category: what 30 days usually cost. */
  usual: z.int().nonnegative().nullable(),
  /** A category in which something else on this list is counted separately. */
  isRest: z.boolean(),
  /** How many steps it can go down, and how many we suggest at most. */
  max: z.int().positive(),
  suggested: z.int().positive(),
});
export type Cut = z.infer<typeof cutSchema>;

/** How far down someone wants to go: times a week, steps of 10 KM, or 1 for cancelling a subscription. */
export interface Choice {
  id: string;
  less: number;
}

/** "item" is what cost the most on that day. */
const dayFactSchema = z.object({ date: calendarDateSchema, amount: z.int(), item: z.string(), itemAmount: z.int(), category: categorySchema });

const readySchema = z.object({
  status: z.literal('ready'),
  from: calendarDateSchema,
  until: calendarDateSchema,
  /** Everything spent in these 30 days. */
  total: z.int(),
  cuts: z.array(cutSchema),
  /** The most that our suggestions add up to. */
  possible: z.int(),
  above: z.array(z.object({ category: categorySchema, amount: z.int(), usual: z.int() })),
  /** The average per day, without rent and bills. Empty when there is too little for a fair comparison, or no real difference. */
  week: z.object({ weekend: z.int(), workday: z.int(), weeks: z.int() }).nullable(),
  /** When the most is spent. Empty without 8 weeks of expenses or without a clear difference. */
  busyWeekday: busyWeekdaySchema.nullable(),
  busyPart: busyPartSchema.nullable(),
  /** Up to three of each. The most expensive first, and the cheapest first. */
  dearDays: z.array(dayFactSchema),
  cheapDays: z.array(dayFactSchema),
  /** Names of bills that are higher than usual. Never with an amount, and never as something to cut. */
  billsToCheck: z.array(z.string()),
});
export const savingsFactsSchema = z.discriminatedUnion('status', [z.object({ status: z.literal('not_enough'), days: z.int(), expenses: z.int() }), readySchema]);
export type SavingsFacts = z.infer<typeof savingsFactsSchema>;
export type ReadySavings = z.infer<typeof readySchema>;

/**
 * "Naš savjet", as the AI wrote it: what stands out, what to change first, and why. It is written at most once a week,
 * so it says on which day. "less" is how far the first change goes, so that the suggestion below starts the same.
 */
export const adviceSchema = z.object({
  noticed: z.object({ id: z.string(), text: z.string() }),
  start: z.object({ id: z.string(), less: z.int().positive(), text: z.string() }),
  why: z.string(),
  writtenOn: calendarDateSchema,
});
export type Advice = z.infer<typeof adviceSchema>;

export const savingsSchema = z.object({
  goal: z.int().nullable(),
  facts: savingsFactsSchema,
  advice: adviceSchema.nullable(),
  /** True when a week has passed, so that opening the page may ask for a new one. */
  canWrite: z.boolean(),
});
export type Savings = z.infer<typeof savingsSchema>;

/** Empty when there is nothing new to write. The page then shows the advice made by our own code. */
export const writtenAdviceSchema = z.object({ advice: adviceSchema.nullable() });
export type WrittenAdvice = z.infer<typeof writtenAdviceSchema>;

/** Everyday food. Eating less bread is not advice. */
const BASICS = /^(hljeb|kruh|mlijek|jaj[aei]$|namirnic|pijac|povrc|voc[aeu]$|market|prodavnic|kupovina$)/;
/** Fuel, a ticket or parking are how someone gets to work. A taxi can be a choice. */
const RIDES = /^(taksi|taxi|bolt|uber)/;
const SUBSCRIPTIONS = /^(netflix|spotify|hbo|max$|disney|youtube|icloud|deezer|prime|audible|patreon|canva|chatgpt|claude|dropbox|playstation|xbox|teretan|clanarin|pretplat)/;

export type SavingsExpense = DailyExpense;

const sum = (list: readonly { amount: number }[]) => list.reduce((total, { amount }) => total + amount, 0);

/** Bills and health are never cut, whatever they are called. */
const canCut = ({ category, item }: SavingsExpense) => category !== 'bills' && category !== 'health' && !isProtected(item);
/** A choice, unlike fuel, a ticket or a lease. */
const isRideOrOther = ({ category, item }: SavingsExpense) => category !== 'transport' || hasWord(item, RIDES);

/** "expenses" are those of the last DAYS_BACK days. "first" is the day of the very first expense in the space. */
export const savingsFacts = (input: Input<SavingsExpense>): SavingsFacts => countSavings(input).facts;

/**
 * Exactly the expenses that a cut was counted from, so they add up to its amount. "code" is the cutCode of its id.
 * Undefined when there is no such cut.
 */
export const expensesOfCut = <One extends SavingsExpense>(input: Input<One>, code: string): One[] | undefined =>
  [...countSavings(input).basis].find(([id]) => cutCode(id) === code)?.[1];

/**
 * A short code for the id of a cut. The id holds words that the person typed, and those must never stand in an address,
 * because addresses end up in logs and in the history of the browser. It only finds the same cut again, inside a space
 * that was already checked. It protects nothing, so a simple hash (cyrb53) is enough.
 */
export function cutCode(id: string): string {
  let a = 0xdeadbeef;
  let b = 0x41c6ce57;
  for (let index = 0; index < id.length; index++) {
    const code = id.charCodeAt(index);
    a = Math.imul(a ^ code, 2654435761);
    b = Math.imul(b ^ code, 1597334677);
  }
  a = Math.imul(a ^ (a >>> 16), 2246822507) ^ Math.imul(b ^ (b >>> 13), 3266489909);
  b = Math.imul(b ^ (b >>> 16), 2246822507) ^ Math.imul(a ^ (a >>> 13), 3266489909);
  return (4294967296 * (2097151 & b) + (a >>> 0)).toString(36);
}

interface Input<One> {
  expenses: readonly One[];
  first: string | null;
  today: string;
}
/** A cut together with the expenses it was counted from. */
interface Counted<One> {
  cut: Cut;
  basis: One[];
}

function countSavings<One extends SavingsExpense>({ expenses, first, today }: Input<One>): { facts: SavingsFacts; basis: Map<string, One[]> } {
  const days = first === null ? 0 : countDays(first, today);
  if (days < ENOUGH_DAYS || expenses.length < ENOUGH_EXPENSES) return { facts: { status: 'not_enough', days, expenses: expenses.length }, basis: new Map() };

  const from = addDays(today, 1 - MONTH);
  const latest = expenses.filter(({ date }) => date >= from && date <= today);
  // Whole blocks of 30 days before that. A block that began before the first expense would make "usual" too low.
  const blocks = [1, 2, 3, 4, 5]
    .map((back) => ({ from: addDays(from, -MONTH * back), before: addDays(from, -MONTH * (back - 1)) }))
    .filter((block) => first !== null && first <= block.from)
    .map((block) => expenses.filter(({ date }) => date >= block.from && date < block.before))
    // Nothing at all written down means a break from the app, not a month without spending.
    .filter((block) => block.length > 0);

  const monthly = findMonthly(expenses, today, from);
  const subscriptions: Counted<One>[] = monthly.filter(({ isChoice }) => isChoice);
  const habits = findHabits(latest, new Set(monthly.map(({ cut }) => cut.id)));
  const taken = new Set([...monthly, ...habits].map(({ cut }) => cut.id));
  // A comparison with nothing says nothing, so it isn't shown. A saving is still suggested there, below.
  const above = findAbove(latest.filter(({ category }) => category !== 'bills' && category !== 'health'), blocks).filter(({ usual }) => usual > 0);
  // Each expense belongs to one cut only. So the sum of all cuts can never be more than what was really spent.
  const isFree = (expense: SavingsExpense) => canCut(expense) && !taken.has(nameKey(expense.item));
  const categories = findAbove(latest.filter(isFree), blocks.map((block) => block.filter(isFree))).flatMap(({ category, amount, usual }): Counted<One>[] => {
    const max = Math.floor(amount / 2 / CATEGORY_STEP); // never more than half
    if (max === 0) return [];
    const cut: Cut = {
      id: `kategorija ${category}`,
      kind: 'category',
      category,
      name: null,
      amount,
      times: null,
      usual,
      isRest: latest.some((expense) => expense.category === category && !isFree(expense)),
      max,
      suggested: Math.min(max, Math.ceil((amount - usual) / CATEGORY_STEP)),
    };
    return [{ cut, basis: latest.filter((expense) => expense.category === category && isFree(expense)) }];
  });
  const all = [...habits, ...categories, ...subscriptions];
  const cuts = all.map(({ cut }) => cut).sort((a, b) => savingOf(b, b.suggested) - savingOf(a, a.suggested) || a.id.localeCompare(b.id));

  const { dear, cheap } = dearAndCheapDays(latest, from, today);
  const facts: SavingsFacts = {
    status: 'ready',
    from,
    until: today,
    total: sum(latest),
    cuts,
    possible: cuts.reduce((total, cut) => total + savingOf(cut, cut.suggested), 0),
    above,
    week: weekendsAndWorkdays(expenses, first!, today),
    busyWeekday: busiestWeekday(expenses, first, today),
    busyPart: busiestPart(expenses, first, today),
    dearDays: dear,
    cheapDays: cheap,
    billsToCheck: findBillsToCheck(expenses, today),
  };
  return { facts, basis: new Map(all.map(({ cut, basis }) => [cut.id, basis])) };
}

function findHabits<One extends SavingsExpense>(latest: readonly One[], taken: ReadonlySet<string>): Counted<One>[] {
  const list = latest.filter((expense) => canCut(expense) && !hasWord(expense.item, BASICS) && isRideOrOther(expense));
  return groupByName(list)
    .filter(({ key, count, amount }) => !taken.has(key) && count >= OFTEN && amount <= SMALL * count)
    .map(({ key, name, count, amount, expenses }) => {
      const times = Math.round((count * 7) / MONTH);
      return { cut: { id: key, kind: 'habit', category: expenses[0]!.category, name, amount, times, usual: null, isRest: false, max: times, suggested: Math.floor(times / 2) }, basis: expenses };
    });
}

/**
 * Known names, or the same amount once a month for at least three months in a row. Only a known subscription, or
 * something for fun, is a choice. Anything else that comes every month can be rent or medicine under a name we
 * don't know, so it is never suggested, and no other cut counts it either.
 */
function findMonthly<One extends SavingsExpense>(expenses: readonly One[], today: string, from: string): (Counted<One> & { isChoice: boolean })[] {
  return groupByName(expenses.filter((expense) => canCut(expense) && !hasWord(expense.item, BASICS))).flatMap(({ key, name, expenses: list }): (Counted<One> & { isChoice: boolean })[] => {
    const newest = list.toSorted((a, b) => b.date.localeCompare(a.date));
    const [last, ...earlier] = newest;
    if (last!.date < from || last!.date > today) return [];
    const inMonth = newest.filter(({ date }) => date >= from);
    const isKnown = hasWord(last!.item, SUBSCRIPTIONS);
    const isMonthly =
      earlier.length >= 2 &&
      newest.slice(0, -1).every(({ date }, index) => {
        const gap = countDays(newest[index + 1]!.date, date) - 1;
        return gap >= 26 && gap <= 35;
      }) &&
      earlier.every(({ amount }) => Math.abs(amount - last!.amount) * 10 <= last!.amount);
    if (!isMonthly && !(isKnown && inMonth.length <= 2)) return [];
    const isChoice = (isKnown || last!.category === 'entertainment') && isRideOrOther(last!);
    return [{ isChoice, basis: [last!], cut: { id: key, kind: 'subscription', category: last!.category, name, amount: last!.amount, times: null, usual: null, isRest: false, max: 1, suggested: 1 } }];
  });
}

/** Categories that cost clearly more than in an average earlier block. "usual" is 0 when nothing was spent there before. */
function findAbove(latest: readonly SavingsExpense[], blocks: readonly (readonly SavingsExpense[])[]) {
  if (blocks.length === 0) return [];
  return categorySchema.options
    .map((category) => ({
      category,
      amount: sum(latest.filter((one) => one.category === category)),
      usual: divideAmount(sum(blocks.flat().filter((one) => one.category === category)), blocks.length),
    }))
    .filter(({ amount, usual }) => amount - usual >= ABOVE_AMOUNT && (amount - usual) * 100 >= usual * ABOVE_PERCENT)
    .sort((a, b) => b.amount - b.usual - (a.amount - a.usual));
}

function weekendsAndWorkdays(expenses: readonly SavingsExpense[], first: string, today: string) {
  const weeks = Math.min(12, Math.floor(countDays(first, today) / 7));
  if (weeks < 4) return null;
  const from = addDays(today, 1 - weeks * 7);
  const list = expenses.filter((one) => one.date >= from && one.date <= today && !isRentOrBill(one));
  const isWeekend = ({ date }: SavingsExpense) => weekday(date) >= 5;
  const [weekends, workdays] = [list.filter(isWeekend), list.filter((one) => !isWeekend(one))];
  const daysOf = (side: SavingsExpense[]) => new Set(side.map(({ date }) => date)).size;
  if (Math.min(daysOf(weekends), daysOf(workdays)) < ENOUGH_DAYS_PER_SIDE) return null;
  const weekend = divideAmount(sum(weekends), weeks * 2);
  const workday = divideAmount(sum(workdays), weeks * 5);
  const difference = Math.abs(weekend - workday);
  if (difference < DIFFERENT_AMOUNT || difference * 100 < Math.max(weekend, workday) * DIFFERENT_PERCENT) return null;
  return { weekend, workday, weeks };
}

/** A bill whose last amount is at least 10 % and 3 KM above its own average. Rent and loans can't be checked away. */
function findBillsToCheck(expenses: readonly SavingsExpense[], today: string): string[] {
  const bills = expenses.filter(({ category, item }) => category === 'bills' && !hasWord(item, /^(kirij|stanarin|najam|najm|kredit|rat[aeu]$|rent$|hipotek|alimentacij)/));
  return groupByName(bills)
    .filter(({ expenses: list }) => {
      const [last, ...earlier] = list.toSorted((a, b) => b.date.localeCompare(a.date));
      if (earlier.length < 2 || countDays(last!.date, today) > 35) return false;
      const usual = divideAmount(sum(earlier), earlier.length);
      return last!.amount - usual >= 300 && (last!.amount - usual) * 10 >= usual;
    })
    .map(({ name }) => name);
}

/** What one cut saves in a month, rounded down, so that the plan never promises too much. */
export function savingOf(cut: Cut, less: number): number {
  const steps = Math.min(cut.max, Math.max(0, less));
  if (cut.kind === 'category') return steps * CATEGORY_STEP;
  if (cut.kind === 'subscription') return steps * cut.amount;
  const product = cut.amount * steps;
  return (product - (product % cut.times!)) / cut.times!;
}

/**
 * The first plan for a goal: only as much as needed, and a little of everything instead of a lot of one thing.
 * Subscriptions come last, because those disappear completely.
 */
export function planFor(cuts: readonly Cut[], goal: number | null): Choice[] {
  const less = new Map(cuts.map(({ id }) => [id, 0]));
  const isReached = () => cuts.reduce((total, cut) => total + savingOf(cut, less.get(cut.id)!), 0) >= (goal ?? 0);
  const goFurther = (list: readonly Cut[]) => {
    for (let changed = true; changed; ) {
      changed = false;
      for (const cut of list) {
        const now = less.get(cut.id)!;
        if (now >= cut.suggested || isReached()) continue;
        less.set(cut.id, now + 1);
        changed = true;
      }
    }
  };
  goFurther(cuts.filter(({ kind }) => kind !== 'subscription'));
  goFurther(cuts.filter(({ kind }) => kind === 'subscription'));
  return cuts.map(({ id }) => ({ id, less: less.get(id)! }));
}

export interface PlannedCut {
  cut: Cut;
  less: number;
  saving: number;
}

/** The choices of a person applied to the facts. Unknown ones are left out, and none can go further than possible. */
export function applyChoices(cuts: readonly Cut[], choices: readonly Choice[]): { cuts: PlannedCut[]; total: number } {
  const wanted = new Map(choices.map(({ id, less }) => [id, less]));
  const planned = cuts.map((cut) => {
    const less = Math.min(cut.max, Math.max(0, wanted.get(cut.id) ?? 0));
    return { cut, less, saving: savingOf(cut, less) };
  });
  return { cuts: planned, total: planned.reduce((total, { saving }) => total + saving, 0) };
}

/**
 * How far every suggestion goes at first. What the goal needs stands first and goes only as far as needed. The rest
 * follows with our usual suggestion, for someone who skips one of the first. In both parts the largest saving is on
 * top. The page and the AI both start from here.
 */
export function firstSuggestions(cuts: readonly Cut[], goal: number | null): PlannedCut[] {
  const needed = new Map(planFor(cuts, goal).map(({ id, less }) => [id, less]));
  const planned = applyChoices(cuts, cuts.map(({ id, suggested }) => ({ id, less: needed.get(id) || suggested }))).cuts.toSorted((a, b) => b.saving - a.saving);
  return [...planned.filter(({ cut }) => needed.get(cut.id)! > 0), ...planned.filter(({ cut }) => needed.get(cut.id) === 0)];
}
