import { categoryFigures, eurCentsToFeninga, savingsFacts, summarize, type Category, type CategoryMonth, type DayTotal, type Expense, type Savings, type Summary } from '@money-tracker/shared';
import { MOCK_BUDGETS, MOCK_GOALS, MOCK_GROUP, mockExpenses } from '@money-tracker/shared/mock';
import { bs, site } from '@/text/bs';

// Invented data for the demo, the pictures on the public pages and the design previews. The expenses are the same
// six months as in "npm run dev:mock", and they have the shape of real ones, so the same screens can show them.

export type DemoExpense = Expense & { spaceId: DemoSpaceId };
export type DemoSpaceId = 'privatno' | 'dvoje';

/** The demo always takes place on this day, a Sunday. */
export const TODAY = '2026-12-27';
export const YESTERDAY = '2026-12-26';
export const WEEK_START = '2026-12-21';
export const DAYS_IN_MONTH = 31;
export const DAYS_LEFT = 5; // today is one of them
export const BUDGET = MOCK_BUDGETS.private;
export const GOAL = MOCK_GOALS.private;

/** In the demo you are Amra. The name is never sent anywhere. */
export const ME = { name: site.app.groups.people.amra, isMe: true };
const PARTNER = { name: MOCK_GROUP.partner, isMe: false };

export const demoExpenses: DemoExpense[] = mockExpenses
  .filter(({ date }) => date <= TODAY)
  .map(({ space, by, date, item, category, amount, currency }, index) => ({
    id: `demo-${index}`,
    spaceId: space === 'private' ? 'privatno' : 'dvoje',
    item,
    category,
    date,
    amount: currency === 'EUR' ? eurCentsToFeninga(amount) : amount,
    originalAmount: amount,
    originalCurrency: currency,
    createdBy: by === 'me' ? ME : PARTNER,
    canEdit: by === 'me',
  }));

export const demoSpaces: { id: DemoSpaceId; type: 'private' | 'group'; name: string }[] = [
  { id: 'privatno', type: 'private', name: bs.spaces.private },
  { id: 'dvoje', type: 'group', name: MOCK_GROUP.name },
];

export const demoGoals: Record<DemoSpaceId, number | null> = { privatno: GOAL, dvoje: MOCK_GOALS.group };

export const inSpace = (list: DemoExpense[], space: DemoSpaceId) => list.filter(({ spaceId }) => spaceId === space);

const THIS_MONTH = TODAY.slice(0, 7);
const rowsOf = (list: DemoExpense[]): DayTotal[] => list.map(({ date, category, amount }) => ({ date, category, amount, count: 1 }));
export const firstOf = (list: DemoExpense[]) => list.reduce<string | null>((first, { date }) => (first === null || date < first ? date : first), null);

/** The numbers of Početna and Troškovi, from the same calculation as in the real app. */
export function summaryOf(all: DemoExpense[], space: DemoSpaceId, month = THIS_MONTH, goals = demoGoals): Summary {
  const list = inSpace(all, space);
  const own = inMonth(list, month);
  return summarize({ rows: rowsOf(list), daily: list, largest: own, largestOf: own.toSorted((a, b) => b.amount - a.amount || b.date.localeCompare(a.date)), first: firstOf(list), today: TODAY, month, budget: space === 'dvoje' ? MOCK_BUDGETS.group : BUDGET, goal: goals[space] ?? 0 });
}

/** What "Uštedi" shows, from the same calculation as in the real app. */
export const savingsOf = (list: DemoExpense[], goal: number | null): Savings => ({ goal, facts: savingsFacts({ expenses: list, first: firstOf(list), today: TODAY }), advice: null, canWrite: false });

/** The numbers of one category, also from the same calculation. */
export const categoryOf = (list: DemoExpense[], category: Category, month: string): CategoryMonth => ({
  ...categoryFigures({ rows: rowsOf(list), first: firstOf(list), today: TODAY, month, category }),
  expenses: newestFirst(inMonth(list, month)).filter((expense) => expense.category === category),
});

export const sum = (list: { amount: number }[]) => list.reduce((total, { amount }) => total + amount, 0);

/**
 * What can be spent on each remaining day, so that the budget lasts and the goal is left over. The day starts with
 * what was spent before today, as in the plan for the real app. Rounded down, so that it is never too much.
 */
export const perDay = (list: DemoExpense[]) => Math.floor((BUDGET - GOAL - sum(list.filter(({ date }) => date < TODAY))) / DAYS_LEFT);

export const inMonth = (list: DemoExpense[], month: string) => list.filter(({ date }) => date.startsWith(month));

/** Newest first. On the same day, the one added last comes first. */
export const newestFirst = (list: DemoExpense[]) =>
  list
    .map((expense, index) => ({ expense, index }))
    .sort((a, b) => b.expense.date.localeCompare(a.expense.date) || b.index - a.index)
    .map(({ expense }) => expense);

export interface CategoryTotal {
  category: Category;
  amount: number;
  count: number;
}

/** Largest first. */
export function totalsByCategory(list: DemoExpense[]): CategoryTotal[] {
  const totals = new Map<Category, CategoryTotal>();
  for (const { category, amount } of list) {
    const before = totals.get(category) ?? { category, amount: 0, count: 0 };
    totals.set(category, { category, amount: before.amount + amount, count: before.count + 1 });
  }
  return [...totals.values()].sort((a, b) => b.amount - a.amount);
}

/** What was spent on each day of the month so far. */
export function totalsByDay(list: DemoExpense[]): number[] {
  const today = Number(TODAY.slice(8));
  return Array.from({ length: today }, (_, index) => sum(list.filter(({ date }) => Number(date.slice(8)) === index + 1)));
}

/** The private expenses of December. The pictures on the public pages use them too. */
export const decemberExpenses = inMonth(inSpace(demoExpenses, 'privatno'), '2026-12');

/** July to December, for the chart with months. */
export const monthTotals = summaryOf(demoExpenses, 'privatno').months;
