import { readFileSync } from 'node:fs';
import type { SuggestedExpense } from '@money-tracker/shared';
import { expect, it } from 'vitest';
import { EVAL_TODAY, score, sentencesSchema } from '../evals/score.js';

// A mistake in the scoring would make the AI look better or worse than it is.

const got = (change: Partial<SuggestedExpense> = {}): SuggestedExpense => ({
  item: 'Rucak', category: 'food', date: EVAL_TODAY, amount: 1250, currency: 'BAM', otherCurrency: false, unconfirmed: false, calculation: null, ...change,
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

it('the sentence file is valid and has no sentence twice', () => {
  const file = new URL('../evals/sentences.json', import.meta.url);
  const sentences = sentencesSchema.parse(JSON.parse(readFileSync(file, 'utf8')));
  expect(sentences.length).toBeGreaterThanOrEqual(40);
  expect(new Set(sentences.map(({ text }) => text)).size).toBe(sentences.length);
  for (const { origin } of sentences) expect(origin).not.toBe('real'); // those are private
});
