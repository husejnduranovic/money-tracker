'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppFrame } from '@/components/app/app-frame';
import type { AppPage } from '@/components/app/app-nav';

const PAGES: AppPage[] = ['home', 'expenses', 'add', 'savings', 'profile'];
const LINKS = { home: '/', expenses: '/troskovi', add: '/dodaj', savings: '/ustedi', profile: '/profil' };

/** The navigation of the real app, with the open page marked. */
export function AppNavigation({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  // The groups are a part of Profil.
  const current = pathname.startsWith('/grupe') ? 'profile' : PAGES.find((page) => (page === 'home' ? pathname === '/' : pathname.startsWith(LINKS[page])));
  return (
    <AppFrame current={current} pages={PAGES} links={LINKS}>
      {children}
    </AppFrame>
  );
}
