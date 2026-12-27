import { Check } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Soon } from './soon';

/** The width and the space above and below that every part of a public page shares. */
export function Section({ className, children, label, id, lit = false, arc = false }: { className?: string; children: ReactNode; label?: string; id?: string; lit?: boolean; arc?: boolean }) {
  return (
    <div className="relative isolate">
      {lit && <div aria-hidden className="ambient" />}
      {/* A piece of the glow beside the title of a page, on wide screens. */}
      {arc && (
        <div aria-hidden className="absolute top-0 right-0 -z-10 hidden h-[430px] w-1/2 overflow-clip [mask-image:linear-gradient(#000_60%,transparent)] lg:block">
          <div className="glow-ring top-6 -right-40 w-[980px] rotate-[24deg]" />
        </div>
      )}
      <section id={id} aria-label={label} className={cn('mx-auto w-full max-w-[1200px] px-4 pt-16 md:px-8 md:pt-36', className)}>
        {children}
      </section>
    </div>
  );
}

/** A large heading in two lines: the first bright, the second in sage. */
export function Heading({ lines, as: Tag = 'h2', className, children }: { lines: string[]; as?: 'h1' | 'h2'; className?: string; children?: ReactNode }) {
  return (
    <div className={cn('reveal pb-7 md:pb-14', className)}>
      <Tag className={cn('font-bold tracking-[-0.03em] text-balance', Tag === 'h1' ? 'text-[min(2.75rem,13vw)] leading-[1.04] sm:text-6xl lg:text-7xl' : 'text-[min(2.25rem,11vw)] leading-[1.08] sm:text-5xl lg:text-[3.5rem]')}>
        {lines[0]}
        <br />
        <span className="text-sage/75">{lines[1]}</span>
      </Tag>
      {children}
    </div>
  );
}

/** A large card with a title and one or two sentences. The picture is placed by the caller. */
export function Panel({ title, text, className, bodyClass, children, first = false, as: Tag = 'h3' }: { title: string; text: string; className?: string; bodyClass?: string; children?: ReactNode; first?: boolean; as?: 'h2' | 'h3' }) {
  const words = (
    <div className={cn('relative z-10 p-5 md:p-8', bodyClass)}>
      <Tag className="text-xl leading-7 font-bold tracking-[-0.015em]">{title}</Tag>
      <p className="max-w-[46ch] pt-2 text-[0.9375rem] leading-6 text-pretty text-muted-foreground">{text}</p>
    </div>
  );
  return (
    <article className={cn('panel reveal flex flex-col', className)}>
      {!first && words}
      {children}
      {first && words}
    </article>
  );
}

export function Points({ points, className }: { points: readonly (string | { text: string; soon?: boolean })[]; className?: string }) {
  return (
    <ul className={cn('flex flex-col gap-3 text-[0.9375rem] leading-6', className)}>
      {points.map((point) => {
        const { text, soon = false } = typeof point === 'string' ? { text: point } : point;
        return (
          <li key={text} className="flex items-start gap-3">
            <span className={cn('mt-0.5 grid size-5 shrink-0 place-items-center rounded-full', soon ? 'border border-dashed border-sage/40' : 'bg-mint/15 text-mint')}>
              {!soon && <Check className="size-3.5" strokeWidth={3} aria-hidden />}
            </span>
            <span className={cn('flex flex-wrap items-center gap-x-2.5 gap-y-1', soon && 'text-muted-foreground')}>
              {text} {soon && <Soon />}
            </span>
          </li>
        );
      })}
    </ul>
  );
}
