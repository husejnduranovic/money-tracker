import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';

/** How much a card matters on its page. Two different things never look the same just because both are cards. */
export type CardKind = 'important' | 'normal' | 'quiet';
export const cardLook = { important: 'layer-high', normal: 'layer', quiet: 'quiet' } satisfies Record<CardKind, string>;

/** One part of a screen, such as "Članovi" or "Izvoz podataka": a card with a title and, if needed, a sentence. */
export function SectionCard({ title, text, badge, kind = 'normal', className, children }: { title: string; text?: string; /** One word beside the title, such as "Primjer". */ badge?: string; kind?: CardKind; className?: string; children: ReactNode }) {
  return (
    <section className={cn(cardLook[kind], '@container flex min-w-0 flex-col gap-4 rounded-[1.75rem] p-5 sm:p-6', className)}>
      <div>
        <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1.5">
          <h2 className="text-[1.1875rem] leading-6 font-semibold tracking-[-0.01em] xl:text-[1.25rem]">{title}</h2>
          {badge && <span className="rounded-full bg-note px-3 text-[0.875rem] leading-7 font-semibold text-note-text">{badge}</span>}
        </div>
        {text && <p className="pt-1.5 text-[0.9375rem] leading-6 text-pretty text-muted-foreground">{text}</p>}
      </div>
      {children}
    </section>
  );
}

/** For what can't be undone: at the very end of a screen, apart from the rest and without the light of a card. */
export function LastSection({ title, text, children }: { title: string; text?: string; children: ReactNode }) {
  return (
    <section className="mt-8 flex flex-col items-start gap-4 rounded-[1.75rem] border border-destructive/30 p-5 sm:p-6">
      <div>
        <h2 className="text-[1.0625rem] leading-6 font-semibold">{title}</h2>
        {text && <p className="pt-1.5 text-[0.9375rem] leading-6 text-pretty text-muted-foreground">{text}</p>}
      </div>
      {children}
    </section>
  );
}
