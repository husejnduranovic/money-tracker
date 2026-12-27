import { formatKm } from '@money-tracker/shared';
import { cn } from '@/lib/utils';
import { bs, site } from '@/text/bs';

const short = (amount: number) => formatKm(amount).replace(/,\d\d KM$/, '');

/** One column per month. The last one, the current month, is the bright one. */
export function MonthBars({ months, className }: { months: { month: number; amount: number }[]; className?: string }) {
  const largest = Math.max(...months.map(({ amount }) => amount));
  return (
    <div role="img" aria-label={`${site.app.monthsLabel}: ${months.map(({ month, amount }) => `${bs.months[month]} ${formatKm(amount)}`).join(', ')}`}>
      <div className={cn('grow flex h-44 items-end justify-between gap-2 border-b', className)}>
        {months.map(({ month, amount }, index) => (
          <div key={month} className="flex h-full flex-1 flex-col items-center justify-end gap-1.5">
            <span className={cn('text-[11px] tabular-nums sm:text-xs', index === months.length - 1 ? 'font-medium text-foreground' : 'text-muted-foreground')}>{short(amount)}</span>
            <span
              className={cn('w-full max-w-9 rounded-t-md', index === months.length - 1 ? 'bg-mint' : 'bg-forest')}
              style={{ height: `${(amount * 78) / largest}%` }}
            />
          </div>
        ))}
      </div>
      <div className="flex justify-between gap-2 pt-2 text-[11px] text-muted-foreground sm:text-xs">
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
                    {index + 1}.12. <span className="font-medium">{formatKm(amount)}</span>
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

/** The total growing through the month, with the last day marked. Stretches to the width of its card. */
export function SpendingLine({ days, daysInMonth, className }: { days: number[]; daysInMonth: number; className?: string }) {
  const W = 600;
  const H = 180;
  const totals = days.map((_, index) => days.slice(0, index + 1).reduce((sum, one) => sum + one, 0));
  const last = totals.at(-1) ?? 0;
  const x = (index: number) => (index * W) / (daysInMonth - 1);
  const y = (amount: number) => H - 4 - (amount * (H - 34)) / Math.max(1, last);
  const points = totals.map((amount, index) => `${x(index).toFixed(1)},${y(amount).toFixed(1)}`);
  const end = { left: `${(x(totals.length - 1) * 100) / W}%`, top: `${(y(last) * 100) / H}%` };
  return (
    <div role="img" aria-label={`${site.app.lineLabel}: ${formatKm(last)}`} className={cn('relative h-44 border-b', className)}>
      <svg viewBox={`0 0 ${W} ${H}`} preserveAspectRatio="none" className="absolute inset-0 size-full" fill="none">
        <defs>
          <linearGradient id="line-wash" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0" stopColor="var(--mint)" stopOpacity="0.28" />
            <stop offset="1" stopColor="var(--mint)" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((part) => (
          <path key={part} d={`M0 ${H * part}H${W}`} stroke="var(--border)" vectorEffect="non-scaling-stroke" />
        ))}
        <path d={`M0,${H} L${points.join(' L')} L${x(totals.length - 1)},${H} Z`} fill="url(#line-wash)" />
        <path d={`M${points.join(' L')}`} stroke="var(--mint)" strokeWidth="2" strokeLinejoin="round" strokeLinecap="round" vectorEffect="non-scaling-stroke" />
      </svg>
      <span className="absolute size-3 -translate-1/2 rounded-full bg-pale ring-2 ring-ink" style={end} />
      <span className="absolute -translate-x-full -translate-y-[calc(100%+10px)] rounded-lg bg-muted px-2.5 py-1 text-[13px] font-medium whitespace-nowrap tabular-nums" style={end}>
        {formatKm(last)}
      </span>
    </div>
  );
}
