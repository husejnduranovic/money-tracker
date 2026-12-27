import { House, List, PiggyBank, Plus, User, type LucideIcon } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { Symbol } from '@/components/public/brand';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';

export type AppPage = 'home' | 'expenses' | 'add' | 'savings' | 'profile';

const ICONS: Record<AppPage, LucideIcon> = { home: House, expenses: List, add: Plus, savings: PiggyBank, profile: User };

/** The addresses the navigation leads to. A page without an address is shown, but can't be opened. */
export type AppLinks = Partial<Record<AppPage, string>>;

function Item({ page, current, href, className }: { page: AppPage; current: boolean; href?: string; className: string }) {
  const Icon = ICONS[page];
  const content = (
    <>
      <Icon className="size-6 shrink-0 lg:size-5" strokeWidth={current ? 2.25 : 2} aria-hidden />
      {/* With very large text the names don't fit next to each other. Then only screen readers get them. */}
      <span className="@max-[19rem]:sr-only">{bs.nav[page]}</span>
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
    <nav aria-label={bs.nav.label} className={cn('bar @container mx-auto max-w-[440px]', className)}>
      <div className="grid h-[66px] items-center px-2" style={{ gridTemplateColumns: `repeat(${pages.length}, minmax(0, 1fr))` }}>
        {pages.map((page) => {
          if (page !== 'add') {
            return <Item key={page} page={page} current={page === current} href={links[page]} className="flex h-[56px] flex-col items-center justify-center gap-1 rounded-xl text-xs font-medium" />;
          }
          const plus = <Plus className="size-7" strokeWidth={2.25} aria-hidden />;
          const classes = 'mx-auto -mt-9 grid size-[min(3.875rem,19vw)] place-items-center main-button press rounded-full bg-primary text-primary-foreground outline-none focus-visible:ring-3 focus-visible:ring-ring';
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
    <nav aria-label={bs.nav.label} className={cn('flex w-56 flex-col gap-1 border-r border-sage/10 bg-rail p-4', className)}>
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
            className={cn('flex h-control items-center gap-3 rounded-xl px-3 text-[0.9375rem] font-medium', page === current && 'raised bg-(--raise) [&>svg]:text-mint')}
          />
        ),
      )}
      {pages.includes('add') && (
        <Item page="add" current={current === 'add'} href={links.add} className="mt-3 flex h-control items-center justify-center gap-2 rounded-xl main-button press bg-primary text-[0.9375rem] font-semibold text-primary-foreground hover:text-primary-foreground" />
      )}
      {children && <div className="mt-auto pt-6">{children}</div>}
    </nav>
  );
}
