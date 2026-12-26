'use client';

import { todayInSarajevo } from '@money-tracker/shared';
import { useSyncExternalStore } from 'react';

function subscribe(check: () => void): () => void {
  const timer = setInterval(check, 30_000);
  document.addEventListener('visibilitychange', check); // timers can pause in a background tab
  return () => {
    clearInterval(timer);
    document.removeEventListener('visibilitychange', check);
  };
}

const getToday = () => todayInSarajevo();

/** Today's date in Sarajevo. Changes by itself when a page stays open past midnight. */
export function useToday(): string {
  return useSyncExternalStore(subscribe, getToday, getToday);
}
