import { formatKm } from '@money-tracker/shared';
import { Fragment } from 'react';
import { cn } from '@/lib/utils';

/** "1.234.567" with a possible new line after every dot, for the rare amount that is wider than its place. */
const breakable = (text: string) =>
  text.split('.').map((part, index) => (
    <Fragment key={index}>
      {index > 0 && (
        <>
          .<wbr />
        </>
      )}
      {part}
    </Fragment>
  ));

/**
 * An amount in a list, or text that ends with one. It is never cut off and never pushed out of the screen: beside
 * a name it keeps its full width, and only when it is wider than the whole row does it continue in a new line.
 * The row around it needs flex-wrap, so that the amount can move under the name.
 */
export function Km({ amount, text = formatKm(amount ?? 0), className }: { amount?: number; text?: string; className?: string }) {
  return <span className={cn('inline-block max-w-full shrink-0 tabular-nums', className)}>{breakable(text)}</span>;
}

/**
 * "225" large and ",70 KM" small. The size of the text comes from className. With "fit", which is the largest
 * size in pixels (or --big, for a larger one on a wide screen), a long amount gets smaller until it fits into the
 * nearest parent with the class @container: a digit is about 0.6 em wide, and ",70 KM" is half as large but never under
 * 13 px (about 48 px wide). All of it grows with the text size of the browser. With very large browser text it can
 * still be too wide. Then it continues in a new line.
 */
export function BigAmount({ amount, fit, className }: { amount: number; fit?: number; className?: string }) {
  const [whole = '', rest = ''] = formatKm(amount).split(',');
  return (
    <p
      className={cn('text-[2.75rem] leading-[1.05] font-bold tracking-[-0.03em] tabular-nums wrap-break-word', className)}
      style={fit ? { fontSize: `max(0.875rem, min(var(--big, ${fit / 16}rem), ${(100 / (0.62 * whole.length + 1.9)).toFixed(2)}cqi, (100cqi - 3rem) / ${(0.62 * whole.length).toFixed(2)}))` } : undefined}
    >
      {breakable(whole)}
      <span className="ml-[0.05em] text-[max(0.5em,0.8125rem)] tracking-[-0.01em]">,{rest}</span>
    </p>
  );
}

export const percentOf = (amount: number, total: number) => (total === 0 ? '0 %' : `${Math.round((100 * amount) / total)} %`);
