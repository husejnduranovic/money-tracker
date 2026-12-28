import { z } from 'zod';
import { budgetSchema } from './budget.js';
import { calendarDateSchema, isCalendarDate, todayInSarajevo } from './dates.js';
import { idSchema } from './id.js';
import { MAX_AMOUNT } from './money.js';
import { busyWeekdaySchema, comparedDaySchema } from './patterns.js';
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
export const EARLIEST_DATE = '2000-01-01';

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

/** One month in a chart. */
export const monthAmountSchema = z.object({ month: monthSchema, amount: z.int() });
export type MonthAmount = z.infer<typeof monthAmountSchema>;

export const summarySchema = z.object({
  today: z.int(),
  week: z.int(),
  month: z.int(),
  /** The requested month, or the current one. */
  selected: z.object({
    month: monthSchema,
    total: z.int(),
    count: z.int(),
    /** The month before, up to the same day. Empty when there is nothing fair to compare with. */
    before: z.object({ amount: z.int(), until: calendarDateSchema }).nullable(),
    /** The average for each day so far, today included. */
    perDay: z.int(),
    /** What the whole month will probably cost. Empty for an earlier month, or when it is too early to say. */
    expected: z.int().nullable(),
    /**
     * How "expected" was counted: "rest" comes on top of what is spent already. "months" is what came after this day
     * in earlier months. It is empty when there are none, and then "rest" comes from the average of this month.
     */
    expectedFrom: z.object({ rest: z.int(), months: z.array(monthAmountSchema) }).nullable(),
    /** Largest first. */
    categories: z.array(
      z.object({
        category: categorySchema,
        amount: z.int(),
        count: z.int(),
        /** The same part of the month before. Empty when nothing was spent on it then. */
        before: z.int().nullable(),
        /** The average of up to five earlier months. Empty when there is none. */
        usual: z.int().nullable(),
        /** Up to six months, the last one is the selected one. Only months that were written down from their start. */
        months: z.array(z.int()),
        /** The day of the last expense in the selected month. */
        last: calendarDateSchema,
        /** The largest single expense in the selected month. */
        largest: z.object({ item: z.string(), amount: z.int() }).nullable(),
      }),
    ),
    /** One amount per day, from the first day of the month up to today, without rent, loans and bills. */
    days: z.array(z.int()),
    /** The rent, loans and bills of the same days. Both together are the total. */
    fixedDays: z.array(z.int()),
    /** The largest expenses of the month. */
    largest: z.array(expenseSchema),
  }),
  /** Six months with the selected one among them. They stay the same while someone goes from one to another. */
  months: z.array(monthAmountSchema),
  /** Always about the current month. Empty when the space has no budget. */
  budget: budgetSchema.nullable(),
  /** Today beside a usual day. Empty when nothing is written down today, or when there is too little to compare with. */
  comparedToday: comparedDaySchema.nullable(),
  /** Only on the weekday that usually costs the most: what it costs on average. */
  busyToday: busyWeekdaySchema.nullable(),
});
export type Summary = z.infer<typeof summarySchema>;
export type CategoryFigures = Summary['selected']['categories'][number];

export const categoryMonthSchema = z.object({
  category: categorySchema,
  month: monthSchema,
  total: z.int(),
  /** Every category together, for the share. */
  monthTotal: z.int(),
  before: z.object({ amount: z.int(), until: calendarDateSchema }).nullable(),
  /** The same six months as in the summary. */
  months: z.array(monthAmountSchema),
  /** The average of up to five months before this one, and what they add up to. Empty when there are none. */
  average: z.object({ amount: z.int(), months: z.int(), total: z.int() }).nullable(),
  /** Every expense of this category in this month, newest first. */
  expenses: z.array(expenseSchema),
});
export type CategoryMonth = z.infer<typeof categoryMonthSchema>;
