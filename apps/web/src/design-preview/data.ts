import type { Category } from '@money-tracker/shared';

// Invented data for the design preview. Amounts are in feninga, as in the real app.

export interface DemoExpense {
  day: number;
  item: string;
  category: Category;
  amount: number;
}

export const TODAY = 27;
export const DAYS_IN_MONTH = 31;
export const BUDGET = 110_000;
export const GOAL = 15_000;

const rows: [day: number, item: string, category: Category, amount: number][] = [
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

export const expenses: DemoExpense[] = rows.map(([day, item, category, amount]) => ({ day, item, category, amount }));

const sum = (list: { amount: number }[]) => list.reduce((total, { amount }) => total + amount, 0);

export const spent = sum(expenses);
export const left = BUDGET - spent;
export const daysLeft = DAYS_IN_MONTH - TODAY;
/** What can still be spent so that the goal is left over at the end of the month. */
export const leftForGoal = left - GOAL;
/** Rounded down, so that it is never too much. */
export const perDayForGoal = Math.floor(leftForGoal / daysLeft);
export const latest = expenses.slice(-4).reverse();

/** Largest first. */
export const byCategory = [...new Set(expenses.map(({ category }) => category))]
  .map((category) => {
    const list = expenses.filter((one) => one.category === category);
    return { category, amount: sum(list), count: list.length };
  })
  .sort((a, b) => b.amount - a.amount);

export function dayName(day: number): string {
  return day === TODAY ? 'Danas' : day === TODAY - 1 ? 'Jučer' : `${day}.12.`;
}
