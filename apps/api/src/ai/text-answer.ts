import { categorySchema, MAX_ITEM_LENGTH, MAX_ROWS } from '@money-tracker/shared';
import { z } from 'zod';
import { currencyProblem, findAmount, saysQuantity, sharesPrice, type Span } from './numbers.js';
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

/** Rules the schema can't express. The most important one: an amount must really be in the message. */
function findProblems({ expenses }: z.infer<typeof textAnswerSchema>, message: string): string[] {
  /** Where the message says the amount of each expense that costs a total. */
  const totals: Span[][] = [];
  const all = expenses.flatMap(({ amountText, amount, priceFor, quantity, currency, day }, index) => {
    const problems: string[] = [];
    const add = (problem: string) => problems.push(`expenses[${index}].${problem}`);
    if ((amount === null) !== (amountText === null)) {
      add('amount and amountText must both have a value, or both be null');
    } else if (amount !== null && amountText !== null) {
      const { spans, problem } = findAmount(amountText, amount, message);
      if (problem) {
        add(problem);
      } else {
        const wrongCurrency = currencyProblem(currency, message, spans);
        if (wrongCurrency) add(wrongCurrency);
        // The quantity is multiplied with the price, so an invented one gives an invented amount.
        const pieces = toThousandths(quantity);
        if (priceFor === 'total') totals.push(spans);
        else if (pieces !== 1000 && !saysQuantity(pieces, message, spans)) {
          add('quantity is not in the message. Use "1" if no number of pieces was said');
        }
      }
    }
    if ((day.said === 'days_ago' || day.said === 'weeks_ago') && day.count === null) {
      add('day.count is missing');
    }
    if (day.said === 'date' && day.day === null) add('day.day is missing');
    return problems;
  });

  // "Kafa i kisela 5,5" is one expense. As two, the same 5,50 would be counted twice.
  const key = ({ start }: Span) => start;
  const usedTwice = totals.some((spans) => {
    const places = new Set(spans.map(key));
    return totals.filter((other) => other.every((span) => places.has(key(span)))).length > places.size;
  });
  if (usedTwice && !sharesPrice(message)) {
    all.push('The same price is used for more than one expense. One price for several things is one expense');
  }
  return all;
}

/** Checks the answer again on our side. The problems are written for the model, which gets one more try. */
export function readTextAnswer(
  answer: string,
  message: string,
): { expenses: AnsweredExpense[]; problems: null } | { expenses: null; problems: string[] } {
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
  const problems = findProblems(result.data, message);
  return problems.length > 0
    ? { expenses: null, problems }
    : { expenses: result.data.expenses, problems: null };
}
