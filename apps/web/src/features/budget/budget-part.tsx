import { formatKm, type Budget } from '@money-tracker/shared';
import { Pencil } from 'lucide-react';
import { Km } from '@/components/app/amount';
import { budgetSentence, bs } from '@/text/bs';

/** On the card of a space: how much can still be spent today, and how much of the budget is left. */
export function BudgetPart({ budget, today, onEdit }: { budget: Budget; today: string; /** Only for the owner. */ onEdit?: () => void }) {
  const { amount, spent, goal } = budget;
  return (
    <div className="inset mt-4 rounded-[1.25rem] px-4 py-3.5">
      <div className="flex items-start justify-between gap-2">
        <p className="min-w-0 text-[1.0625rem] leading-6 font-semibold text-pretty">{budgetSentence(budget, today)}</p>
        {onEdit && (
          <button type="button" aria-label={bs.budget.change} onClick={onEdit} className="press -my-2.5 -mr-2.5 grid size-control shrink-0 place-items-center rounded-full outline-none hover:bg-muted focus-visible:ring-3 focus-visible:ring-ring">
            <Pencil className="size-[18px]" aria-hidden />
          </button>
        )}
      </div>
      <div aria-hidden className="mt-3 h-2.5 rounded-full bg-(--track) sunken">
        <div className="cord h-full min-w-2.5 rounded-full [--cord:var(--fill)]" style={{ width: `${Math.min(100, (spent * 100) / amount)}%` }} />
      </div>
      {spent <= amount && (
        <p className="flex flex-wrap gap-x-1.5 pt-2 text-[0.9375rem] leading-5 text-muted-foreground">
          {bs.budget.remaining} <Km amount={amount - spent} className="font-semibold text-foreground" /> {bs.budget.of} <Km amount={amount} />
          {goal > 0 && amount - spent > goal && <span className="w-full">{bs.budget.withGoal(formatKm(goal))}</span>}
        </p>
      )}
    </div>
  );
}
