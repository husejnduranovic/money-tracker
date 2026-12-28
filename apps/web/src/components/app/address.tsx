'use client';

import { useSearchParams } from 'next/navigation';
import { Suspense, useEffect, useEffectEvent } from 'react';

/**
 * Tells what stands in the address under this name, now and after every change. The address is known only in the
 * browser, so only this empty piece waits for it, and the rest of the page can still come ready from the server.
 */
export function Address(props: { name: string; onValue: (value: string | null) => void }) {
  return (
    <Suspense>
      <Watch {...props} />
    </Suspense>
  );
}

function Watch({ name, onValue }: { name: string; onValue: (value: string | null) => void }) {
  const value = useSearchParams().get(name);
  const tell = useEffectEvent(onValue); // always the newest one, but only after the address changed
  useEffect(() => tell(value), [value]);
  return null;
}
