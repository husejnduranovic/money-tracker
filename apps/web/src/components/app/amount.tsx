import { formatKm } from '@money-tracker/shared';
import { cn } from '@/lib/utils';

/**
 * "225" large and ",70 KM" small. The size of the text comes from className. With "fit", which is the largest
 * size in pixels, a long amount gets smaller until it fits into the nearest parent with the class @container:
 * a digit is about 0.6 em wide, and ",70 KM" is half as large but never under 13 px (about 48 px wide).
 */
export function BigAmount({ amount, fit, className }: { amount: number; fit?: number; className?: string }) {
  const [whole = '', rest] = formatKm(amount).split(',');
  return (
    <p
      className={cn('text-[44px] leading-[1.05] font-semibold tracking-[-0.03em] whitespace-nowrap tabular-nums', className)}
      style={fit ? { fontSize: `min(${fit}px, ${(100 / (0.62 * whole.length + 1.9)).toFixed(2)}cqi, (100cqi - 48px) / ${(0.62 * whole.length).toFixed(2)})` } : undefined}
    >
      {whole}
      <span className="ml-[0.05em] text-[max(0.5em,13px)] tracking-[-0.01em]">,{rest}</span>
    </p>
  );
}

export const percentOf = (amount: number, total: number) => (total === 0 ? '0 %' : `${Math.round((100 * amount) / total)} %`);
