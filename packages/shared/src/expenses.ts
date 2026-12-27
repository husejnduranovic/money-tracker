import { z } from 'zod';
import { isCalendarDate, todayInSarajevo } from './dates.js';
import { idSchema } from './id.js';
import { lineOfText } from './spaces.js';

export const categorySchema = z.enum([
  'food',
  'drinks',
  'tobacco',
  'transport',
  'bills',
  'shopping',
  'health',
  'entertainment',
  'other',
]);
export type Category = z.infer<typeof categorySchema>;

export const currencySchema = z.enum(['BAM', 'EUR']);
export type Currency = z.infer<typeof currencySchema>;

export const MAX_ITEM_LENGTH = 120;
/** 1.000.000,00 in either currency. Stops typing mistakes and keeps the result inside a database integer. */
export const MAX_AMOUNT = 100_000_000;
export const EARLIEST_DATE = '2000-01-01';

export const calendarDateSchema = z.string().refine(isCalendarDate);
export const monthSchema = z
  .string()
  .refine((text) => isCalendarDate(`${text}-01`) && text >= EARLIEST_DATE.slice(0, 7));

// What the browser sends.
export const expenseInputSchema = z.strictObject({
  item: lineOfText(MAX_ITEM_LENGTH),
  category: categorySchema,
  date: calendarDateSchema.refine((date) => date >= EARLIEST_DATE && date <= todayInSarajevo()),
  /** Feninga or euro cents, as entered. The API calculates the KM amount. */
  amount: z.int().min(1).max(MAX_AMOUNT),
  currency: currencySchema,
});
export type ExpenseInput = z.infer<typeof expenseInputSchema>;

export const MAX_ROWS = 50;

/** How the expenses were entered. Voice, receipts and email come in later phases. */
export const saveSourceSchema = z.enum(['manual', 'text']);
export type SaveSource = z.infer<typeof saveSourceSchema>;

export const saveExpensesSchema = z.strictObject({
  /** Made once per form. Sending the same save again never creates duplicates. */
  saveKey: idSchema,
  /**
   * Who was logged in when the form opened. It never decides whose expense this is, the session does. If they
   * differ, someone else has logged in since, and nothing is saved.
   */
  openedBy: idSchema,
  source: saveSourceSchema.default('manual'),
  rows: z.array(expenseInputSchema).min(1).max(MAX_ROWS),
});
export type SaveExpenses = z.infer<typeof saveExpensesSchema>;

export const expenseFiltersSchema = z.strictObject({
  month: monthSchema.optional(),
  category: categorySchema.optional(),
  limit: z.coerce.number().int().min(1).max(100).default(50),
  /** Date and id of the last expense on the previous page. */
  after: z
    .string()
    .regex(/^\d{4}-\d{2}-\d{2}_[0-9a-f-]{36}$/)
    .refine((text) => {
      const [date = '', id = ''] = text.split('_');
      return isCalendarDate(date) && idSchema.safeParse(id).success;
    })
    .optional(),
});
export type ExpenseFilters = z.infer<typeof expenseFiltersSchema>;

export const summaryFiltersSchema = z.strictObject({ month: monthSchema.optional() });

// What the API returns.
export const expenseSchema = z.object({
  id: idSchema,
  spaceId: idSchema,
  item: z.string(),
  category: categorySchema,
  date: calendarDateSchema,
  amount: z.int(), // feninga
  originalAmount: z.int(),
  originalCurrency: currencySchema,
  /** Empty when the author deleted their account. */
  createdBy: z.object({ name: z.string(), isMe: z.boolean() }).nullable(),
  canEdit: z.boolean(),
});
export type Expense = z.infer<typeof expenseSchema>;

export const savedExpensesSchema = z.object({ expenses: z.array(expenseSchema) });

export const expensePageSchema = z.object({
  expenses: z.array(expenseSchema),
  /** Send it as "after" to get the next page. Empty on the last page. */
  next: z.string().nullable(),
});
export type ExpensePage = z.infer<typeof expensePageSchema>;

export const summarySchema = z.object({
  today: z.int(),
  week: z.int(),
  month: z.int(),
  /** The month the categories are for: the requested one, or the current one. */
  selected: z.object({
    month: monthSchema,
    total: z.int(),
    categories: z.array(z.object({ category: categorySchema, amount: z.int() })), // largest first
  }),
});
export type Summary = z.infer<typeof summarySchema>;
