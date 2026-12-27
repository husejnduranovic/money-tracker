'use client';

import type { Category, SpaceSummary } from '@money-tracker/shared';
import { LockKeyhole, Users } from 'lucide-react';
import { useRef, type PointerEvent, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';
import { BigAmount, percentOf } from './amount';
import { CategoryIcon } from './category-icon';
import { CategoryRing } from './rings';

export interface CardSpace {
  id: string;
  type: SpaceSummary['type'];
  name: string;
}

/** A space keeps its colour, whichever card is in front. */
const TONES = ['bg-pastel-mint', 'bg-pastel-teal', 'bg-pastel-sand', 'bg-pastel-green'];
const toneOf = (index: number) => TONES[index % TONES.length]!;

const SWIPE = 56; // pixels

/**
 * One card per space, stacked. The next spaces look out from behind the front one, with their names. Tap one, or
 * swipe the front card. For the keyboard, and for more than three spaces, the list in the header does the same.
 */
export function SpaceCards({
  spaces,
  currentId,
  onChange,
  peeks = {},
  children,
}: {
  spaces: CardSpace[];
  currentId: string;
  onChange?: (id: string) => void;
  /** What stands on the right of a card behind, by the id of its space, for example the total. */
  peeks?: Record<string, ReactNode>;
  /** The content of the front card. Not a function, so that pages from the server can use this too. */
  children: ReactNode;
}) {
  const cardRef = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; y: number } | null>(null);
  const index = Math.max(0, spaces.findIndex(({ id }) => id === currentId));
  const current = spaces[index]!;
  const at = (offset: number) => (index + offset + spaces.length) % spaces.length;
  const behind = spaces.length > 2 ? [at(2), at(1)] : spaces.length > 1 ? [at(1)] : [];
  const canSwipe = spaces.length > 1 && onChange !== undefined;

  const move = (distance: number, moving: boolean) => {
    const card = cardRef.current;
    if (!card) return;
    card.style.transition = moving ? 'none' : '';
    card.style.transform = distance === 0 ? '' : `translateX(${distance}px)`;
  };

  function end(event: PointerEvent, cancelled: boolean) {
    if (!start.current) return;
    const distance = event.clientX - start.current.x;
    start.current = null;
    move(0, false);
    if (!cancelled && Math.abs(distance) >= SWIPE) onChange?.(spaces[at(distance < 0 ? 1 : -1)]!.id);
  }

  return (
    <div>
      {behind.map((one, position) => {
        const space = spaces[one]!;
        const nearest = position === behind.length - 1;
        return (
          <button
            key={space.id}
            type="button"
            tabIndex={-1} // the list in the header is for the keyboard
            aria-hidden
            onClick={() => onChange?.(space.id)}
            className={cn('pastel relative -mb-8 flex cursor-pointer flex-wrap items-start justify-between gap-x-3 px-5 pt-3 pb-11 text-left text-[0.9375rem] leading-6 font-medium outline-none', toneOf(one), nearest ? 'mx-3 w-[calc(100%-1.5rem)]' : 'mx-6 w-[calc(100%-3rem)]')}
          >
            {/* The cards behind are a little darker, so that the front one stands out. */}
            <span className={cn('absolute inset-0 rounded-[1.75rem] bg-ink', nearest ? 'opacity-10' : 'opacity-22')} />
            <span className="relative min-w-0 flex-[1_1_5rem] truncate">{space.name}</span>
            <span className="relative ml-auto max-w-full shrink-0 text-right">{peeks[space.id]}</span>
          </button>
        );
      })}
      <div
        ref={cardRef}
        className={cn('relative transition-transform duration-200 motion-reduce:transition-none', canSwipe && 'touch-pan-y select-none')}
        onPointerDown={(event) => {
          if (!canSwipe || !event.isPrimary || event.button !== 0) return;
          start.current = { x: event.clientX, y: event.clientY };
        }}
        onPointerMove={(event) => {
          if (!start.current || event.buttons === 0) return;
          const distance = event.clientX - start.current.x;
          if (Math.abs(distance) > 8 && !event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
          move(distance, true);
        }}
        onPointerUp={(event) => end(event, false)}
        onPointerCancel={(event) => end(event, true)}
      >
        <section key={current.id} aria-label={current.name} className={cn('come-forward pastel relative shadow-front', toneOf(index))}>
          {children}
        </section>
      </div>
    </div>
  );
}

/** The front card: the name, how much was spent this month, and a small ring of categories. Empty "spent" is still loading. */
export function SpaceCard({ space, month, spent, categories, children }: { space: CardSpace; month: string; spent?: number; categories: { category: Category; amount: number }[]; children?: ReactNode }) {
  const Icon = space.type === 'private' ? LockKeyhole : Users;
  const largest = categories[0];
  return (
    <div className="@container p-5 @sm:p-6">
      <div className="flex min-h-[5.5rem] items-start justify-between gap-4">
        <div className="flex min-w-0 items-center gap-3">
          <span className="grid size-11 shrink-0 place-items-center rounded-full bg-ink text-(--pastel-mint)">
            <Icon className="size-5" strokeWidth={2.2} aria-hidden />
          </span>
          <div className="min-w-0">
            <h2 className="line-clamp-2 text-[1.0625rem] leading-6 font-semibold wrap-anywhere">{space.name}</h2>
            <p className="text-[0.875rem] leading-5 text-muted-foreground">{space.type === 'private' ? bs.spaces.privateHint : bs.spaces.groupHint}</p>
          </div>
        </div>
        {spent !== undefined && largest && (
          <div className="grid size-22 shrink-0 place-items-center rounded-full bg-ink @max-[17rem]:hidden">
            <CategoryRing parts={categories} label={bs.home.ringLabel(categories.map(({ category, amount }) => `${bs.categories[category]} ${percentOf(amount, spent)}`).join(', '))} size={74} stroke={26} space={12}>
              <CategoryIcon category={largest.category} tone="ink" size="sm" />
            </CategoryRing>
          </div>
        )}
      </div>
      {children || (
        <>
          <p className="pt-3 text-[0.9375rem] leading-5 text-muted-foreground">{bs.home.spentIn(month)}</p>
          {spent === undefined ? <span className="pulse mt-2 block h-12 w-52 max-w-full rounded-xl bg-muted" /> : <BigAmount amount={spent} fit={56} className="pt-1 leading-none" />}
          <p className="min-h-5 pt-3 text-[0.9375rem] leading-5 text-muted-foreground">
            {spent !== undefined && (largest ? bs.home.mostly(bs.categories[largest.category], percentOf(largest.amount, spent)) : bs.home.nothingYet)}
          </p>
        </>
      )}
    </div>
  );
}
