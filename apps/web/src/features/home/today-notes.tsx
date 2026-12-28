import type { Summary } from '@money-tracker/shared';
import { CalendarDays, Sun } from 'lucide-react';
import { Opens, OpensMark, useDetails } from '@/features/details/details';
import { cn } from '@/lib/utils';
import { bs, busySentence, todaySentence, unbroken } from '@/text/bs';

type Figures = Pick<Summary, 'comparedToday' | 'busyToday' | 'budget'>;

/** "Danas je potrošeno 23 KM, 9 KM više nego obično." Says what is left out, so nobody looks for the rent in it. */
export function TodaySentence({ compared, className }: { compared: NonNullable<Figures['comparedToday']>; className?: string }) {
  return (
    <div className={className}>
      <p className="text-[1.0625rem] leading-6 font-medium text-pretty">{unbroken(todaySentence(compared))}</p>
      <p className="pt-0.5 text-[0.875rem] leading-5 text-muted-foreground">{bs.home.comparedNote}</p>
    </div>
  );
}

/** One or two calm sentences about today on Početna. Without anything worth saying there is no card. */
export function TodayNotes({ summary, today }: { summary?: Figures; today: string }) {
  const canOpen = useDetails() !== null;
  const compared = summary?.comparedToday;
  const busy = summary?.busyToday && busySentence(summary.busyToday, summary.budget);
  if (!compared && !busy) return null;
  const icon = 'mt-0.5 size-5 shrink-0 text-muted-foreground';
  return (
    <div className="layer mt-4 flex flex-col gap-1 rounded-[1.5rem] px-4 py-3">
      {compared && (
        <div className={cn('-mx-2 flex items-start gap-3 rounded-2xl px-2 py-1.5', canOpen && 'can-open')}>
          <Sun className={icon} aria-hidden />
          <TodaySentence compared={compared} className="min-w-0 flex-1" />
          {canOpen && <OpensMark className="-mr-1" />}
          {canOpen && <Opens id={`danas-${today}`} label={todaySentence(compared)} />}
        </div>
      )}
      {busy && (
        <p className="flex items-start gap-3 py-1.5 text-[1.0625rem] leading-6 text-pretty">
          <CalendarDays className={icon} aria-hidden /> {unbroken(busy)}
        </p>
      )}
    </div>
  );
}
