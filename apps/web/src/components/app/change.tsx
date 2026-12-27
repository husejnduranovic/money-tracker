import { formatKm } from '@money-tracker/shared';
import { ArrowDown, ArrowUp, Equal } from 'lucide-react';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';

/** How much more or less than last month. The arrow and the hidden word say it, never only a colour. */
export function Change({ now, before, className }: { now: number; before: number; className?: string }) {
  const difference = now - before;
  const Icon = difference > 0 ? ArrowUp : difference < 0 ? ArrowDown : Equal;
  return (
    <span className={cn('inline-flex items-center gap-1 text-[0.875rem] leading-5 whitespace-nowrap tabular-nums', difference > 0 ? 'text-up' : difference < 0 ? 'text-down' : 'text-muted-foreground', className)}>
      <Icon className="size-3.5" strokeWidth={2.6} aria-hidden />
      {difference === 0 ? bs.expenses.changeSame : formatKm(Math.abs(difference))}
      {difference !== 0 && <span className="sr-only"> {difference > 0 ? bs.expenses.changeUp : bs.expenses.changeDown}</span>}
    </span>
  );
}
