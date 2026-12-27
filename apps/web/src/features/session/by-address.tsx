'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';

/** Shows "home" at the start address and "other" at every other one. A layout can't see the address itself. */
export function ByAddress({ home, other }: { home: ReactNode; other: ReactNode }) {
  return usePathname() === '/' ? home : other;
}
