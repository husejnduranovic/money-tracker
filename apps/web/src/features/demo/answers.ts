import { addDays, type SuggestedExpense } from '@money-tracker/shared';
import { site } from '@/text/bs';
import { TODAY, YESTERDAY } from './data';

// The ready sentences of the demo and their ready answers. No AI is called. The answers have the same
// shape as the ones from the real app, so the same code shows them, checks them and converts euros.

const { sentences, items } = site.demo;
const FRIDAY = addDays(TODAY, -2);

const said = (item: string, category: SuggestedExpense['category'], amount: number | null, more: Partial<SuggestedExpense> = {}): SuggestedExpense => ({
  item,
  category,
  amount,
  date: TODAY,
  currency: 'BAM',
  otherCurrency: false,
  unconfirmed: false,
  maybeNotSpent: false,
  calculation: null,
  ...more,
});

/** For "3 piva po 4": the amount is calculated here, as our code does it in the real app. */
const times = (item: string, category: SuggestedExpense['category'], quantity: number, price: number, more: Partial<SuggestedExpense> = {}) =>
  said(item, category, quantity * price, { calculation: { quantity: String(quantity), price }, ...more });

export interface Answer {
  sentence: string;
  expenses: SuggestedExpense[];
}

export const answers: Answer[] = [
  { sentence: sentences.two, expenses: [said(items.burek, 'food', 500, { date: YESTERDAY }), said(items.coffee, 'drinks', 200, { date: YESTERDAY })] },
  { sentence: sentences.times, expenses: [times(items.beer, 'drinks', 3, 400)] },
  { sentence: sentences.fuel, expenses: [said(items.fuel, 'transport', 6000)] },
  { sentence: sentences.friday, expenses: [said(items.pizza, 'food', 1400, { date: FRIDAY }), times(items.juice, 'drinks', 2, 300, { date: FRIDAY })] },
  { sentence: sentences.euro, expenses: [said(items.lunch, 'food', 1200, { currency: 'EUR' })] },
  { sentence: sentences.missing, expenses: [said(items.coffee, 'drinks', 200), said(items.cinema, 'entertainment', null)] },
];
