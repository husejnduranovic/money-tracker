import { describe, expect, it } from 'vitest';
import { dateOf, multiply, toSuggestion } from '../src/ai/suggest.js';
import type { SaidDay } from '../src/ai/text-answer.js';
import { said } from './setup/claude.js';

const TODAY = '2026-12-24'; // a Thursday
const day = (change: Partial<SaidDay>) => said({ day: change }).day;

describe('dates', () => {
  it.each<[Partial<SaidDay>, string | null]>([
    [{ said: 'not_said' }, '2026-12-24'],
    [{ said: 'today' }, '2026-12-24'],
    [{ said: 'yesterday' }, '2026-12-23'],
    [{ said: 'day_before_yesterday' }, '2026-12-22'],
    [{ said: 'days_ago', count: 24 }, '2026-11-30'],
    [{ said: 'weeks_ago', count: 2 }, '2026-12-10'],
    [{ said: 'wednesday' }, '2026-12-23'],
    [{ said: 'thursday' }, '2026-12-17'], // today is Thursday, so the one before
    [{ said: 'friday' }, '2026-12-18'],
    [{ said: 'sunday' }, '2026-12-20'],
    [{ said: 'monday' }, '2026-12-21'],
    [{ said: 'date', day: 5, month: 3 }, '2026-03-05'],
    [{ said: 'date', day: 24, month: 12 }, '2026-12-24'],
    [{ said: 'date', day: 31, month: 12, year: 2025 }, '2025-12-31'],
    [{ said: 'date', day: 15 }, '2026-12-15'],
    [{ said: 'date', day: 28 }, '2026-11-28'], // the 28th hasn't come yet this month
    // The user picks these:
    [{ said: 'date', day: 25, month: 12 }, null], // tomorrow, surely not last year
    [{ said: 'date', day: 1, month: 1, year: 2027 }, null],
    [{ said: 'date', day: 31, month: 11 }, null], // doesn't exist
    [{ said: 'date', day: 31 }, null], // November has no 31st
    [{ said: 'unclear' }, null],
  ])('%j -> %s', (change, date) => {
    expect(dateOf(day(change), TODAY)).toBe(date);
  });

  it('at the start of the year, days from December are last year', () => {
    expect(dateOf(day({ said: 'date', day: 30, month: 12 }), '2027-01-02')).toBe('2026-12-30');
    expect(dateOf(day({ said: 'date', day: 30 }), '2027-01-02')).toBe('2026-12-30');
    expect(dateOf(day({ said: 'yesterday' }), '2027-01-01')).toBe('2026-12-31');
    expect(dateOf(day({ said: 'sunday' }), '2027-01-04')).toBe('2027-01-03');
  });
});

describe('multiplying', () => {
  it.each([
    [400, '3', 1200],
    [250, '1.5', 375],
    [333, '1.5', 500], // 499.5
    [199, '0.333', 66], // 66.267
    [100_000_000, '9999.999', 999_999_900_000],
  ])('%i × %s = %i', (price, quantity, total) => {
    expect(multiply(price, quantity)).toBe(total);
  });
});

describe('a row for the preview', () => {
  const suggest = (change: Parameters<typeof said>[0]) => toSuggestion(said(change), TODAY);

  it('no currency means KM', () => {
    expect(suggest({ currency: 'not_said' })).toEqual({
      item: 'kafa', category: 'drinks', date: TODAY, amount: 300, currency: 'BAM', otherCurrency: false, unconfirmed: false, maybeNotSpent: false, calculation: null,
    });
  });

  it('"3 piva po 4" is 12, and says how', () => {
    expect(suggest({ amount: '4', priceFor: 'one', quantity: '3' })).toMatchObject({
      amount: 1200, calculation: { quantity: '3', price: 400 },
    });
  });

  it('"dvije kafe 4 KM" stays 4, whatever the quantity', () => {
    expect(suggest({ amount: '4', priceFor: 'total', quantity: '2' })).toMatchObject({
      amount: 400, calculation: null,
    });
  });

  it('keeps euros as euros; the conversion happens when saving', () => {
    expect(suggest({ amount: '15', currency: 'eur' })).toMatchObject({ amount: 1500, currency: 'EUR' });
  });

  it('never converts or keeps an amount in another currency', () => {
    expect(suggest({ amount: '20', currency: 'other' })).toMatchObject({ amount: null, currency: 'BAM', otherCurrency: true });
  });

  it.each([null, '0', '0.00', '1000001'])('leaves the amount %j empty', (amount) => {
    expect(suggest({ amount }).amount).toBeNull();
  });

  it('leaves a product empty when it is too large', () => {
    expect(suggest({ amount: '900000', priceFor: 'one', quantity: '2' })).toMatchObject({ amount: null, calculation: null });
  });
});
