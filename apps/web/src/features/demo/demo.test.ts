import { formatKm, suggestedExpenseSchema } from '@money-tracker/shared';
import { describe, expect, it } from 'vitest';
import { draftOfSuggestion, readDraft, totalOf } from '@/features/expenses/expense-draft';
import { expenseCount, site } from '@/text/bs';
import { answers } from './answers';
import { categoryOf, decemberExpenses, demoExpenses, demoGoals, demoSpaces, inMonth, inSpace, perDay, sum, summaryOf, totalsByCategory, totalsByDay } from './data';
import { replace, toDemoExpense, without } from './list';

function answer(sentence: string) {
  const found = answers.find((one) => one.sentence === sentence);
  if (!found) throw new Error(`No answer for "${sentence}"`);
  return found.expenses;
}
const shown = (sentence: string) => totalOf(answer(sentence).map((expense) => draftOfSuggestion(expense).draft));

describe('ready answers', () => {
  it('has the shape of a real answer, for every sentence', () => {
    expect(answers.map(({ sentence }) => sentence)).toEqual(Object.values(site.demo.sentences));
    for (const { expenses } of answers) for (const expense of expenses) expect(suggestedExpenseSchema.parse(expense)).toEqual(expense);
  });

  it('shows the right totals', () => {
    const { two, times, fuel, friday, euro } = site.demo.sentences;
    expect([two, times, fuel, friday, euro].map((sentence) => shown(sentence).total)).toEqual(['7,00 KM', '12,00 KM', '60,00 KM', '20,00 KM', '23,47 KM']);
  });

  it('uses the right days', () => {
    expect(answer(site.demo.sentences.two)[0]?.date).toBe('2026-12-26');
    const friday = answer(site.demo.sentences.friday)[0]?.date ?? '';
    expect(friday).toBe('2026-12-25');
    expect(new Date(`${friday}T00:00:00Z`).getUTCDay()).toBe(5);
  });

  it('leaves a missing amount empty and asks for it', () => {
    const cinema = answer(site.demo.sentences.missing)[1];
    if (!cinema) throw new Error('No cinema');
    const { draft, problems } = draftOfSuggestion(cinema);
    expect(draft.amount).toBe('');
    expect(problems.amount).toBeTruthy();
    expect(shown(site.demo.sentences.missing)).toMatchObject({ total: '2,00 KM', complete: false });
  });
});

describe('the spaces of the demo', () => {
  it('each have their own expenses, and only groups show who added them', () => {
    expect(demoSpaces.flatMap(({ id }) => inSpace(demoExpenses, id))).toHaveLength(demoExpenses.length);
    // Your own are always yours, and in the group you can't change what your partner added.
    expect(demoExpenses.every(({ spaceId, createdBy, canEdit }) => createdBy?.isMe === canEdit && (canEdit || spaceId === 'dvoje'))).toBe(true);
    expect(new Set(demoExpenses.map(({ id }) => id)).size).toBe(demoExpenses.length);
  });
});

describe('the list of the demo', () => {
  it('converts euros when an expense is added', () => {
    const lunch = answer(site.demo.sentences.euro)[0];
    if (!lunch) throw new Error('No lunch');
    const { input } = readDraft(draftOfSuggestion(lunch).draft);
    if (!input) throw new Error('Not valid');
    expect(toDemoExpense(input, 'x').amount).toBe(2347);
  });

  it('changes and deletes only the one that was opened', () => {
    const [first, second] = decemberExpenses;
    if (!first || !second) throw new Error('No data');
    expect(replace(decemberExpenses, { ...second, amount: 1 })[1]?.amount).toBe(1);
    expect(without(decemberExpenses, second.id).map(({ id }) => id)).toEqual(decemberExpenses.map(({ id }) => id).filter((id) => id !== second.id));
  });

  it('shows the same totals on Troškovi and on the page of each category, in both spaces and every month', () => {
    for (const { id } of demoSpaces) {
      const list = inSpace(demoExpenses, id);
      for (const month of ['2026-07', '2026-08', '2026-09', '2026-10', '2026-11', '2026-12']) {
        const { selected } = summaryOf(list, id, month);
        expect(selected.total).toBe(sum(inMonth(list, month)));
        for (const { category, amount, count, before } of selected.categories) {
          const page = categoryOf(list, category, month);
          expect([page.total, page.expenses.length, page.before?.amount ?? null]).toEqual([amount, count, before]);
          expect(sum(page.expenses)).toBe(amount);
        }
      }
    }
  });
});

it('keeps the budget and the goal of each space, also when it is empty', () => {
  const { budget } = summaryOf(demoExpenses.filter(({ spaceId }) => spaceId === 'privatno'), 'dvoje');
  expect(budget).toMatchObject({ amount: summaryOf(demoExpenses, 'dvoje').budget!.amount, goal: demoGoals.dvoje, spent: 0 });
});

describe('invented numbers', () => {
  it('add up the same by category and by day', () => {
    const total = sum(decemberExpenses);
    expect(formatKm(total)).toBe('2.697,96 KM');
    expect(sum(totalsByCategory(decemberExpenses))).toBe(total);
    expect(totalsByDay(decemberExpenses).reduce((all, day) => all + day, 0)).toBe(total);
  });

  it('divides what is left before today by the days with today', () => {
    // 3000,00 budget - 150,00 goal - 2666,96 spent before today = 183,04, over 5 days = 36,608
    expect(formatKm(perDay(decemberExpenses))).toBe('36,60 KM');
  });

  it('has the right word after each number', () => {
    expect([1, 2, 5, 11, 12, 21, 22, 39].map(expenseCount)).toEqual(['1 trošak', '2 troška', '5 troškova', '11 troškova', '12 troškova', '21 trošak', '22 troška', '39 troškova']);
  });
});
