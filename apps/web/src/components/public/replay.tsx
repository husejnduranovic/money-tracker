'use client';

import { RotateCcw } from 'lucide-react';
import { Fragment, useState, type ReactNode } from 'react';
import { site } from '@/text/bs';

/** Plays the animations inside once. The button draws the content again, so they start from the beginning. */
export function Replay({ children }: { children: ReactNode }) {
  const [round, setRound] = useState(0);
  return (
    <>
      <Fragment key={round}>{children}</Fragment>
      <div className="flex justify-center pt-3 motion-reduce:hidden">
        <button
          type="button"
          onClick={() => setRound(round + 1)}
          className="flex h-control items-center gap-2 rounded-full px-4 text-sm text-muted-foreground outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring"
        >
          <RotateCcw className="size-4" aria-hidden /> {site.motion.replay}
        </button>
      </div>
    </>
  );
}
