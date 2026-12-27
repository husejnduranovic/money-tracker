import {
  addDays,
  EARLIEST_DATE,
  isCalendarDate,
  MAX_AMOUNT,
  parseAmount,
  startOfWeek,
  type SuggestedExpense,
  type Suggestions,
} from '@money-tracker/shared';
import { toThousandths } from './quantity.js';
import { isFoodShop } from './shops.js';
import type { CheckedAnswer, CheckedExpense, SaidDay } from './text-answer.js';

// Everything the model must not do: multiplying and working out dates. Plain code, no AI.

const WEEKDAYS = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'];

/** Without a year, a date from the last days of December can be said in January, but not much later. */
const LAST_YEAR_DAYS = 183;

const twoDigits = (value: number) => String(value).padStart(2, '0');

function calendarDate({ day, month, year }: SaidDay, today: string): string | null {
  if (day === null) return null;
  const isPast = (date: string) => isCalendarDate(date) && date <= today;
  const thisYear = Number(today.slice(0, 4));
  const thisMonth = Number(today.slice(5, 7));
  if (month !== null) {
    const inYear = (value: number) => `${value}-${twoDigits(month)}-${twoDigits(day)}`;
    if (year !== null) return isPast(inYear(year)) ? inYear(year) : null;
    if (isPast(inYear(thisYear))) return inYear(thisYear);
    const lastYear = inYear(thisYear - 1);
    return isCalendarDate(lastYear) && lastYear >= addDays(today, -LAST_YEAR_DAYS) ? lastYear : null;
  }
  // Only a day, such as "petnaestog": this month, or else the month before.
  const inThisMonth = `${today.slice(0, 7)}-${twoDigits(day)}`;
  if (isPast(inThisMonth)) return inThisMonth;
  const [y, m] = thisMonth === 1 ? [thisYear - 1, 12] : [thisYear, thisMonth - 1];
  const inLastMonth = `${y}-${twoDigits(m)}-${twoDigits(day)}`;
  return isCalendarDate(inLastMonth) ? inLastMonth : null;
}

/** The date for what was said, or null when the user must pick it: it isn't clear, or is in the future. */
export function dateOf(said: SaidDay, today: string): string | null {
  switch (said.said) {
    case 'not_said':
    case 'today':
      return today;
    case 'yesterday':
      return addDays(today, -1);
    case 'day_before_yesterday':
      return addDays(today, -2);
    case 'days_ago':
      return said.count === null ? null : addDays(today, -said.count);
    case 'weeks_ago':
      return said.count === null ? null : addDays(today, -7 * said.count);
    case 'date': {
      const date = calendarDate(said, today);
      return date !== null && date >= EARLIEST_DATE ? date : null;
    }
    case 'unclear':
      return null;
    default: {
      // "U petak" is the last Friday before today. On a Friday that is a week ago.
      const thisWeek = addDays(startOfWeek(today), WEEKDAYS.indexOf(said.said));
      return thisWeek < today ? thisWeek : addDays(thisWeek, -7);
    }
  }
}

/** Price of one × quantity, in feninga or cents. Half rounds up. */
export function multiply(price: number, quantity: string): number {
  const scaled = price * toThousandths(quantity) + 500;
  return (scaled - (scaled % 1000)) / 1000;
}

/** Turns one answer of the model into a row for the preview. */
export function toSuggestion(said: CheckedExpense, today: string): SuggestedExpense {
  const otherCurrency = said.currency === 'other';
  const inRange = (value: number) => value >= 1 && value <= MAX_AMOUNT;

  const price = said.amount === null || otherCurrency ? null : parseAmount(said.amount);
  const multiplied = price !== null && inRange(price) && said.priceFor === 'one' && toThousandths(said.quantity) !== 1000;
  const amount = price !== null && multiplied ? multiply(price, said.quantity) : price;
  const usable = amount !== null && inRange(amount);

  return {
    item: said.item,
    category: isFoodShop(said.item) ? 'food' : said.category,
    date: dateOf(said.day, today),
    amount: usable ? amount : null,
    currency: said.currency === 'eur' ? 'EUR' : 'BAM', // no currency means KM
    otherCurrency,
    unconfirmed: said.unconfirmed ?? false,
    maybeNotSpent: said.money === 'unclear',
    calculation: price !== null && multiplied && usable ? { quantity: said.quantity, price } : null,
  };
}

/** The whole answer for the preview. Received money is never an expense: it is only named, so that the user knows. */
export function toSuggestions({ expenses, unusedNumbers }: CheckedAnswer, today: string): Suggestions {
  const rows = expenses.map((said) => ({ money: said.money, row: toSuggestion(said, today) }));
  return {
    expenses: rows.filter(({ money }) => money !== 'received').map(({ row }) => row),
    received: rows
      .filter(({ money }) => money === 'received')
      .map(({ row: { item, amount, currency } }) => ({ item, amount, currency })),
    unusedNumbers,
  };
}
