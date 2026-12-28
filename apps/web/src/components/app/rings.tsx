import type { Category } from '@money-tracker/shared';
import Link from 'next/link';
import { useId, type ReactNode } from 'react';
import { bs } from '@/text/bs';
import { percentOf } from './amount';
import { categoryColor } from './category-icon';

const VIEW = 264;

interface Arc {
  color: string;
  from: number;
  length: number;
}

/**
 * The track is sunken: darker than its card, with the light caught on its lower edge. The coloured part lies in it like
 * a raised cord: a soft shadow under it, light along its upper side, and a glow at its end.
 */
function Ring({ label, rotate, size, stroke, open = 1, arcs, glow, over, children }: { /** What lies over the ring, in the same drawing: from the start and end of each arc. */ over?: (r: number, parts: Arc[]) => ReactNode; label: string; rotate: number; size: number; stroke: number; /** How much of the circle the track goes around. */ open?: number; arcs: (circle: number) => Arc[]; /** The arc whose end glows. */ glow?: number; children?: ReactNode }) {
  const id = useId();
  const edge = Math.max(3, stroke * 0.28); // how much wider the track is, on each side
  const r = VIEW / 2 - stroke / 2 - edge;
  const circle = 2 * Math.PI * r;
  const middle = VIEW / 2;
  const parts = arcs(circle);
  const round = (width: number, color: string, from: number, length: number, key?: string | number, more?: object) => (
    <circle key={key} className={key === undefined ? undefined : 'ring-arc'} cx={middle} cy={middle} r={r} strokeWidth={width} style={{ stroke: color }} strokeDasharray={`${length} ${circle}`} strokeDashoffset={-from} {...more} />
  );
  const shining = glow === undefined ? undefined : parts[glow];
  const turn = `rotate(${rotate} ${middle} ${middle})`;
  const angle = shining ? (shining.from + shining.length) / r : 0;
  const end = { x: middle + r * Math.cos(angle), y: middle + r * Math.sin(angle) };
  const whole = circle * open;
  return (
    <div className="ring-parts relative mx-auto shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${VIEW} ${VIEW}`} role="img" aria-label={label} fill="none" strokeLinecap="round" className="overflow-visible">
        <defs>
          <radialGradient id={`${id}-glow`}>
            <stop offset="0" stopColor={shining?.color} stopOpacity="0.75" />
            <stop offset="0.45" stopColor={shining?.color} stopOpacity="0.28" />
            <stop offset="1" stopColor={shining?.color} stopOpacity="0" />
          </radialGradient>
          <filter id={`${id}-under`} x="-20%" y="-20%" width="140%" height="140%">
            <feDropShadow dx="0" dy={stroke * 0.22} stdDeviation={stroke * 0.2} style={{ floodColor: 'var(--cord-shade)' }} />
          </filter>
        </defs>
        {/* The light on the lower edge of the track stands outside the turned group, because light doesn't turn. */}
        <g transform={`translate(0 ${edge * 0.45}) ${turn}`}>{round(stroke + edge * 2, 'var(--track-rim)', 0, whole)}</g>
        <g transform={turn}>{round(stroke + edge * 2, 'var(--ring-track)', 0, whole)}</g>
        {shining && <circle className="ring-glow" cx={end.x} cy={end.y} r={stroke * 2.1} fill={`url(#${id}-glow)`} transform={turn} />}
        <g filter={`url(#${id}-under)`}>
          <g transform={turn}>{parts.map(({ color, from, length }, index) => round(stroke, color, from, length, index))}</g>
        </g>
        <g transform={`translate(0 ${-stroke * 0.2}) ${turn}`}>
          {parts.map(({ from, length }, index) => length > stroke * 0.5 && round(stroke * 0.26, 'var(--cord-light)', from, length, index))}
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
      {over && (
        <svg viewBox={`0 0 ${VIEW} ${VIEW}`} aria-hidden className="absolute inset-0 overflow-visible">
          {over(r, parts)}
        </svg>
      )}
    </div>
  );
}

/** Three quarters of a circle, open at the bottom. The coloured part is the part of the budget that is left. */
export function BudgetRing({ left, label, size = VIEW, children }: { left: number; label: string; size?: number; children?: ReactNode }) {
  const part = Math.min(1, Math.max(0, left));
  return (
    // With nothing left there is no arc, because its round end would still look like a dot.
    <Ring label={label} rotate={135} size={size} stroke={14} open={0.75} glow={0} arcs={(circle) => (part === 0 ? [] : [{ color: 'var(--mint)', from: 0, length: circle * 0.75 * part }])}>
      {children}
    </Ring>
  );
}

/** A piece of a ring from one angle to another, clockwise from the top. */
function piece(from: number, to: number, inner: number, outer: number): string {
  const at = (radius: number, angle: number) => `${(VIEW / 2 + radius * Math.sin(angle)).toFixed(2)} ${(VIEW / 2 - radius * Math.cos(angle)).toFixed(2)}`;
  const end = Math.min(to, from + 2 * Math.PI - 0.001); // a whole circle would begin and end in the same point
  const isLarge = end - from > Math.PI ? 1 : 0;
  return `M${at(outer, from)}A${outer} ${outer} 0 ${isLarge} 1 ${at(outer, end)}L${at(inner, end)}A${inner} ${inner} 0 ${isLarge} 0 ${at(inner, from)}Z`;
}

/** The ring has the five largest categories and the rest as one piece, so that every piece can be seen and tapped. */
const SHOWN = 5;
interface RingPart {
  category: Category | null;
  amount: number;
}
function foldedParts(parts: { category: Category; amount: number }[]): RingPart[] {
  if (parts.length <= SHOWN + 1) return parts; // one more is shown under its own name
  return [...parts.slice(0, SHOWN), { category: null, amount: parts.slice(SHOWN).reduce((sum, { amount }) => sum + amount, 0) }];
}

/**
 * A full circle with one piece per category. With "hrefOf" a tap on a piece opens its category, and the middle opens
 * the largest one, whose name or icon stands there. The same categories are always in a list below, so the keyboard
 * and screen readers use that one.
 */
export function CategoryRing({ categories, label, size = VIEW, stroke = 14, space: gap = 6, hrefOf, restHref, children }: { hrefOf?: (category: Category) => string; /** Where "Ostale kategorije" leads. */ restHref?: string; /** The largest first. */ categories: { category: Category; amount: number }[]; /** Instead of the names and shares. */ label?: string; size?: number; stroke?: number; space?: number; children?: ReactNode }) {
  const parts = foldedParts(categories);
  const total = parts.reduce((sum, { amount }) => sum + amount, 0);
  return (
    <Ring
      label={label ?? bs.home.ringLabel(parts.map(({ category, amount }) => `${category ? bs.categories[category] : bs.home.rest} ${percentOf(amount, total)}`).join(', '))}
      rotate={-90}
      size={size}
      stroke={stroke}
      glow={0}
      arcs={(circle) => {
        // The round ends and the space between two pieces. The smallest pieces are drawn as dots, at least this long.
        const space = stroke + gap;
        if (total === 0) return [];
        const wanted = parts.map(({ amount }) => Math.max(space, (circle * amount) / total));
        const free = wanted.reduce((sum, length) => sum + length - space, 0);
        const room = circle - space * parts.length;
        const lengths = wanted.map((length) => (free === 0 ? room / parts.length : ((length - space) * room) / free));
        return lengths.map((length, index) => ({
          color: parts[index]!.category ? categoryColor(parts[index]!.category) : 'var(--category-rest)',
          from: space / 2 + lengths.slice(0, index).reduce((sum, one) => sum + one + space, 0),
          length: Math.max(0.01, length),
        }));
      }}
      over={
        hrefOf &&
        ((r, arcs) => {
          const half = (stroke + gap) / 2; // each piece reaches to the middle of the space beside it
          const link = (key: string, href: string | undefined, shape: ReactNode) => href && (
            <Link key={key} href={href} tabIndex={-1} draggable={false} className="ring-piece">
              {shape}
            </Link>
          );
          return (
            <>
              {arcs.map(({ from, length }, index) => link(parts[index]!.category ?? 'rest', parts[index]!.category ? hrefOf(parts[index]!.category) : restHref, <path d={piece((from - half) / r, (from + length + half) / r, r - stroke * 0.95, VIEW / 2 + 6)} />))}
              {parts[0]?.category && link('middle', hrefOf(parts[0].category), <circle cx={VIEW / 2} cy={VIEW / 2} r={r - stroke} />)}
            </>
          );
        })
      }
    >
      {children}
    </Ring>
  );
}
