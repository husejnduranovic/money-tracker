import { describe, expect, it } from 'vitest';
import { readTextAnswer } from '../src/ai/text-answer.js';
import { said } from './setup/claude.js';

const read = (expenses: object[], message: string) =>
  readTextAnswer(JSON.stringify({ expenses }), message);
const amount = (amountText: string | null, value: string | null) => said({ amountText, amount: value });

describe('an amount must really be in the message', () => {
  it.each([
    ['kafa 3 KM', '3 KM', '3'],
    ['kafa 3,50', '3,50', '3.50'],
    ['kafa 3,50km i sok 2', '3,50km', '3.5'],
    ['Kafa DVIJE  marke', 'dvije marke', '2'],
    ['pet i po za rucak', 'pet i po', '5.50'],
    ['kafa 5 i po', '5 i po', '5.50'],
    ['cipele 1.200', '1.200', '1200'],
    ['rucak petnaest eura', 'Petnaest eura', '15'],
    ['kafa 3,gorivo 60', '3', '3'],
    ['kafa 3.', '3', '3'],
    ['žvake 80 feninga', '80 feninga', '0.80'],
    ['kafa €2', '€2', '2'],
  ])('%j with %j is accepted', (message, quote, value) => {
    expect(read([amount(quote, value)], message).problems).toBeNull();
  });

  it.each([
    ['kupio sam hljeb', '2 KM', '2'], // invented
    ['gorivo 60', '6', '6'], // part of another number
    ['kafa 3,50', '3', '3'],
    ['kafa 3,50', '50', '50'],
    ['gorivo 60', '60', '6'], // a different number than quoted
    ['cipele 1.200', '1.200', '1.20'],
    ['kafa 3', '', '3'],
    ['kafa 3', null, '3'],
    ['kafa 3', '3', null],
  ])('%j with %j as %j is refused', (message, quote, value) => {
    expect(read([amount(quote, value)], message).problems).toHaveLength(1);
  });

  it('no amount is fine', () => {
    expect(read([amount(null, null)], 'kupio sam hljeb').problems).toBeNull();
  });
});

describe('the shape is checked again on our side', () => {
  it('ignores capital letters in fixed values, and keeps them everywhere else', () => {
    const odd = { ...said({ item: 'Kafa' }), category: 'Drinks', currency: 'KM', priceFor: 'Total', day: { ...said().day, said: 'Not_Said' } };
    expect(read([odd], 'Kafa 3 KM').expenses).toEqual([said({ item: 'Kafa' })]);
  });

  it.each([
    ['an unknown category', { ...said(), category: 'rent' }],
    ['a negative amount', { ...said(), amount: '-3' }],
    ['a decimal comma', { ...said(), amount: '3,5' }],
    ['three decimals', { ...said(), amount: '3.555' }],
    ['an extra field', { ...said(), spaceId: 'x' }],
    ['a missing field', { ...said(), day: undefined }],
    ['days ago without a number', said({ day: { said: 'days_ago' } })],
    ['a date without a day', said({ day: { said: 'date', month: 3 } })],
  ])('refuses %s', (_name, expense) => {
    expect(read([expense], 'kafa 3 KM').problems).not.toBeNull();
  });

  it('refuses text that is not JSON, and more rows than can be saved', () => {
    expect(readTextAnswer('Evo troškova:', 'kafa').problems).not.toBeNull();
    expect(read(Array.from({ length: 51 }, () => said()), 'kafa 3 KM').problems).not.toBeNull();
  });

  it('accepts an empty list', () => {
    expect(read([], 'danas nisam ništa kupio').expenses).toEqual([]);
  });
});
