import { applyChoices, formatKm, planFor, type ReadySavings } from '@money-tracker/shared';
import { describe, expect, it } from 'vitest';
import { bs } from '@/text/bs';
import { demoExpenses, demoGoals, demoSpaces, inSpace, savingsOf } from './data';
import { exampleAdvice } from './example-advice';

const text = bs.savings.example;

describe('the example explanation in the demo', () => {
  it.each(demoSpaces.map(({ id }) => id))('uses the amounts of the plan on the page, in %s', (space) => {
    const goal = demoGoals[space]!;
    const { cuts } = savingsOf(inSpace(demoExpenses, space), goal).facts as ReadySavings;
    const plan = applyChoices(cuts, planFor(cuts, goal));
    const { intro, steps, closing } = exampleAdvice(plan.cuts, plan.total, goal);
    expect([intro, closing]).toEqual([text.reached(formatKm(goal)), text.closing]);
    expect(steps.length).toBeGreaterThanOrEqual(2);
    for (const { id, text: words } of steps) expect(words).toContain(formatKm(plan.cuts.find(({ cut }) => cut.id === id)!.saving));
  });

  it('says so when the plan is under the goal, or empty', () => {
    const { cuts } = savingsOf(inSpace(demoExpenses, 'privatno'), 1).facts as ReadySavings;
    const small = applyChoices(cuts, [{ id: cuts[0]!.id, less: 1 }]);
    expect(exampleAdvice(small.cuts, small.total, 100_000).intro).toBe(text.missing(formatKm(small.total), '1.000,00 KM'));
    expect(exampleAdvice(applyChoices(cuts, []).cuts, 0, 100_000)).toEqual({ intro: text.empty, steps: [], closing: '' });
  });
});
