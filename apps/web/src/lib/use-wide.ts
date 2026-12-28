import { useSyncExternalStore } from 'react';

const QUERY = '(width >= 40rem)'; // the same width as for .sheet in theme.css
const query = () => (typeof window.matchMedia === 'function' ? window.matchMedia(QUERY) : null);
function subscribe(onChange: () => void) {
  const wide = query();
  wide?.addEventListener?.('change', onChange);
  return () => wide?.removeEventListener?.('change', onChange);
}

/** False on a phone, where details open in a panel from the bottom. */
export const useWide = () => useSyncExternalStore(subscribe, () => query()?.matches ?? false, () => false);
