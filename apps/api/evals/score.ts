import {
  calendarDateSchema,
  categorySchema,
  currencySchema,
  parseAmount,
  type SuggestedExpense,
} from '@money-tracker/shared';
import { z } from 'zod';

/** "Today" in every eval sentence: a Thursday. So the correct dates never change. */
export const EVAL_TODAY = '2026-12-24';

/** One value, or a list when more than one answer is fine. */
const oneOrMore = <Value extends z.ZodType>(value: Value) =>
  z.union([value.transform((one) => [one]), z.array(value).min(1)]);

export const sentencesSchema = z.array(
  z.strictObject({
    /** brief: from the project brief. rule: from the owner's rules. invented: by Claude. real: by a person. */
    origin: z.enum(['brief', 'rule', 'invented', 'real']),
    /** The first 45 sentences, or the 15 and the 10 added later, both on 27.12.2026. They are counted apart. */
    set: z.enum(['first', 'second', 'third']).default('first'),
    text: z.string().min(1),
    /** The day it was written, for a sentence marked in the app. Without it: EVAL_TODAY. */
    today: calendarDateSchema.optional(),
    /** Only for sentences marked in the app: what a person still has to look at before a run. */
    check: z.array(z.string()).optional(),
    /** Only for sentences marked in the app: what the AI answered then. */
    wrongAnswer: z.unknown().optional(),
    /** Why auto-save must never save this one, even when it was read correctly. */
    mustOpenPreview: z.string().optional(),
    /** Why it is fine to ask the user "is this an expense?" here, instead of finding none. */
    mayAsk: z.string().optional(),
    /** A mistake we know about and haven't solved. It still counts as wrong. */
    openProblem: z.string().optional(),
    expect: z.array(
      z.strictObject({
        item: oneOrMore(z.string()),
        /** As people write it: "12,50". Null when the amount must stay empty. */
        amount: z.string().refine((text) => parseAmount(text) !== null).nullable(),
        currency: currencySchema.default('BAM'),
        category: oneOrMore(categorySchema),
        /** Without it: today. Null when the user must pick the date. */
        date: calendarDateSchema.nullable().optional(),
        otherCurrency: z.boolean().default(false),
      }),
    ),
  }),
);
export type Sentence = z.output<typeof sentencesSchema>[number];
type Expected = Sentence['expect'][number];

export const FIELDS = ['item', 'amount', 'currency', 'category', 'date'] as const;
export type Field = (typeof FIELDS)[number];

/** Capital letters, č/ć/š/ž/đ marks and spaces at the ends don't matter for a name. */
const simplify = (text: string) =>
  text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replaceAll('đ', 'd').trim();

export const todayOf = ({ today }: Sentence): string => today ?? EVAL_TODAY;

/** "struju" and "struja", or "pive" and "4 pive": the same thing in another form. "večera" and "ručak" are not. */
function isWordForm(expected: Expected, actual: SuggestedExpense): boolean {
  const words = (text: string) => simplify(text).match(/\p{L}{3,}/gu) ?? [];
  const isSame = (a: string, b: string) => {
    const length = Math.max(3, Math.min(a.length, b.length) - 2);
    return a.slice(0, length) === b.slice(0, length);
  };
  return expected.item.some((item) => words(item).some((one) => words(actual.item).some((other) => isSame(one, other))));
}

function compare(expected: Expected, actual: SuggestedExpense, today: string): Record<Field, boolean> {
  return {
    item: expected.item.some((item) => simplify(item) === simplify(actual.item)),
    amount: actual.amount === (expected.amount === null ? null : parseAmount(expected.amount)),
    currency: actual.currency === expected.currency && actual.otherCurrency === expected.otherCurrency,
    category: expected.category.includes(actual.category),
    date: actual.date === (expected.date === undefined ? today : expected.date),
  };
}

/** money: a wrong, extra or missing expense, or a wrong amount or date. small: only a category or the form of a word. */
export type Mistake = 'money' | 'small';

const countTrue = (fields: Record<Field, boolean>) => FIELDS.filter((field) => fields[field]).length;

/**
 * Compares an answer with the correct one. An expected expense that is missing counts as wrong in
 * every field. An extra one makes the sentence wrong, but no field: it is counted apart. Order doesn't matter: each expected expense
 * is paired with the most similar one that is left.
 */
export function score(sentence: Sentence, actual: SuggestedExpense[]) {
  const left = [...actual];
  let otherThing = false; // an expense with the name of something else
  const rows = sentence.expect.map((expected): Record<Field, boolean> => {
    const results = left.map((row) => compare(expected, row, todayOf(sentence)));
    const best = results.reduce(
      (winner, result, index) => (countTrue(result) > countTrue(results[winner] ?? result) ? index : winner),
      0,
    );
    const found = results[best];
    const [paired] = left.splice(best, 1);
    if (paired && !found?.item && !isWordForm(expected, paired)) otherThing = true;
    return found ?? { item: false, amount: false, currency: false, category: false, date: false };
  });
  // Asking "is this an expense?" is a right answer for some sentences. Being sure of it never is.
  const extra = left.filter(({ maybeNotSpent }) => !(sentence.mayAsk && maybeNotSpent)).length;
  const missing = Math.max(0, sentence.expect.length - actual.length);
  const correct = extra === 0 && rows.every((row) => countTrue(row) === FIELDS.length);
  const aboutMoney = extra > 0 || missing > 0 || otherThing || rows.some((row) => !row.amount || !row.currency || !row.date);
  const mistake: Mistake | null = correct ? null : aboutMoney ? 'money' : 'small';
  return { rows, extra, missing, correct, mistake };
}

export interface Accuracy {
  /** Of the expected expenses. Extra ones aren't in here, so they have a number of their own. */
  percent: Record<string, number>;
  sentences: number;
  /** Sentences with a money mistake, and sentences with only small ones. */
  money: number;
  small: number;
  expected: number;
  missing: number;
  extra: number;
}

/** Counts the sentences again with the expected answers of today. "Got" is null without a usable answer. */
export function accuracy(answers: { sentence: Sentence; got: SuggestedExpense[] | null }[]): Accuracy {
  const share = (list: boolean[]) => Math.round((1000 * list.filter(Boolean).length) / list.length) / 10;
  const scores = answers.map(({ sentence, got }) => {
    const result = score(sentence, got ?? []);
    return got === null ? { ...result, correct: false, mistake: 'money' as const } : result;
  });
  const rows = scores.flatMap((one) => one.rows);
  const percent: Record<string, number> = { 'whole sentence': share(scores.map(({ correct }) => correct)) };
  for (const field of FIELDS) percent[field] = share(rows.map((row) => row[field]));
  const sum = (count: (one: (typeof scores)[number]) => number) => scores.reduce((total, one) => total + count(one), 0);
  const having = (kind: Mistake) => scores.filter(({ mistake }) => mistake === kind).length;
  return { percent, sentences: scores.length, money: having('money'), small: having('small'), expected: rows.length, missing: sum((one) => one.missing), extra: sum((one) => one.extra) };
}
