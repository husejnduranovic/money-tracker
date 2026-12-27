'use client';

import { usePathname } from 'next/navigation';
import type { ReactNode } from 'react';
import { AppFrame } from '@/components/app/app-frame';
import type { AppPage } from '@/components/app/app-nav';

const PAGES: AppPage[] = ['home', 'expenses', 'add', 'groups', 'profile'];
const LINKS = { home: '/', expenses: '/troskovi', add: '/dodaj', groups: '/grupe', profile: '/profil' };

/** The navigation of the real app, with the open page marked. */
export function AppNavigation({ children }: { children: ReactNode }) {
  const pathname = usePathname();
  const current = PAGES.find((page) => (page === 'home' ? pathname === '/' : pathname.startsWith(LINKS[page])));
  return (
    <AppFrame current={current} pages={PAGES} links={LINKS}>
      {/* Početna and "Dodaj trošak" have a ScreenHeader. The other screens get theirs with their own design. */}
      <div className={current === 'home' || current === 'add' ? '' : 'pt-5 lg:pt-8'}>{children}</div>
    </AppFrame>
  );
}
