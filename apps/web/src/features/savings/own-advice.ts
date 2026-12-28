import type { PlannedCut } from '@money-tracker/shared';
import { bs, cutName, shortKm, timesCount } from '@/text/bs';

const text = bs.savings.advice;

export interface AdviceWords {
  noticed: string;
  start: string;
  why: string;
}

/**
 * "Naš savjet" without AI, from the same suggestions as below it. It is there while there is nothing written for this
 * week: without a key, over a limit, after a refused answer, and in the demo.
 */
export function ownAdvice(suggestions: readonly PlannedCut[], goal: number | null): AdviceWords | null {
  // The first one on the page. A habit or a category goes before a subscription: giving something up is not where to start.
  const first = suggestions.find(({ cut }) => cut.kind !== 'subscription') ?? suggestions[0];
  if (!first) return null;
  const { cut, less, saving } = first;
  const [name, amount, saves] = [cutName(cut), shortKm(cut.amount), shortKm(saving)];
  const why = goal !== null && saving >= goal ? text.why.reached(shortKm(goal)) : text.why[cut.kind];
  if (cut.kind === 'subscription') return { noticed: text.noticed.subscription(name, amount), start: text.start.subscription(saves), why };
  if (cut.kind === 'category') {
    return { noticed: cut.usual ? text.noticed.category(name, amount, shortKm(cut.usual)) : text.noticed.newCategory(name, amount), start: text.start.category(shortKm(cut.amount - saving), saves), why };
  }
  const then = cut.times! - less;
  return { noticed: text.noticed.habit(name, timesCount(cut.times!), amount), start: then === 0 ? text.start.habitGone(saves) : text.start.habit(timesCount(then), saves), why };
}
