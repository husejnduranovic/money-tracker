import { categorySchema, MAX_ITEM_LENGTH, MAX_ROWS, parseAmount } from '@money-tracker/shared';
import { z } from 'zod';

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

/** For comparing with the message: small letters, no č/ć/š/ž/đ marks, single spaces. */
function simplify(text: string): string {
  return text
    .normalize('NFD')
    .replace(/\p{M}/gu, '')
    .toLowerCase()
    .replaceAll('đ', 'd')
    .replace(/\s+/g, ' ')
    .trim();
}

/** True when the quote is in the message, and isn't just a part of a longer number. */
function isQuoted(quote: string, message: string): boolean {
  const escaped = quote.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const before = /^\d/.test(quote) ? String.raw`(?<!\d|\d[.,])` : '';
  const after = /\d$/.test(quote) ? String.raw`(?!\d|[.,]\d)` : '';
  return quote !== '' && new RegExp(before + escaped + after).test(message);
}

/** "60", "12,50 km" or "15 eura" in our own reading, or null when it isn't that simple ("5 i po"). */
function plainNumber(quote: string): number | null {
  const unit = '(?:km|bam|eur[a-z]*|€|mark[aeiu]|maraka)';
  const match = new RegExp(`^(?:${unit} ?)?(\\d[\\d.,]*?) ?${unit}?$`).exec(quote);
  return match ? parseAmount(match[1] ?? '') : null;
}

/** Rules the schema can't express. The most important one: an amount must really be in the message. */
function findProblems({ expenses }: z.infer<typeof textAnswerSchema>, message: string): string[] {
  const simpleMessage = simplify(message);
  return expenses.flatMap(({ amountText, amount, day }, index) => {
    const problems: string[] = [];
    const add = (problem: string) => problems.push(`expenses[${index}].${problem}`);
    if ((amount === null) !== (amountText === null)) {
      add('amount and amountText must both have a value, or both be null');
    } else if (amount !== null && amountText !== null) {
      const quote = simplify(amountText);
      const read = plainNumber(quote);
      if (!isQuoted(quote, simpleMessage)) {
        add('amountText is not in the message. Copy it exactly, or use null if no amount was said');
      } else if (read !== null && read !== parseAmount(amount)) {
        add('amount is a different number than amountText');
      }
    }
    if ((day.said === 'days_ago' || day.said === 'weeks_ago') && day.count === null) {
      add('day.count is missing');
    }
    if (day.said === 'date' && day.day === null) add('day.day is missing');
    return problems;
  });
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
