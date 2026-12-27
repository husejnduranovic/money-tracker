import { formatDate, formatKm } from '@money-tracker/shared';
import { cn } from '@/lib/utils';
import { bs, site } from '@/text/bs';

const short = (amount: number) => formatKm(amount).replace(/,\d\d KM$/, '');

/** One column per month. The last one, the current month, is the bright one. */
export function MonthBars({ months, className }: { months: { month: number; amount: number }[]; className?: string }) {
  const largest = Math.max(...months.map(({ amount }) => amount));
  return (
    <div role="img" aria-label={`${site.app.monthsLabel}: ${months.map(({ month, amount }) => `${bs.months[month]} ${formatKm(amount)}`).join(', ')}`}>
      <div className={cn('bars-rise flex h-44 items-end justify-between gap-2 border-b', className)}>
        {months.map(({ month, amount }, index) => (
          <div key={month} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className={cn('text-[0.6875rem] tabular-nums sm:text-xs', index === months.length - 1 ? 'font-medium text-foreground' : 'text-muted-foreground')}>{short(amount)}</span>
            <span
              className={cn('w-full max-w-9 rounded-t-md', index === months.length - 1 ? 'bg-mint' : 'bg-forest')}
              style={{ height: `${(amount * 78) / largest}%` }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between gap-2 pt-2 text-[0.6875rem] text-muted-foreground sm:text-xs">
        {months.map(({ month }) => (
          <span key={month} className="flex-1 text-center">
            {bs.months[month]?.slice(0, 3)}
          </span>
        ))}
      </div>
    </div>
  );
}

/** One thin column per day of the month. Pointing at a day shows its amount. */
export function DayBars({ days, daysInMonth, label, className }: { days: number[]; daysInMonth: number; label: string; className?: string }) {
  const largest = Math.max(1, ...days);
  return (
    <div className="flex flex-1 flex-col">
      <div role="img" aria-label={label} className={cn('flex h-40 flex-1 items-end border-b', className)}>
        {Array.from({ length: daysInMonth }, (_, index) => {
          const amount = days[index] ?? 0;
          const today = index === days.length - 1;
          return (
            <div key={index} className="group relative flex h-full flex-1 items-end justify-center px-px">
              {amount > 0 && (
                <>
                  <span
                    className={cn('w-full max-w-3.5 rounded-t-[4px] transition-colors group-hover:bg-pale', today ? 'bg-mint' : 'bg-forest')}
                    style={{ height: `${Math.max(3, (amount * 82) / largest)}%` }}
                  />
                  <span
                    className={cn(
                      'pointer-events-none absolute top-0 z-10 rounded-md bg-muted px-2 py-1 text-xs whitespace-nowrap opacity-0 group-hover:opacity-100',
                      index < 4 ? 'left-0' : index > daysInMonth - 5 ? 'right-0' : 'left-1/2 -translate-x-1/2',
                    )}
                  >
                    {formatDate(`2026-12-${String(index + 1).padStart(2, '0')}`)} <span className="font-medium">{formatKm(amount)}</span>
                  </span>
                </>
              )}
            </div>
          );
        })}
      </div>
      <div className="flex pt-2 text-xs text-muted-foreground tabular-nums">
        {Array.from({ length: daysInMonth }, (_, index) => (
          <span key={index} className="flex w-0 flex-1 justify-center">
            {index === 0 || (index + 1) % 5 === 0 ? index + 1 : ''}
          </span>
        ))}
      </div>
    </div>
  );
}
