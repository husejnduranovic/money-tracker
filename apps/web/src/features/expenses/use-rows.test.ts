import { todayInSarajevo, type SuggestedExpense } from '@money-tracker/shared';
import { describe, expect, it } from 'vitest';
import { bs } from '@/text/bs';
import { changeRow, checkRow, toggleRow, toRow } from './use-rows';

const suggestion: SuggestedExpense = {
  item: '3 piva', category: 'drinks', date: todayInSarajevo(), amount: 1200, currency: 'BAM', otherCurrency: false, unconfirmed: false, maybeNotSpent: false, calculation: { quantity: '3', price: 400 },
};

describe('a row of the preview', () => {
  it('is closed when everything is clear, and says how the amount was calculated', () => {
    expect(toRow(suggestion, 0)).toMatchObject({ open: false, askAmount: false, amountNote: '3 × 4,00 KM', problems: {} });
  });

  it('asks for a missing amount without opening, and keeps the field while it is typed', () => {
    const row = toRow({ ...suggestion, amount: null, calculation: null }, 0);
    expect(row).toMatchObject({ open: false, askAmount: true, problems: { amount: bs.add.problems.amount } });
    const typed = changeRow(row, { amount: '1' });
    expect(typed).toMatchObject({ askAmount: true, problems: {} });
    expect(checkRow(typed).input?.amount).toBe(100);
  });

  it('opens when the day or the name is not clear', () => {
    expect(toRow({ ...suggestion, date: null }, 0)).toMatchObject({ open: true, problems: { date: bs.add.problems.date } });
    expect(toRow({ ...suggestion, item: '' }, 0).open).toBe(true);
  });

  it("can't be saved or closed without an amount", () => {
    const open = toggleRow(toRow(suggestion, 0));
    const emptied = toggleRow(changeRow(open, { amount: '' }));
    expect(emptied).toMatchObject({ open: true, problems: { amount: bs.expenses.problems.amountMissing } });
    expect(checkRow(emptied).input).toBeNull();
    // A closed row with a wrong amount opens, because otherwise the problem would have no field.
    expect(checkRow({ ...emptied, open: false, askAmount: false }).row.open).toBe(true);
  });

  it('forgets the calculation when the amount changes, and keeps it otherwise', () => {
    expect(changeRow(toRow(suggestion, 0), { amount: '13' }).amountNote).toBeUndefined();
    expect(changeRow(toRow(suggestion, 0), { item: 'Pivo' }).amountNote).toBe('3 × 4,00 KM');
  });
});
