import { z } from 'zod';
import { calendarDateSchema } from './dates.js';
import { categorySchema, currencySchema } from './expenses.js';

// Turning text into expenses. The API only suggests; nothing is saved until the user confirms.

export const extractTextSchema = z.strictObject({
  // The real limit is AI_MAX_TEXT_LENGTH in the API. This one only stops absurdly large requests.
  text: z.string().trim().min(1).max(20_000),
});
export type ExtractText = z.infer<typeof extractTextSchema>;

/** One suggested expense. What wasn't said or isn't clear is empty, and the user fills it in. */
export const suggestedExpenseSchema = z.object({
  item: z.string(),
  category: categorySchema,
  /** Empty when a day was mentioned but isn't clear, or is in the future. */
  date: calendarDateSchema.nullable(),
  /** Feninga or euro cents. Empty when no amount was said. */
  amount: z.int().nullable(),
  currency: currencySchema,
  /** The amount was in a currency we don't convert, so the user must enter it in KM. */
  otherCurrency: z.boolean(),
  /** An amount was given, but our check couldn't find it in the text. So it is empty, and marked. */
  unconfirmed: z.boolean(),
  /** It isn't clear that this money was spent: it may have been lent, handed over, or paid by someone else. */
  maybeNotSpent: z.boolean(),
  /** Set when our code multiplied, for "3 piva po 4": the quantity ("3") and the price of one. */
  calculation: z.object({ quantity: z.string(), price: z.int() }).nullable(),
});
export type SuggestedExpense = z.infer<typeof suggestedExpenseSchema>;

export const suggestionsSchema = z.object({
  expenses: z.array(suggestedExpenseSchema),
  /** Money that came to the user. Never an expense, so it can't be saved. The app only says so. */
  received: z.array(suggestedExpenseSchema.pick({ item: true, amount: true, currency: true })),
  /** Numbers in the text that belong to no expense, such as "60" or "2,50". The preview shows them. */
  unusedNumbers: z.array(z.string()),
});
export type Suggestions = z.infer<typeof suggestionsSchema>;
