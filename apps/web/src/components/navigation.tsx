'use client';

import { House, List, Plus, User, Users } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { bs } from '@/text/bs';

const ITEMS = [
  { href: '/', label: bs.nav.home, Icon: House },
  { href: '/troskovi', label: bs.nav.expenses, Icon: List },
  { href: '/dodaj', label: bs.nav.add, Icon: Plus, main: true },
  { href: '/grupe', label: bs.nav.groups, Icon: Users },
  { href: '/profil', label: bs.nav.profile, Icon: User },
];

/** At the bottom on a phone, at the side on a larger screen. The same links in both. */
export function Navigation() {
  const pathname = usePathname();
  return (
    <nav
      aria-label={bs.nav.label}
      className="fixed inset-x-0 bottom-0 z-40 border-t bg-background pb-[env(safe-area-inset-bottom)] md:inset-y-0 md:right-auto md:w-56 md:border-t-0 md:border-r md:p-4"
    >
      <ul className="grid grid-cols-5 md:flex md:flex-col md:gap-1">
        {ITEMS.map(({ href, label, Icon, main }) => {
          const active = href === '/' ? pathname === '/' : pathname.startsWith(href);
          return (
            <li key={href}>
              <Link
                href={href}
                aria-current={active ? 'page' : undefined}
                className="flex h-16 flex-col items-center justify-center gap-1 text-xs text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring/50 focus-visible:ring-inset aria-[current=page]:font-medium aria-[current=page]:text-foreground md:h-control md:flex-row md:justify-start md:gap-3 md:rounded-lg md:px-3 md:text-sm md:aria-[current=page]:bg-muted"
              >
                <span
                  className={
                    main
                      ? 'flex size-control items-center justify-center rounded-full bg-primary text-primary-foreground md:size-6'
                      : ''
                  }
                >
                  <Icon aria-hidden className="size-5" />
                </span>
                {/* On a phone the large + has no text under it, only a name for screen readers. */}
                <span className={main ? 'sr-only md:not-sr-only' : ''}>{label}</span>
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
