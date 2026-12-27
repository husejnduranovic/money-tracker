import type { Category } from '@money-tracker/shared';
import type { ReactNode } from 'react';

const SIZE = 264;
const STROKE = 10;
const R = (SIZE - STROKE) / 2;
const CIRCLE = 2 * Math.PI * R;

export const categoryColor = (category: Category) => `var(--category-${category})`;

function Ring({ label, rotate, children, arcs }: { label: string; rotate: number; children: ReactNode; arcs: { color: string; from: number; length: number }[] }) {
  return (
    <div className="relative mx-auto" style={{ width: SIZE, height: SIZE }}>
      <svg viewBox={`0 0 ${SIZE} ${SIZE}`} role="img" aria-label={label} fill="none" strokeWidth={STROKE} strokeLinecap="round">
        <g transform={`rotate(${rotate} ${SIZE / 2} ${SIZE / 2})`}>
          {arcs.map(({ color, from, length }, index) => (
            <circle
              key={index}
              cx={SIZE / 2}
              cy={SIZE / 2}
              r={R}
              style={{ stroke: color }}
              strokeDasharray={`${length} ${CIRCLE}`}
              strokeDashoffset={-from}
            />
          ))}
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center">{children}</div>
    </div>
  );
}

/** Three quarters of a circle, open at the bottom. The coloured part is the part of the budget that is spent. */
export function BudgetRing({ part, label, children }: { part: number; label: string; children: ReactNode }) {
  const whole = CIRCLE * 0.75;
  return (
    <Ring
      label={label}
      rotate={135}
      arcs={[
        { color: 'var(--track)', from: 0, length: whole },
        { color: 'var(--spent)', from: 0, length: whole * Math.min(1, part) },
      ]}
    >
      {children}
    </Ring>
  );
}

/** A full circle with one piece per category. */
export function CategoryRing({ parts, label, children }: { parts: { category: Category; amount: number }[]; label: string; children: ReactNode }) {
  // The round ends and the space between two pieces. The smallest pieces are drawn as dots, at least this long.
  const space = STROKE + 6;
  const total = parts.reduce((sum, { amount }) => sum + amount, 0);
  const wanted = parts.map(({ amount }) => Math.max(space, (CIRCLE * amount) / total));
  const free = wanted.reduce((sum, length) => sum + length - space, 0);
  const room = CIRCLE - space * parts.length;
  const lengths = wanted.map((length) => ((length - space) * room) / free);
  const arcs = lengths.map((length, index) => ({
    color: categoryColor(parts[index]!.category),
    from: space / 2 + lengths.slice(0, index).reduce((sum, one) => sum + one + space, 0),
    length: Math.max(0.01, length),
  }));
  return (
    <Ring label={label} rotate={-90} arcs={arcs}>
      {children}
    </Ring>
  );
}
