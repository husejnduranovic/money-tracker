import { useSyncExternalStore } from 'react';

// Stands in for next/navigation: like the real one, useSearchParams follows history.pushState and replaceState, and "back".

const listeners = new Set<() => void>();
const replace = window.history.replaceState.bind(window.history);
window.history.replaceState = (...change) => {
  replace(...change);
  listeners.forEach((listener) => listener());
};
const push = window.history.pushState.bind(window.history);
window.history.pushState = (...change) => {
  push(...change);
  listeners.forEach((listener) => listener());
};
window.addEventListener('popstate', () => listeners.forEach((listener) => listener()));
const subscribe = (listener: () => void) => {
  listeners.add(listener);
  return () => void listeners.delete(listener);
};

export const useSearchParams = () => new URLSearchParams(useSyncExternalStore(subscribe, () => window.location.search));
export const usePathname = () => useSyncExternalStore(subscribe, () => window.location.pathname);
export const useRouter = () => ({ push: (path: string) => window.history.replaceState(null, '', path) });
