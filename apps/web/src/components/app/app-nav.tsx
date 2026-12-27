import { House, List, Plus, User, Users, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Symbol } from '@/components/public/brand';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';

export type AppPage = 'home' | 'expenses' | 'add' | 'groups' | 'profile';

const ICONS: Record<AppPage, LucideIcon> = { home: House, expenses: List, add: Plus, groups: Users, profile: User };

/** The addresses the navigation leads to. A page without an address is shown, but can't be opened. */
export type AppLinks = Partial<Record<AppPage, string>>;

function Item({ page, current, href, className }: { page: AppPage; current: boolean; href?: string; className: string }) {
  const Icon = ICONS[page];
  const content = (
    <>
      <Icon className="size-6 lg:size-5" strokeWidth={current ? 2.25 : 2} aria-hidden />
      {bs.nav[page]}
    </>
  );
  const classes = cn('text-muted-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring', current && 'text-foreground', className);
  return href ? (
    <Link href={href} aria-current={current ? 'page' : undefined} className={cn(classes, 'hover:text-foreground')}>
      {content}
    </Link>
  ) : (
    <span aria-current={current ? 'page' : undefined} className={classes}>
      {content}
    </span>
  );
}

/** At the bottom on a phone and a tablet. */
export function BottomNav({ pages, current, links, className }: { pages: AppPage[]; current?: AppPage; links: AppLinks; className?: string }) {
  return (
    <nav aria-label={bs.nav.label} className={cn('border-t bg-background/95 pb-[env(safe-area-inset-bottom)]', className)}>
      <div className="mx-auto grid h-[68px] max-w-[430px] items-center px-2" style={{ gridTemplateColumns: `repeat(${pages.length}, minmax(0, 1fr))` }}>
        {pages.map((page) => {
          if (page !== 'add') {
            return <Item key={page} page={page} current={page === current} href={links[page]} className="flex h-14 flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium" />;
          }
          const plus = <Plus className="size-7" strokeWidth={2.25} aria-hidden />;
          const classes = 'mx-auto grid size-14 place-items-center main-button press rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring';
          return links.add ? (
            <Link key={page} href={links.add} aria-label={bs.nav.add} aria-current={current === 'add' ? 'page' : undefined} className={classes}>
              {plus}
            </Link>
          ) : (
            <span key={page} className={classes}>
              {plus}
            </span>
          );
        })}
      </div>
    </nav>
  );
}

/** At the side on a computer. */
export function SideNav({ pages, current, links, className, children }: { pages: AppPage[]; current?: AppPage; links: AppLinks; className?: string; children?: ReactNode }) {
  return (
    <nav aria-label={bs.nav.label} className={cn('flex w-56 flex-col gap-1 border-r bg-rail p-4', className)}>
      <p className="flex items-center gap-2.5 px-2 pt-1 pb-5 font-semibold tracking-tight">
        <Symbol className="size-7" />
        {bs.appName}
      </p>
      {pages.map((page) =>
        page === 'add' ? null : (
          <Item
            key={page}
            page={page}
            current={page === current}
            href={links[page]}
            className={cn('flex h-control items-center gap-3 rounded-xl px-3 text-[0.9375rem] font-medium', page === current && 'raised bg-secondary [&>svg]:text-mint')}
          />
        ),
      )}
      {pages.includes('add') && (
        <Item page="add" current={current === 'add'} href={links.add} className="mt-3 flex h-control items-center justify-center gap-2 rounded-xl raised press border border-mint/40 bg-mint/10 text-[0.9375rem] font-medium text-foreground" />
      )}
      {children && <div className="mt-auto pt-6">{children}</div>}
    </nav>
  );
}
