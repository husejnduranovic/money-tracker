'use client';

import { Check, Flag } from 'lucide-react';
import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { useMe } from '@/features/session/session';
import { bs } from '@/text/bs';
import { keepWrongReading, toSentence, type Reading, type SavedRow } from './wrong-readings';

/** "Pogrešno pročitano", only for the owner. Nothing is kept before it is tapped, and then only in this browser. */
export function MarkWrong({ reading, rows }: { reading: Reading; rows: SavedRow[] | null }) {
  const { id, canMarkWrong } = useMe();
  const [kept, setKept] = useState<boolean>();
  if (!canMarkWrong) return null;
  return (
    <div className="flex min-h-control flex-wrap items-center px-1.5">
      {!kept && (
        <Button variant="ghost" className="gap-2 rounded-full text-muted-foreground" onClick={() => setKept(keepWrongReading(id, toSentence(reading, rows)))}>
          <Flag className="size-4" aria-hidden /> {bs.wrong.mark}
        </Button>
      )}
      <p role="status" className="flex items-center gap-2 px-2.5 text-[0.9375rem] leading-6 text-muted-foreground empty:hidden">
        {kept && <Check className="size-4 shrink-0 text-mint" aria-hidden />}
        {kept === undefined ? null : kept ? bs.wrong.kept : bs.wrong.failed}
      </p>
    </div>
  );
}
