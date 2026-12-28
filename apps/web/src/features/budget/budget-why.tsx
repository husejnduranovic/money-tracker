'use client';

import type { Budget } from '@money-tracker/shared';
import { WordsDetails } from '@/features/details/contents';
import { DetailsSlot, Opens, OpensMark } from '@/features/details/details';
import { cn } from '@/lib/utils';
import { bs, budgetReasons, budgetSentence } from '@/text/bs';

/** What opens from a sentence about the budget: how it was counted, with the real numbers. */
export function BudgetWhy({ budget }: { budget: Budget }) {
  const amount = budget.state.kind === 'left' ? budget.state.today : undefined;
  return <WordsDetails title={amount === undefined ? bs.budget.title : bs.budget.leftToday} amount={amount} words={budgetReasons(budget)} />;
}

/** "Danas možeš potrošiti još 49,00 KM." Tap it to see why. */
export function BudgetSentence({ id, budget, today, className }: { id: string; budget: Budget; today: string; className?: string }) {
  const sentence = budgetSentence(budget, today);
  return (
    <div>
      <div className={cn('can-open flex items-center justify-between gap-2', className)}>
        <p className="min-w-0 text-pretty">{sentence}</p>
        <OpensMark />
        <Opens id={id} label={bs.details.why(sentence)} />
      </div>
      <DetailsSlot className="inset mt-3 rounded-[1.25rem] p-4 pt-2.5">{(open) => open === id && <BudgetWhy budget={budget} />}</DetailsSlot>
    </div>
  );
}
