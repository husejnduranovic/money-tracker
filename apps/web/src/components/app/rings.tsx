import type { Category } from '@money-tracker/shared';
import type { ReactNode } from 'react';
import { categoryColor } from './category-icon';

const VIEW = 264;

interface Arc {
  color: string;
  from: number;
  length: number;
}

function Ring({ label, rotate, size, stroke, arcs, children }: { label: string; rotate: number; size: number; stroke: number; arcs: (circle: number) => Arc[]; children?: ReactNode }) {
  const r = (VIEW - stroke) / 2;
  const circle = 2 * Math.PI * r;
  return (
    <div className="relative mx-auto shrink-0" style={{ width: size, height: size }}>
      <svg viewBox={`0 0 ${VIEW} ${VIEW}`} role="img" aria-label={label} fill="none" strokeWidth={stroke} strokeLinecap="round">
        <g transform={`rotate(${rotate} ${VIEW / 2} ${VIEW / 2})`}>
          {arcs(circle).map(({ color, from, length }, index) => (
            <circle key={index} cx={VIEW / 2} cy={VIEW / 2} r={r} style={{ stroke: color }} strokeDasharray={`${length} ${circle}`} strokeDashoffset={-from} />
          ))}
        </g>
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center text-center">{children}</div>
    </div>
  );
}

/** Three quarters of a circle, open at the bottom. The coloured part is the part of the budget that is left. */
export function BudgetRing({ left, label, size = VIEW, children }: { left: number; label: string; size?: number; children?: ReactNode }) {
  const part = Math.min(1, Math.max(0, left));
  return (
    <Ring
      label={label}
      rotate={135}
      size={size}
      stroke={10}
      arcs={(circle) => {
        const track = { color: 'var(--track)', from: 0, length: circle * 0.75 };
        // With nothing left there is no arc, because its round end would still look like a dot.
        return part === 0 ? [track] : [track, { color: 'var(--mint)', from: 0, length: circle * 0.75 * part }];
      }}
    >
      {children}
    </Ring>
  );
}

/** A full circle with one piece per category. */
export function CategoryRing({ parts, label, size = VIEW, stroke = 10, space: gap = 6, children }: { parts: { category: Category; amount: number }[]; label: string; size?: number; stroke?: number; space?: number; children?: ReactNode }) {
  return (
    <Ring
      label={label}
      rotate={-90}
      size={size}
      stroke={stroke}
      arcs={(circle) => {
        // The round ends and the space between two pieces. The smallest pieces are drawn as dots, at least this long.
        const space = stroke + gap;
        const total = parts.reduce((sum, { amount }) => sum + amount, 0);
        if (total === 0) return [{ color: 'var(--track)', from: 0, length: circle }];
        const wanted = parts.map(({ amount }) => Math.max(space, (circle * amount) / total));
        const free = wanted.reduce((sum, length) => sum + length - space, 0);
        const room = circle - space * parts.length;
        const lengths = wanted.map((length) => (free === 0 ? room / parts.length : ((length - space) * room) / free));
        return lengths.map((length, index) => ({
          color: categoryColor(parts[index]!.category),
          from: space / 2 + lengths.slice(0, index).reduce((sum, one) => sum + one + space, 0),
          length: Math.max(0.01, length),
        }));
      }}
    >
      {children}
    </Ring>
  );
}
