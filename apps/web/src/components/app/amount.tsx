import { formatKm } from '@money-tracker/shared';
import { cn } from '@/lib/utils';

/** "225" large and ",70 KM" small. The size of the text comes from className. */
export function BigAmount({ amount, className }: { amount: number; className?: string }) {
  const [whole, rest] = formatKm(amount).split(',');
  return (
    <p className={cn('text-[44px] leading-[1.05] font-semibold tracking-[-0.03em] whitespace-nowrap', className)}>
      {whole}
      <span className="ml-[0.05em] text-[0.5em] tracking-[-0.01em]">,{rest}</span>
    </p>
  );
}

export const percentOf = (amount: number, total: number) => (total === 0 ? '0 %' : `${Math.round((100 * amount) / total)} %`);
