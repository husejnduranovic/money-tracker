'use client';

import { formatKm } from '@money-tracker/shared';
import { useEffect, useState, useSyncExternalStore } from 'react';
import { BigAmount } from './amount';

const TIME = 650; // ms
const isStill = () => typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const never = () => () => undefined;

/** From 0 to 1 once, when the number appears. A page that came finished from the server never goes back to a smaller number. */
function useAppearing(): number {
  const isFromServer = useSyncExternalStore(never, () => false, () => true);
  const [part, setPart] = useState(() => (isFromServer || isStill() ? 1 : 0));
  useEffect(() => {
    if (part === 1) return;
    const start = performance.now();
    let frame = requestAnimationFrame(function step(now) {
      const done = Math.min(1, Math.max(0, (now - start) / TIME));
      setPart(done);
      if (done < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
    // Only once: a later change of the amount is simply there.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);
  return part;
}

/**
 * The most important number of a page counts up to its value once, when it appears. It keeps the place of the final
 * amount from the start, so nothing around it moves, and a screen reader only gets the final one.
 */
export function CountingAmount({ amount, fit, className }: { amount: number; fit: number; className?: string }) {
  const part = useAppearing();
  if (part === 1) return <BigAmount amount={amount} fit={fit} className={className} />;
  return (
    <div className="grid min-w-0 *:col-start-1 *:row-start-1">
      <span className="sr-only">{formatKm(amount)}</span>
      <div aria-hidden className="invisible">
        <BigAmount amount={amount} fit={fit} className={className} />
      </div>
      <div aria-hidden>
        <BigAmount amount={Math.round(amount * (1 - 0.4 * (1 - part) ** 3))} fit={fit} className={className} />
      </div>
    </div>
  );
}
