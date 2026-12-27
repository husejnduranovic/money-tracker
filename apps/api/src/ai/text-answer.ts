import { categorySchema, MAX_ITEM_LENGTH, MAX_ROWS } from '@money-tracker/shared';
import { z } from 'zod';
import {
  countsBack,
  currencyProblem,
  currencyWithoutAmount,
  findAmount,
  hasUnusedNumber,
  isPriceOfEach,
  readMessage,
  saysQuantity,
  simplify,
  writtenCurrency,
  type Span,
} from './numbers.js';
import { toThousandths } from './quantity.js';

// The shape of the model's answer. The API forces the model to follow it ("structured outputs").
// The model only reports what was said: it never multiplies, converts or works out a date.
// The descriptions are part of what the model reads. Every field is required, and "null" means
// "not said", because the docs warn that optional fields can get lost.

const weekdays = ['monday', 'tuesday', 'wednesday', 'thursday', 'friday', 'saturday', 'sunday'] as const;

const daySchema = z.strictObject({
  said: z
    .enum([
      'not_said',
      'today',
      'yesterday',
      'day_before_yesterday',
      'days_ago',
      'weeks_ago',
      ...weekdays,
      'date',
      'unclear',
    ])
    .describe('How the message names the day of this expense'),
  count: z.int().min(1).max(1000).nullable().describe('Only for days_ago and weeks_ago'),
  day: z.int().min(1).max(31).nullable().describe('Only for date'),
  month: z.int().min(1).max(12).nullable().describe('Only for date, null if not said'),
  year: z.int().min(2000).max(2100).nullable().describe('Only for date, null if not said'),
});
export type SaidDay = z.infer<typeof daySchema>;

const answeredExpenseSchema = z.strictObject({
  item: z.string().trim().max(MAX_ITEM_LENGTH).regex(/^\P{Cc}*$/u),
  amountText: z.string().nullable().describe('The amount copied exactly from the message, or null'),
  amount: z
    .string()
    .regex(/^\d{1,9}(\.\d{1,2})?$/)
    .nullable()
    .describe('The same amount in digits with a decimal point, such as "7.50", or null'),
  priceFor: z.enum(['total', 'one']).describe('"one" if the amount is the price of a single piece'),
  quantity: z
    .string()
    .regex(/^\d{1,4}(\.\d{1,3})?$/)
    .describe('How many pieces, kilograms or litres, such as "3" or "1.5". "1" if not said'),
  currency: z.enum(['not_said', 'km', 'eur', 'other']),
  category: categorySchema,
  day: daySchema,
});
export type AnsweredExpense = z.infer<typeof answeredExpenseSchema>;

export const textAnswerSchema = z.strictObject({
  expenses: z.array(answeredExpenseSchema).max(MAX_ROWS),
});

/** Fields with a fixed list of values. The API can return them with other capital letters. */
const LIST_FIELDS = new Set(['said', 'priceFor', 'currency', 'category']);

/** An expense after our checks. When its amount couldn't be confirmed, the amount is empty. */
export type CheckedExpense = AnsweredExpense & { unconfirmed?: true };

/**
 * Rules the schema can't express. The most important one: an amount must really be in the message.
 * An expense that breaks a rule stays in the list without its amount, so that the others aren't lost.
 */
function check(expenses: CheckedExpense[], original: string): { expenses: CheckedExpense[]; problems: string[] } {
  const message = readMessage(original);
  const problems: string[] = [];
  /** Where the message says the amount of each expense, as far as we could confirm it. */
  const places = new Map<number, Span[]>();
  /** The expenses that lose their amount, with the currency they keep. */
  const unconfirmed = new Map<number, AnsweredExpense['currency']>();
  const amounts: Span[] = [];

  expenses.forEach(({ amountText, amount, priceFor, quantity, currency, day }, index) => {
    const add = (problem: string) => problems.push(`expenses[${index}].${problem}`);
    const refuse = (problem: string, keptCurrency = currency) => {
      add(problem);
      unconfirmed.set(index, keptCurrency);
    };
    if ((amount === null) !== (amountText === null)) {
      refuse('amount and amountText must both have a value, or both be null');
    } else if (amount !== null && amountText !== null) {
      const { spans, problem } = findAmount(amountText, amount, message);
      const wrongCurrency = problem ? null : currencyProblem(currency, message, spans);
      // The quantity is multiplied with the price, so an invented one gives an invented amount.
      const pieces = toThousandths(quantity);
      if (problem) {
        refuse(problem);
      } else if (wrongCurrency) {
        refuse(wrongCurrency, writtenCurrency(message, spans) ?? 'not_said');
      } else if (priceFor === 'one' && pieces !== 1000 && !saysQuantity(pieces, message, spans)) {
        refuse('quantity is not in the message. Use "1" if no number of pieces was said');
      } else {
        amounts.push(...spans);
        if (!spans.some((span) => isPriceOfEach(message, span))) places.set(index, spans);
      }
    }
    // Without these the date stays empty.
    if ((day.said === 'days_ago' || day.said === 'weeks_ago') && day.count === null) {
      add('day.count is missing');
    }
    if (day.said === 'date' && day.day === null) add('day.day is missing');
  });

  // The model sometimes leaves out an amount that is there. It gets one chance to look again. If it
  // still says there is none, that is accepted: the number can be something else, such as a time.
  if (problems.length === 0 && expenses.some(({ amount }) => amount === null)) {
    const known = expenses.flatMap(({ quantity, day }) => [
      ...(toThousandths(quantity) === 1000 ? [] : [toThousandths(quantity)]),
      ...[day.count, day.day, day.month, day.year].flatMap((value) => (value === null ? [] : [value * 1000])),
    ]);
    if (hasUnusedNumber(message, amounts, known, expenses.map(({ item }) => item))) {
      problems.push(
        'An expense has no amount, but the message has a number that is not used. If it is the price of that expense, add it. If not, keep null',
      );
    }
  }

  // "Kafa i kisela 5,5" is one expense. As two, the same 5,50 would be counted twice.
  const sharing = findSharing(places);
  if (sharing.length > 0) {
    problems.push(
      'The same price is used for more than one expense. One price for several things is one expense',
    );
    for (const index of sharing) unconfirmed.set(index, expenses[index]!.currency);
  }

  return {
    problems,
    expenses: expenses.map((expense, index): CheckedExpense => {
      const { said } = expense.day;
      const notCounted = (said === 'days_ago' || said === 'weeks_ago') && !countsBack(message);
      const day = notCounted ? { ...expense.day, said: 'unclear' as const } : expense.day;
      const currency = unconfirmed.get(index);
      if (!currency) {
        const kept = expense.amount === null ? currencyWithoutAmount(expense.currency, message) : expense.currency;
        return { ...expense, day, currency: kept };
      }
      return {
        ...expense,
        day,
        amountText: null,
        amount: null,
        priceFor: 'total',
        quantity: '1',
        currency: currencyWithoutAmount(currency, message),
        unconfirmed: true,
      };
    }),
  };
}

/** The expenses that use the same price, when there are more of them than places where it is written. */
function findSharing(places: Map<number, Span[]>): number[] {
  const all = [...places].map(([index, spans]) => ({ index, starts: new Set(spans.map(({ start }) => start)) }));
  const isWithin = (some: Set<number>, others: Set<number>) => [...some].every((start) => others.has(start));
  return all.flatMap(({ starts }) => {
    const group = all.filter((other) => isWithin(other.starts, starts));
    return group.length > starts.size ? group.map((one) => one.index) : [];
  });
}

/**
 * Checks the answer again on our side. The problems are written for the model, which gets one more try.
 * Without expenses the answer can't be used at all: it doesn't have the right shape.
 */
export function readTextAnswer(
  answer: string,
  message: string,
): { expenses: CheckedExpense[] | null; problems: string[] } {
  let json: unknown;
  try {
    json = JSON.parse(answer, (key, value: unknown) =>
      LIST_FIELDS.has(key) && typeof value === 'string' ? value.toLowerCase() : value,
    );
  } catch {
    return { expenses: null, problems: ['The answer is not valid JSON'] };
  }
  const result = textAnswerSchema.safeParse(json);
  if (!result.success) {
    const problems = result.error.issues.map(({ path, message: text }) => `${path.join('.')}: ${text}`);
    return { expenses: null, problems };
  }
  return check(result.data.expenses, message);
}

/**
 * Joins the corrected answer with the first one. The corrected one counts, but the model can send only
 * the part it corrected, or break what was right. So we bring back what is missing in it:
 * - a confirmed expense, if no expense in the corrected answer uses the same amount in the message
 * - an expense without an amount, if nothing in the corrected answer has a similar name
 * An amount that the model took back itself stays empty.
 */
export function joinAnswers(first: CheckedExpense[], second: CheckedExpense[], original: string): CheckedExpense[] {
  if (second.length === 0) return first;
  const message = readMessage(original);
  const joined = [...second];
  const placesOf = ({ amount, amountText }: CheckedExpense) =>
    amount === null || amountText === null ? [] : findAmount(amountText, amount, message).spans;
  // "Kafa 3, sok 3" has two places for the same amount, so it is taken only when both are used.
  const isTaken = (places: Span[]) => {
    const starts = new Set(places.map(({ start }) => start));
    return joined.filter((one) => placesOf(one).some(({ start }) => starts.has(start))).length >= starts.size;
  };

  const unpaired = [...second];
  first.forEach((expense, index) => {
    const name = simplify(expense.item);
    const pair = unpaired.findIndex(({ item, amount }) => simplify(item) === name && amount === expense.amount);
    if (pair >= 0) {
      unpaired.splice(pair, 1);
      return; // the corrected answer has it too
    }
    if (expense.amount === null) {
      const names = joined.map(({ item }) => simplify(item));
      if (!names.some((other) => other.includes(name) || name.includes(other))) joined.splice(index, 0, expense);
      return;
    }
    if (isTaken(placesOf(expense))) return;
    const same = joined.findIndex((one) => one.amount === null && simplify(one.item) === name);
    if (same < 0) joined.splice(index, 0, expense);
    else if (joined[same]!.unconfirmed) joined[same] = expense;
  });
  return joined.slice(0, MAX_ROWS);
}
