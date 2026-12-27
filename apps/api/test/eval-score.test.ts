import { readFileSync } from 'node:fs';
import type { SuggestedExpense } from '@money-tracker/shared';
import { describe, expect, it } from 'vitest';
import { accuracy, EVAL_TODAY, score, sentencesSchema } from '../evals/score.js';

// A mistake in the scoring would make the AI look better or worse than it is.

const got = (change: Partial<SuggestedExpense> = {}): SuggestedExpense => ({
  item: 'Rucak', category: 'food', date: EVAL_TODAY, amount: 1250, currency: 'BAM', otherCurrency: false, unconfirmed: false, maybeNotSpent: false, calculation: null, ...change,
});
const lunch = { item: 'ručak', amount: '12,50', category: 'food' };
const [sentence] = sentencesSchema.parse([
  { origin: 'invented', text: 'x', expect: [lunch, { item: ['kafa', 'espresso'], amount: null, category: 'drinks' }] },
]);
const coffee = got({ item: 'Espresso', amount: null, category: 'drinks' });

it('accepts a correct answer in any order, and any of the allowed names', () => {
  expect(score(sentence!, [got(), coffee]).correct).toBe(true);
  expect(score(sentence!, [coffee, got()]).correct).toBe(true);
});

it.each<[string, Partial<SuggestedExpense>]>([
  ['item', { item: 'večera' }],
  ['amount', { amount: 1251 }],
  ['currency', { currency: 'EUR' }],
  ['currency', { otherCurrency: true }],
  ['category', { category: 'drinks' }],
  ['date', { date: null }],
])('notices a wrong %s', (field, change) => {
  const { rows, correct } = score(sentence!, [got(change), coffee]);
  expect(correct).toBe(false);
  expect(Object.entries(rows[0]!).filter(([, right]) => !right)).toEqual([[field, false]]);
});

it('notices an invented amount, a missing expense and an extra one', () => {
  expect(score(sentence!, [got(), { ...coffee, amount: 200 }]).rows[1]?.amount).toBe(false);
  expect(score(sentence!, [got()]).rows[1]).toEqual({ item: false, amount: false, currency: false, category: false, date: false });
  expect(score(sentence!, [got(), coffee, got()])).toMatchObject({ extra: 1, correct: false });
  expect(score({ ...sentence!, expect: [] }, [got()]).correct).toBe(false);
});

describe('money mistakes and small ones', () => {
  const kind = (change: Partial<SuggestedExpense>) => score(sentence!, [got(change), coffee]).mistake;
  it.each<[string, Partial<SuggestedExpense>, 'money' | 'small' | null]>([
    ['nothing wrong', {}, null],
    ['another form of the word', { item: 'ručka' }, 'small'],
    ['a category', { category: 'drinks' }, 'small'],
    ['a name that is something else', { item: 'večera' }, 'money'],
    ['no name', { item: '' }, 'money'],
    ['an amount', { amount: 1251 }, 'money'],
    ['a date', { date: null }, 'money'],
    ['a currency', { currency: 'EUR' }, 'money'],
  ])('%s', (_, change, mistake) => expect(kind(change)).toBe(mistake));

  it('a missing expense and an extra one', () => {
    expect(score(sentence!, [got()]).mistake).toBe('money');
    expect(score(sentence!, [got(), coffee, got()]).mistake).toBe('money');
    expect(accuracy([{ sentence: sentence!, got: null }, { sentence: sentence!, got: [got({ item: 'ručka' }), coffee] }])).toMatchObject({ sentences: 2, money: 1, small: 1 });
  });

  it('asking is right only where it is allowed, and being sure never is', () => {
    const lent = { ...sentence!, expect: [], mayAsk: 'lent' };
    expect(score(lent, [got({ maybeNotSpent: true })]).correct).toBe(true);
    expect(score(lent, [got()]).mistake).toBe('money');
    expect(score({ ...lent, mayAsk: undefined }, [got({ maybeNotSpent: true })]).mistake).toBe('money');
  });
});

it('a sentence marked in the app keeps the day it was written', () => {
  const [marked] = sentencesSchema.parse([{ origin: 'real', today: '2027-01-05', text: 'x', expect: [lunch] }]);
  expect(score(marked!, [got({ date: '2027-01-05' })]).correct).toBe(true);
  expect(score(marked!, [got()]).mistake).toBe('money');
});

it('counts extra and missing expenses apart from the percentages', () => {
  const extra = got({ item: 'poklon', amount: 100_000 });
  expect(accuracy([{ sentence: sentence!, got: [got(), coffee, extra] }])).toMatchObject({
    percent: { 'whole sentence': 0, amount: 100 }, expected: 2, missing: 0, extra: 1,
  });
  expect(accuracy([{ sentence: sentence!, got: [got()] }])).toMatchObject({
    percent: { 'whole sentence': 0, amount: 50 }, missing: 1, extra: 0,
  });
  expect(accuracy([{ sentence: sentence!, got: null }])).toMatchObject({ missing: 2, extra: 0 });
  // No usable answer is wrong, also when nothing was expected.
  expect(accuracy([{ sentence: { ...sentence!, expect: [] }, got: null }]).percent['whole sentence']).toBe(0);
});

it('the sentence file is valid and has no sentence twice', () => {
  const file = new URL('../evals/sentences.json', import.meta.url);
  const sentences = sentencesSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
  expect(sentences.length).toBeGreaterThanOrEqual(40);
  expect(new Set(sentences.map(({ text }) => text)).size).toBe(sentences.length);
  for (const { origin } of sentences) expect(origin).not.toBe('real'); // those are private
});
