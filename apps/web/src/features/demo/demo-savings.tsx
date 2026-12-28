'use client';

import { SavingsView } from '@/features/savings/savings-view';
import { bs } from '@/text/bs';
import { demoSpaces, savingsOf, TODAY } from './data';
import { DemoFrame } from './demo-frame';
import { useDemo } from './demo-provider';

/** The same page and the same calculation as in the real app. Nothing is sent from the demo, so the advice comes from our own code. */
export function DemoSavings() {
  const { expenses, spaceId, goals, setGoal } = useDemo();
  return (
    <DemoFrame current="savings" title={bs.savings.title}>
      <SavingsView key={spaceId} isExample savings={savingsOf(expenses, goals[spaceId])} spaceName={demoSpaces.find(({ id }) => id === spaceId)!.name} today={TODAY} storageKey={null} onGoal={async (amount) => setGoal(amount)} />
    </DemoFrame>
  );
}
