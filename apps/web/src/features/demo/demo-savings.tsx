'use client';

import { bs } from '@/text/bs';
import { AdviceCard, SavingsView } from '@/features/savings/savings-view';
import { demoSpaces, savingsOf, TODAY } from './data';
import { DemoFrame } from './demo-frame';
import { useDemo } from './demo-provider';
import { exampleAdvice } from './example-advice';

/** The same page and the same calculation as in the real app. Nothing is sent from the demo, so the explanation is an example. */
export function DemoSavings() {
  const { expenses, spaceId, goals, setGoal } = useDemo();
  const goal = goals[spaceId];
  return (
    <DemoFrame current="savings" title={bs.savings.title}>
      <SavingsView
        key={`${spaceId} ${goal}`}
        savings={savingsOf(expenses, goal)}
        spaceName={demoSpaces.find(({ id }) => id === spaceId)!.name}
        today={TODAY}
        onGoal={async (amount) => setGoal(amount)}
        explain={(plan) => (
          <>
            <p className="max-w-[68ch] px-1 pb-3 text-[1rem] leading-6 text-pretty">{bs.savings.demoExplain}</p>
            <AdviceCard isExample plan={plan} advice={exampleAdvice(plan.cuts, plan.total, goal!)} />
          </>
        )}
      />
    </DemoFrame>
  );
}
