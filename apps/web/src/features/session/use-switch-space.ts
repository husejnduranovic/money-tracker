'use client';

import { meSchema } from '@money-tracker/shared';
import { useRef, useState } from 'react';
import { mutate } from 'swr';
import { request } from '@/lib/api';
import { refreshMe } from '@/lib/use-api';
import { useMe } from './session';

/**
 * Changes the current space everywhere: on this screen, on others and for the next expense. The screen changes at
 * once and goes back if the API refuses. Changes are sent one after another, so the last one always wins.
 */
export function useSwitchSpace() {
  const me = useMe();
  const queue = useRef<Promise<unknown>>(Promise.resolve());
  const [error, setError] = useState<unknown>(null);

  function change(currentSpaceId: string) {
    if (currentSpaceId === me.currentSpaceId) return;
    setError(null);
    const sent = queue.current.then(() => request(meSchema, '/me', 'PATCH', { currentSpaceId }));
    queue.current = sent.catch(() => undefined);
    mutate('/me', sent, { optimisticData: { ...me, currentSpaceId }, rollbackOnError: true, revalidate: false }).catch((failure: unknown) => {
      setError(failure);
      void refreshMe(); // maybe the user isn't in that group any more, so the cards must change too
    });
  }

  return { change, error };
}
