'use client';

import { Pause, Play } from 'lucide-react';
import { useState, type ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { site } from '@/text/bs';

/** Something that keeps moving, with a button to stop it. People who prefer less motion see it standing still. */
export function Moving({ className, buttonClass, children }: { className?: string; buttonClass?: string; children: ReactNode }) {
  const [paused, setPaused] = useState(false);
  const Icon = paused ? Play : Pause;
  return (
    <div data-paused={paused} className={cn('relative', className)}>
      {children}
      <button
        type="button"
        aria-label={paused ? site.motion.play : site.motion.pause}
        onClick={() => setPaused(!paused)}
        className={cn('absolute z-20 grid size-control place-items-center rounded-full text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring motion-reduce:hidden', buttonClass)}
      >
        <span className="grid size-8 place-items-center rounded-full border border-sage/20 bg-ink/80">
          <Icon className="size-3.5" aria-hidden />
        </span>
      </button>
    </div>
  );
}
