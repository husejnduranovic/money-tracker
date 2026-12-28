'use client';

import { applyChoices, planFor, type Choice, type Savings } from '@money-tracker/shared';
import { useState } from 'react';

/** The plan on the screen: the suggestions of the app, with what the person changed. Nothing here is sent or saved. */
export function usePlan({ goal, facts, advice }: Savings) {
  const [changed, setChanged] = useState<Record<string, number>>({});
  const cuts = facts.status === 'ready' ? facts.cuts : [];
  // Someone who already has an explanation sees again the plan that was explained.
  const start = advice && advice.goal === goal ? advice.choices : planFor(cuts, goal);
  const wanted = new Map([...start.map(({ id, less }) => [id, less] as const), ...Object.entries(changed)]);
  const plan = applyChoices(cuts, [...wanted].map(([id, less]) => ({ id, less })));
  const choices: Choice[] = plan.cuts.filter(({ saving }) => saving > 0).map(({ cut, less }) => ({ id: cut.id, less }));
  const isExplained = advice !== null && advice.goal === goal && JSON.stringify(advice.choices.map(({ id, less }) => [id, less])) === JSON.stringify(choices.map(({ id, less }) => [id, less]));
  return {
    ...plan,
    choices,
    /** The written explanation stands only next to exactly the plan it was written for. */
    isExplained,
    isChanged: Object.keys(changed).length > 0,
    change: (id: string, less: number) => setChanged((old) => ({ ...old, [id]: less })),
    reset: () => setChanged({}),
  };
}
export type Plan = ReturnType<typeof usePlan>;
