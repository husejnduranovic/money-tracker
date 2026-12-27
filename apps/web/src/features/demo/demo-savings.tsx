'use client';

import { bs } from '@/text/bs';
import { SavingsView } from '@/features/savings/savings-view';
import { demoSpaces, savingsOf, TODAY } from './data';
import { DemoFrame } from './demo-frame';
import { useDemo } from './demo-provider';

/** The same page and the same calculation as in the real app. Nothing is sent to Claude from the demo. */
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
        explain={() => <p className="inset rounded-[1.25rem] px-4 py-3.5 text-[0.9375rem] leading-6 text-pretty text-muted-foreground">{bs.savings.demoExplain}</p>}
      />
    </DemoFrame>
  );
}
