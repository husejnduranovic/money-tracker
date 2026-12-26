'use client';

import { useState } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { bs } from '@/text/bs';

/** A link to copy or share. It stays selectable in case copying isn't allowed. */
export function CopyLink({ url, label }: { url: string; label: string }) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle');
  const canShare = typeof navigator !== 'undefined' && 'share' in navigator;

  async function copy() {
    try {
      await navigator.clipboard.writeText(url);
      setState('copied');
    } catch {
      setState('failed');
    }
  }

  return (
    <div className="flex flex-col gap-2">
      <Input readOnly value={url} aria-label={label} onFocus={(event) => event.target.select()} />
      <div className="flex flex-wrap gap-2">
        <Button type="button" onClick={() => void copy()}>
          {state === 'copied' ? bs.common.copied : bs.common.copy}
        </Button>
        {canShare && (
          <Button
            type="button"
            variant="outline"
            onClick={() => void navigator.share({ url }).catch(() => undefined)}
          >
            {bs.common.share}
          </Button>
        )}
      </div>
      <p role="status" className="text-sm text-muted-foreground">
        {state === 'copied' && <span className="sr-only">{bs.common.copied}</span>}
        {state === 'failed' && bs.common.copyFailed}
      </p>
    </div>
  );
}
