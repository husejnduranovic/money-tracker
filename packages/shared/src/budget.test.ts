import { describe, expect, it } from 'vitest';
import { budgetOf, budgetSchema } from './budget.js';

const at = (today: string, spent: number, spentToday = 0, amount = 100_000, goal = 0) => budgetOf({ amount, goal, spent, spentToday, today });

describe('the budget of a month', () => {
  it('matches an example calculated by hand', () => {
    // 1.000,00 KM, goal 100,00, and 640,00 spent before 22 December. (1000 - 100 - 640) / 10 days = 26,00 for a day.
    expect(at('2026-12-22', 64_000, 0, 100_000, 10_000)).toMatchObject({ daysLeft: 10, limit: 2600, state: { kind: 'left', today: 2600 } });
    // 7,60 spent today: 18,40 is left, and the amount of the day stays the same.
    expect(at('2026-12-22', 64_760, 760, 100_000, 10_000)).toMatchObject({ limit: 2600, state: { kind: 'left', today: 1840 } });
    // 32,50 spent today: 6,50 over. From tomorrow (1000 - 100 - 672,50) / 9 = 25,27.
    expect(at('2026-12-22', 67_250, 3250, 100_000, 10_000)).toMatchObject({ limit: 2600, state: { kind: 'over', by: 650, tomorrow: 2527 } });
  });

  it('rounds down, so that the days never add up to more than there is', () => {
    const { limit, daysLeft } = at('2026-12-29', 90_000 + 1); // 99,99 over 3 days
    expect([limit, daysLeft]).toEqual([3333, 3]);
    expect(at('2026-12-29', 90_002).limit * 3).toBeLessThanOrEqual(9998);
  });

  it('says nothing about tomorrow on the last day', () => {
    expect(at('2026-12-31', 96_000, 6000).state).toEqual({ kind: 'left', today: 4000 });
    expect(at('2026-12-31', 95_000, 8000, 100_000, 10_000).state).toEqual({ kind: 'over', by: 5000, tomorrow: null });
    expect(at('2027-02-28', 0).daysLeft).toBe(1);
  });

  it('says when only the part for the goal is left, and when nothing is', () => {
    expect(at('2026-12-20', 95_000, 0, 100_000, 10_000).state).toEqual({ kind: 'goal', left: 5000 });
    expect(at('2026-12-20', 95_000, 9000, 100_000, 10_000).state).toEqual({ kind: 'goal', left: 5000 });
    expect(at('2026-12-20', 100_000).state).toEqual({ kind: 'spent', by: 0 });
    expect(at('2026-12-20', 101_200, 1200).state).toEqual({ kind: 'spent', by: 1200 });
  });

  it('always has a valid shape, and never offers more than is left', () => {
    for (let spent = 0; spent <= 120_000; spent += 1777) {
      for (const spentToday of [0, 1, 500, 40_000]) {
        for (const goal of [0, 15_000, 100_000]) {
          for (const today of ['2026-12-01', '2026-12-15', '2026-12-31']) {
            if (spentToday > spent) continue;
            const budget = at(today, spent, spentToday, 100_000, goal);
            expect(budgetSchema.parse(budget)).toEqual(budget);
            if (budget.state.kind === 'left') expect(budget.state.today).toBeLessThanOrEqual(100_000 - goal - spent);
          }
        }
      }
    }
  });
});
