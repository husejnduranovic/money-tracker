'use client';

import { formatKm, type Category, type SpaceSummary } from '@money-tracker/shared';
import { ChevronRight, LockKeyhole, Users } from 'lucide-react';
import Link from 'next/link';
import { useLayoutEffect, useRef, type ReactNode } from 'react';
import { OpensMark, OpensPage } from '@/features/details/details';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';
import { percentOf } from './amount';
import { CategoryGlyph } from './category-icon';
import { CountingAmount } from './counting-amount';
import { CategoryRing } from './rings';

export interface CardSpace {
  id: string;
  type: SpaceSummary['type'];
  name: string;
}

/** A space keeps its colour, whichever card is in front. */
const TONES = ['bg-pastel-mint', 'bg-pastel-teal', 'bg-pastel-sand', 'bg-pastel-green'];
export const toneOf = (index: number) => TONES[index % TONES.length]!;

const SWIPE = 56; // pixels

/** Where a card lies in the stack, from the edge of the stack. */
interface Place {
  left: number;
  top: number;
  width: number;
}

const EASE = 'cubic-bezier(0.22, 0.9, 0.24, 1)';
const isStill = () => typeof window.matchMedia !== 'function' || window.matchMedia('(prefers-reduced-motion: reduce)').matches;
const placeOf = (card: HTMLElement): Place => ({ left: card.offsetLeft, top: card.offsetTop, width: card.offsetWidth });
/** Draws a card that lies in "own" as if it lay in "seen". Cards shrink towards their top left corner. */
const drawnAt = (own: Place, seen: Place) => `translate(${seen.left - own.left}px, ${seen.top - own.top}px) scale(${seen.width / own.width})`;

/**
 * One card per space, as a real stack: the next spaces lie behind the front one, smaller and darker, and look out at
 * the top with their names. Tap one, or swipe the front card, and the cards move to their new places. For the
 * keyboard, and for more than three spaces, the list in the header does the same.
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
  const stackRef = useRef<HTMLDivElement>(null);
  const start = useRef<{ x: number; pulled: number } | null>(null);
  const places = useRef(new Map<string, Place>());
  const shownId = useRef(currentId);
  /** How far the front card was swiped away, so that it comes back from there. */
  const swiped = useRef(0);
  const index = Math.max(0, spaces.findIndex(({ id }) => id === currentId));
  const current = spaces[index]!;
  const at = (offset: number) => (index + offset + spaces.length) % spaces.length;
  const behind = spaces.length > 2 ? [at(2), at(1)] : spaces.length > 1 ? [at(1)] : [];
  const canSwipe = spaces.length > 1 && onChange !== undefined;
  const cardOf = (id: string) => stackRef.current?.querySelector<HTMLElement>(`[data-card="${id}"]`) ?? null;

  // After another space came to the front, every card starts where it was and moves to its new place.
  useLayoutEffect(() => {
    const cards = [...(stackRef.current?.querySelectorAll<HTMLElement>('[data-card]') ?? [])];
    const before = places.current;
    places.current = new Map(cards.map((card) => [card.dataset.card!, placeOf(card)]));
    if (shownId.current === currentId) return;
    const sent = { id: shownId.current, away: swiped.current };
    shownId.current = currentId;
    swiped.current = 0;
    if (isStill()) return;
    for (const card of cards) {
      const id = card.dataset.card!;
      const now = places.current.get(id)!;
      const was = before.get(id);
      const isSent = id === sent.id && sent.away !== 0;
      const from = !was || isSent ? { ...now, top: now.top + 18 } : was;
      // Exactly the end, not "none": otherwise the browser jumps at the last moment.
      card.animate([{ transform: drawnAt(now, from), opacity: !was || isSent ? 0 : 1 }, { transform: drawnAt(now, now), opacity: 1 }], { duration: 460, easing: EASE });
    }
  });

  /** The front card follows the finger, and the card that would come next moves forward with it. */
  function pull(distance: number) {
    const front = cardOf(current.id);
    const next = cardOf(spaces[at(1)]!.id);
    if (!front) return;
    front.style.transform = distance === 0 ? '' : `translateX(${distance}px)`;
    front.style.transition = distance === 0 ? `transform 0.3s ${EASE}` : 'none';
    if (!next || isStill()) return;
    const [own, goal] = [placeOf(next), placeOf(front)];
    const part = Math.min(1, Math.abs(distance) / (own.width * 0.7));
    const between = (a: number, b: number) => a + (b - a) * part;
    next.style.transform = distance === 0 ? '' : drawnAt(own, { left: between(own.left, goal.left), top: between(own.top, goal.top), width: between(own.width, goal.width) });
    next.style.transition = front.style.transition;
  }

  function release() {
    for (const { id } of spaces) {
      const card = cardOf(id);
      if (card) card.style.transform = card.style.transition = '';
    }
  }

  async function end(cancelled: boolean) {
    const distance = start.current?.pulled ?? 0;
    start.current = null;
    if (distance === 0) return;
    if (cancelled || Math.abs(distance) < SWIPE) return pull(0);
    const front = cardOf(current.id);
    const chosen = spaces[at(distance < 0 ? 1 : -1)]!.id;
    if (front && !isStill()) {
      // It leaves in the direction of the finger. Then the others come forward.
      swiped.current = distance;
      const away = Math.sign(distance) * front.offsetWidth * 0.75;
      await front.animate([{ transform: `translateX(${distance}px)` }, { transform: `translateX(${away}px)`, opacity: 0 }], { duration: 130, easing: 'ease-in', fill: 'forwards' }).finished.catch(() => undefined);
      front.getAnimations().forEach((animation) => animation.cancel());
    }
    release();
    onChange?.(chosen);
  }

  return (
    <div
      ref={stackRef}
      className="relative grid grid-cols-1" // one column that never gets wider than the page, also with a long name
      style={{ gridTemplateRows: `repeat(${behind.length}, auto) 1fr` }}
    >
      {behind.map((one, position) => {
        const space = spaces[one]!;
        const nearest = position === behind.length - 1;
        return (
          // The whole card lies there, down to the end of the front one. Only its title is a row of its own.
          <div
            key={space.id}
            data-card={space.id}
            data-back={behind.length - position} // the further back, the darker
            style={{ gridRow: `${position + 1} / -1` }}
            className={cn('pastel in-stack relative col-start-1 grid origin-top-left grid-cols-1 grid-rows-subgrid', toneOf(one), nearest ? 'mx-[4%] mb-4' : 'mx-[8%] mb-8')}
          >
            <button
              type="button"
              tabIndex={-1} // the list in the header is for the keyboard
              aria-hidden
              onClick={() => onChange?.(space.id)}
              className="press-card relative flex cursor-pointer flex-wrap items-start justify-between gap-x-3 px-5 pt-3 pb-3 text-left text-[0.9375rem] leading-6 font-semibold outline-none"
            >
              <span className="min-w-0 flex-[1_1_5rem] truncate">{space.name}</span>
              <span className="ml-auto max-w-full shrink-0 text-right">{peeks[space.id]}</span>
            </button>
          </div>
        );
      })}
      <section
        key={current.id}
        data-card={current.id}
        aria-label={current.name}
        style={{ gridRow: `${behind.length + 1} / -1` }}
        className={cn('main-card pastel relative col-start-1 origin-top-left', toneOf(index), behind.length > 0 && 'in-stack', canSwipe && 'touch-pan-y select-none')}
        onPointerDown={(event) => {
          // A dialog opened from the card is its child for React, but doesn't lie on it.
          const isOnCard = event.currentTarget.contains(event.target as Node);
          if (canSwipe && isOnCard && event.isPrimary && event.button === 0) start.current = { x: event.clientX, pulled: 0 };
        }}
        onPointerMove={(event) => {
          if (!start.current || event.buttons === 0) return;
          const distance = event.clientX - start.current.x;
          if (Math.abs(distance) > 8 && !event.currentTarget.hasPointerCapture(event.pointerId)) event.currentTarget.setPointerCapture(event.pointerId);
          start.current.pulled = distance;
          pull(distance);
        }}
        onPointerUp={() => void end(false)}
        onPointerCancel={() => void end(true)}
      >
        <div className="fade-in">{children}</div>
      </section>
    </div>
  );
}

/** The front card: the name, how much was spent this month, and a small ring of categories. Empty "spent" is still loading. */
export function SpaceCard({ space, month, spent, categories, budget, groupHref, links, children }: { /** Where the total and each category lead. Without them this is only a picture. */ links?: { total: string; hrefOf: (category: Category) => string }; /** Leads from the card of a group to its members. */ groupHref?: string; /** The budget, under the numbers. */ budget?: ReactNode; space: CardSpace; month: string; spent?: number; categories: { category: Category; amount: number }[]; children?: ReactNode }) {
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
            {groupHref && (
              <Link href={groupHref} aria-label={bs.spaces.openGroupLabel(space.name)} draggable={false} className="-ml-2 flex h-control items-center gap-1 rounded-full px-2 text-[0.9375rem] font-semibold outline-none hover:underline focus-visible:ring-3 focus-visible:ring-ring">
                {bs.spaces.openGroup} <ChevronRight className="size-4" aria-hidden />
              </Link>
            )}
          </div>
        </div>
        {spent !== undefined && largest && (
          <div className="shrink-0 @max-[17rem]:hidden">
            <CategoryRing parts={categories} hrefOf={links?.hrefOf} label={bs.home.ringLabel(categories.map(({ category, amount }) => `${bs.categories[category]} ${percentOf(amount, spent)}`).join(', '))} size={100} stroke={28} space={9}>
              <CategoryGlyph category={largest.category} className="size-6" />
            </CategoryRing>
          </div>
        )}
      </div>
      {children || (
        <>
          <div className="can-open @container -mx-3 mt-1 rounded-2xl px-3 py-2">
            <p className="text-[0.9375rem] leading-5 text-muted-foreground">{bs.home.spentIn(month)}</p>
            {spent === undefined ? (
              <span className="pulse mt-2 block h-12 w-52 max-w-full rounded-xl bg-muted" />
            ) : (
              <div className="flex items-center gap-2 pt-1">
                <CountingAmount amount={spent} fit={56} className="min-w-0 leading-none xl:[--big:4.25rem]" />
                {links && <OpensMark show className="size-6" />}
              </div>
            )}
            <p className="min-h-5 pt-3 text-[0.9375rem] leading-5 text-muted-foreground">
              {spent !== undefined && (largest ? bs.home.mostly(bs.categories[largest.category], percentOf(largest.amount, spent)) : bs.home.nothingYet)}
            </p>
            {links && spent !== undefined && <OpensPage href={links.total} label={`${bs.home.spentIn(month)}: ${formatKm(spent)}. ${bs.home.allLabel}`} />}
          </div>
          {budget}
        </>
      )}
    </div>
  );
}
