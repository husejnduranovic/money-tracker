import type { Category } from '@money-tracker/shared';

// Invented data for the demo, the pictures on the public pages and the design previews.
// Amounts are in feninga, as in the real app.

export interface DemoExpense {
  id: string;
  date: string; // "2026-12-24"
  item: string;
  category: Category;
  amount: number;
}

/** The demo always takes place on this day, a Sunday. */
export const TODAY = '2026-12-27';
export const YESTERDAY = '2026-12-26';
export const WEEK_START = '2026-12-21';
export const DAYS_IN_MONTH = 31;
export const DAYS_LEFT = 5; // today is one of them
export const BUDGET = 110_000;
export const GOAL = 15_000;

type Row = [day: number, item: string, category: Category, amount: number];

const december: Row[] = [
  [1, 'Kafa', 'drinks', 250],
  [1, 'Hljeb i mlijeko', 'food', 580],
  [2, 'Gorivo', 'transport', 6000],
  [3, 'Ručak', 'food', 1100],
  [4, 'Struja', 'bills', 4820],
  [4, 'Internet', 'bills', 3900],
  [5, 'Pijaca', 'food', 2340],
  [5, 'Kafa', 'drinks', 500],
  [6, 'Kino', 'entertainment', 1200],
  [6, 'Piće', 'drinks', 900],
  [7, 'Cigarete', 'tobacco', 700],
  [8, 'Namirnice', 'food', 4675],
  [9, 'Kafa', 'drinks', 250],
  [10, 'Voda', 'bills', 1860],
  [10, 'Telefon', 'bills', 2500],
  [11, 'Ručak', 'food', 1200],
  [12, 'Poklon za rođendan', 'other', 3500],
  [12, 'Kafa', 'drinks', 500],
  [13, 'Pita', 'food', 800],
  [14, 'Apoteka', 'health', 1630],
  [15, 'Namirnice', 'food', 5210],
  [16, 'Kafa', 'drinks', 250],
  [16, 'Parking', 'transport', 300],
  [17, 'Gorivo', 'transport', 5000],
  [18, 'Cigarete', 'tobacco', 700],
  [18, 'Ručak', 'food', 1050],
  [19, 'Čizme', 'shopping', 8900],
  [19, 'Kafa', 'drinks', 600],
  [20, 'Pijaca', 'food', 1980],
  [21, 'Namirnice', 'food', 3145],
  [22, 'Kafa', 'drinks', 250],
  [22, 'Frizer', 'other', 2000],
  [23, 'Namirnice za praznike', 'food', 7490],
  [24, 'Pokloni', 'other', 4000],
  [24, 'Taksi', 'transport', 900],
  [25, 'Kolači', 'food', 750],
  [26, 'Gorivo', 'transport', 4000],
  [26, 'Ćevapi', 'food', 1400],
  [27, 'Kafa', 'drinks', 300],
];

const november: Row[] = [
  [1, 'Kafa', 'drinks', 250],
  [2, 'Namirnice', 'food', 6240],
  [3, 'Gorivo', 'transport', 6000],
  [4, 'Struja', 'bills', 5160],
  [4, 'Internet', 'bills', 3900],
  [6, 'Ručak', 'food', 1200],
  [7, 'Pijaca', 'food', 2860],
  [8, 'Piće', 'drinks', 1450],
  [9, 'Cigarete', 'tobacco', 700],
  [10, 'Voda', 'bills', 1790],
  [10, 'Telefon', 'bills', 2500],
  [12, 'Jakna', 'shopping', 14900],
  [13, 'Pizza', 'food', 1400],
  [14, 'Kafa', 'drinks', 500],
  [15, 'Namirnice', 'food', 7315],
  [17, 'Gorivo', 'transport', 6000],
  [18, 'Zubar', 'health', 8000],
  [20, 'Cigarete', 'tobacco', 700],
  [21, 'Kino', 'entertainment', 1600],
  [22, 'Pijaca', 'food', 2435],
  [24, 'Parking', 'transport', 400],
  [25, 'Namirnice', 'food', 6880],
  [27, 'Knjige za školu', 'shopping', 4300],
  [28, 'Večera', 'food', 4650],
  [29, 'Frizer', 'other', 2000],
  [30, 'Gorivo', 'transport', 5000],
];

const toExpenses = (month: string, rows: Row[]): DemoExpense[] =>
  rows.map(([day, item, category, amount], index) => {
    const date = `${month}-${String(day).padStart(2, '0')}`;
    return { id: `${date}-${index}`, date, item, category, amount };
  });

export const decemberExpenses = toExpenses('2026-12', december);
export const demoExpenses = [...toExpenses('2026-11', november), ...decemberExpenses];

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

/** Earlier months only as totals, for the chart with months. */
export const monthTotals = [
  { month: 6, amount: 101_240 },
  { month: 7, amount: 114_890 },
  { month: 8, amount: 96_820 },
  { month: 9, amount: 103_470 },
  { month: 10, amount: sum(inMonth(demoExpenses, '2026-11')) },
  { month: 11, amount: sum(decemberExpenses) },
];
