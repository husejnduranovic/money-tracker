import { todayInSarajevo, type SuggestedExpense } from '@money-tracker/shared';
import { describe, expect, it } from 'vitest';
import { bs } from '@/text/bs';
import {
  draftOfSuggestion,
  emptyDraft,
  readDraft,
  writtenNumbers,
  totalOf,
  understoodAmount,
  type ExpenseDraft,
} from './expense-draft';

const today = todayInSarajevo();
const draft: ExpenseDraft = { item: 'Kafa', amount: '3', currency: 'BAM', category: 'drinks', date: today };

describe('readDraft', () => {
  it('reads a filled form', () => {
    expect(readDraft(draft).input).toEqual({
      item: 'Kafa', amount: 300, currency: 'BAM', category: 'drinks', date: today,
    });
  });

  it('names every field that must be filled in, and never invents an amount', () => {
    expect(readDraft(emptyDraft(today))).toEqual({
      input: null,
      problems: {
        item: bs.expenses.problems.item,
        amount: bs.expenses.problems.amountMissing,
        category: bs.expenses.problems.category,
      },
    });
  });

  it.each([
    ['0', bs.expenses.problems.amount],
    ['tri', bs.expenses.problems.amount],
    ['1000001', bs.expenses.problems.amountTooLarge],
  ])('explains the amount %j', (amount, problem) => {
    expect(readDraft({ ...draft, amount }).problems).toEqual({ amount: problem });
  });

  it('refuses a missing or future date', () => {
    for (const date of ['', '2099-01-01']) {
      expect(readDraft({ ...draft, date }).problems).toEqual({ date: bs.expenses.problems.date });
    }
  });
});

describe('understoodAmount', () => {
  it('shows how the text was read, in KM', () => {
    expect(understoodAmount({ ...draft, amount: '1.234' })).toBe('1.234,00 KM');
    expect(understoodAmount({ ...draft, amount: '15', currency: 'EUR' })).toBe('29,34 KM');
    expect(understoodAmount({ ...draft, amount: '12,' })).toBeNull();
  });
});

describe('draftOfSuggestion', () => {
  const suggestion: SuggestedExpense = {
    item: 'gorivo', amount: 6050, currency: 'BAM', category: 'transport', date: today, otherCurrency: false, unconfirmed: false, calculation: null,
  };

  it('fills the row, ready to save', () => {
    expect(draftOfSuggestion(suggestion)).toEqual({
      draft: { item: 'gorivo', amount: '60,50', currency: 'BAM', category: 'transport', date: today },
      problems: {},
    });
  });

  it('leaves a missing amount empty and marks it from the start', () => {
    const { draft, problems } = draftOfSuggestion({ ...suggestion, amount: null });
    expect(draft.amount).toBe('');
    expect(problems).toEqual({ amount: bs.add.problems.amount });
    expect(readDraft(draft).input).toBeNull(); // and it can't be saved like that
  });

  it('an amount that could not be confirmed is empty and marked as such', () => {
    const { draft, problems } = draftOfSuggestion({ ...suggestion, amount: null, unconfirmed: true });
    expect(draft).toMatchObject({ item: 'gorivo', amount: '' });
    expect(problems).toEqual({ amount: bs.add.problems.unconfirmed });
  });

  it('asks for KM, a day or a name when they are not clear', () => {
    expect(draftOfSuggestion({ ...suggestion, item: '', amount: null, otherCurrency: true, date: null }).problems).toEqual({
      item: bs.expenses.problems.item,
      amount: bs.add.problems.otherCurrency,
      date: bs.add.problems.date,
    });
  });
});

describe('totalOf', () => {
  it('adds up in KM', () => {
    const euros = { ...draft, amount: '15', currency: 'EUR' as const };
    expect(totalOf([draft, euros])).toEqual({ total: '32,34 KM', complete: true });
  });

  it('says when an amount is missing', () => {
    expect(totalOf([draft, { ...draft, amount: '' }])).toEqual({ total: '3,00 KM', complete: false });
  });
});

it('writes unused numbers as people do, each once', () => {
  expect(writtenNumbers([6000, 250, 6000, 120_000])).toBe('60; 2,50; 1200');
});
