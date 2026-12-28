import type { ReactNode } from 'react';
import { cardLook, type CardKind } from '@/components/app/section-card';
import { cn } from '@/lib/utils';

/**
 * The layout of Početna, for the real app, the demo and the pictures of it. On a phone one column. With more room:
 * the cards on the left, the field and the tiles on the right, and two lists below. It looks at the width of its
 * own container, not of the screen, so the same layout also works inside a small picture.
 */
export function HomeView({ cards, notes, entry, tiles, details, children }: { cards: ReactNode; /** One or two sentences about today, right under the card. */ notes?: ReactNode; entry: ReactNode; tiles?: ReactNode; /** What opens from the tiles. It stands right under them, over the whole width. */ details?: ReactNode; children?: ReactNode }) {
  return (
    <div className="@container">
      <div className="grid grid-cols-1 gap-4 @2xl:grid-cols-12 @2xl:grid-rows-[auto_1fr] @2xl:gap-5">
        <div className="flex min-w-0 flex-col *:first:grow @2xl:col-span-6 @2xl:row-span-2 @5xl:col-span-5">
          {cards}
          {notes}
        </div>
        {/* The field takes all the room beside the cards. */}
        <div className="flex min-w-0 flex-col *:first:grow @2xl:col-span-6 @5xl:col-span-7">{entry}</div>
        {tiles && <div className="min-w-0 @2xl:col-span-6 @2xl:*:h-full @5xl:col-span-7">{tiles}</div>}
        {details && <div className="min-w-0 empty:hidden @2xl:col-span-12">{details}</div>}
        {children}
      </div>
    </div>
  );
}

/** A list on Početna, with its title and something on the right, such as "Vidi sve". */
export function HomeSection({ title, action, kind = 'normal', wide = false, className, children }: { title: string; action?: ReactNode; kind?: CardKind; wide?: boolean; className?: string; children: ReactNode }) {
  return (
    <section className={cn('min-w-0 rounded-[1.75rem] p-5 @2xl:p-6', cardLook[kind], wide ? '@2xl:col-span-12' : '@2xl:col-span-6', className)}>
      <div className="flex min-h-control flex-wrap items-center justify-between gap-x-3 pb-1">
        <h2 className="text-[1.1875rem] leading-6 font-semibold tracking-[-0.01em]">{title}</h2>
        {action}
      </div>
      {children}
    </section>
  );
}
