import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Symbol } from '@/components/public/brand';

/**
 * Pictures of the app are the app's own components, not images. Screen readers get one sentence,
 * and nothing inside can be clicked or reached with the keyboard.
 */
export function Picture({ label, className, children }: { label: string; className?: string; children: ReactNode }) {
  return (
    <div role="img" aria-label={label} className={className}>
      <div inert className="contents">
        {children}
      </div>
    </div>
  );
}

/** A computer window: one browser tab with our symbol, and the page under it. */
export function Window({ title, className, children }: { title: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn('overflow-clip rounded-2xl border border-sage/20 bg-[#0c120f] shadow-[0_40px_80px_-30px_rgb(0_0_0/90%)]', className)}>
      <div className="flex h-10 items-end gap-2 bg-[#161d19] pr-3 pl-3">
        <div className="flex h-8 items-center gap-2 rounded-t-lg bg-[#0c120f] pr-6 pl-3 text-xs text-foreground/90">
          <Symbol className="size-4" />
          {title}
        </div>
        <div className="ml-auto flex items-center gap-1.5 self-center" aria-hidden>
          <span className="h-0.5 w-2.5 rounded bg-sage/40" />
          <span className="size-2.5 rounded-[3px] border border-sage/40" />
          <span className="size-2.5 rounded-full bg-sage/30" />
        </div>
      </div>
      {children}
    </div>
  );
}

export function Phone({ className, children }: { className?: string; children: ReactNode }) {
  return (
    <div className={cn('rounded-[2.75rem] border border-sage/25 bg-[#1b231f] p-2 shadow-[0_40px_80px_-20px_rgb(0_0_0/95%)]', className)}>
      <div className="relative h-full overflow-clip rounded-[2.25rem] bg-background">
        <span className="absolute top-2.5 left-1/2 z-10 h-1.5 w-14 -translate-x-1/2 rounded-full bg-sage/25" aria-hidden />
        {children}
      </div>
    </div>
  );
}
