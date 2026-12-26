import { todayInSarajevo } from '@money-tracker/shared';
import { describe, expect, it } from 'vitest';
import { bs } from '@/text/bs';
import { emptyDraft, readDraft, understoodAmount, type ExpenseDraft } from './expense-draft';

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
