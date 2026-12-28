'use client';

import { formatKm } from '@money-tracker/shared';
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { BigAmount, Km } from '@/components/app/amount';
import { OpensMark, OpensPage } from '@/features/details/details';
import { bs } from '@/text/bs';

/** Counts up to the new total in less than a second. Without movement the number is simply there. */
function useCountUp(from: number, to: number): number {
  const [shown, setShown] = useState(from);
  useEffect(() => {
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const start = performance.now() + 350;
    let frame = requestAnimationFrame(function step(now) {
      const part = still ? 1 : Math.min(1, Math.max(0, (now - start) / 700));
      setShown(Math.round(to - (to - from) * (1 - part) ** 3));
      if (part < 1) frame = requestAnimationFrame(step);
    });
    return () => cancelAnimationFrame(frame);
  }, [from, to]);
  return shown;
}

function MonthTotal({ from, to }: { from: number; to: number }) {
  const shown = useCountUp(from, to);
  return (
    <>
      <span className="sr-only">{formatKm(to)}</span>
      <span aria-hidden className="block">
        <BigAmount amount={shown} fit={56} className="leading-none" />
      </span>
    </>
  );
}

/** The calm message after saving: a tick, and how much was spent this month with it. */
export function SavedCard({
  items,
  total,
  space,
  month,
  monthHref,
  today,
  budget,
  children,
}: {
  items: string;
  total: string;
  space: string;
  /** Empty while it loads. "failed" hides it: the expense is saved anyway. */
  month?: { from: number; to: number } | 'failed';
  /** The expenses of this month. */
  monthHref?: string;
  /** Today beside a usual day. */
  today?: ReactNode;
  /** What is left of the budget after this. */
  budget?: ReactNode;
  children?: ReactNode;
}) {
  const ref = useRef<HTMLDivElement>(null);
  useEffect(() => ref.current?.focus({ preventScroll: true }), []); // the pressed button is gone
  return (
    <div ref={ref} tabIndex={-1} role="status" className="appear main-card pastel @container flex flex-col bg-pastel-green p-6 outline-none">
      <svg viewBox="0 0 48 48" className="settle size-14" fill="none" aria-hidden>
        <circle cx="24" cy="24" r="24" fill="var(--foreground)" />
        <path className="draw" pathLength={1} d="M15 24.8l6.2 6.2L33.4 18" stroke="var(--pastel-green)" strokeWidth="3.6" strokeLinecap="round" strokeLinejoin="round" />
      </svg>
      <p className="pt-4 text-[1.0625rem] leading-6 wrap-anywhere">
        <span className="font-medium">{bs.add.savedTitle}</span> {items}, <Km text={total} />
      </p>
      {month === 'failed' && space && <p className="pt-1 text-[0.9375rem] leading-6 text-muted-foreground wrap-anywhere">{bs.add.savedIn(space)}</p>}
      {month !== 'failed' && (
        <div className="can-open @container -mx-3 mt-3 min-h-[5.75rem] rounded-2xl px-3 py-2">
          <p className="pb-1.5 text-[0.9375rem] leading-5 text-muted-foreground wrap-anywhere">{bs.add.monthNow(space)}</p>
          {month ? <div className="flex items-center gap-2"><div className="min-w-0"><MonthTotal {...month} /></div>{monthHref && <OpensMark show className="size-6" />}</div> : <span className="pulse block h-12 w-48 rounded-xl bg-muted" />}
          {month && monthHref && <OpensPage href={monthHref} label={`${bs.add.monthNow(space)}: ${formatKm(month.to)}. ${bs.home.allLabel}`} />}
        </div>
      )}
      {today && <div className="fade-in mt-3">{today}</div>}
      {budget && <div className="fade-in mt-4 text-[1.0625rem] leading-6 font-semibold">{budget}</div>}
      {children && <div className="grid gap-2 pt-6 sm:grid-cols-2">{children}</div>}
    </div>
  );
}
