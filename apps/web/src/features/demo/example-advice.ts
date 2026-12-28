import { formatKm, type Advice, type PlannedCut } from '@money-tracker/shared';
import { bs, timesCount } from '@/text/bs';

const text = bs.savings.example;

/**
 * What "Objasni mi plan" gives in the real app, as an example for the demo. The sentences are ready, only the amounts
 * come from the plan on the page, so they change together with it. Nothing is sent anywhere.
 */
export function exampleAdvice(cuts: readonly PlannedCut[], total: number, goal: number): Pick<Advice, 'intro' | 'steps' | 'closing'> {
  const chosen = cuts.filter(({ saving }) => saving > 0).toSorted((a, b) => b.saving - a.saving);
  if (chosen.length === 0) return { intro: text.empty, steps: [], closing: '' };
  return {
    intro: total >= goal ? text.reached(formatKm(goal)) : text.missing(formatKm(total), formatKm(goal)),
    // One of each kind first, so that the example doesn't say the same sentence three times.
    steps: chosen
      .toSorted((a, b) => Number(isRepeated(chosen, a)) - Number(isRepeated(chosen, b)))
      .slice(0, 3)
      .map((one) => ({ id: one.cut.id, text: sentence(one) })),
    closing: text.closing,
  };
}

const isRepeated = (list: readonly PlannedCut[], one: PlannedCut) => list.find(({ cut }) => cut.kind === one.cut.kind) !== one;

function sentence({ cut, less, saving }: PlannedCut): string {
  const amount = formatKm(saving);
  if (cut.kind === 'category') return text.category(formatKm(cut.amount), formatKm(cut.usual!), amount);
  if (cut.kind === 'subscription') return text.subscription(amount);
  const now = timesCount(cut.times!);
  return less === cut.times ? text.habitGone(now, amount) : text.habit(now, timesCount(cut.times! - less), amount);
}
