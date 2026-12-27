import { ChevronDown, LockKeyhole } from 'lucide-react';
import type { ReactNode } from 'react';
import { BottomNav, SideNav, type AppLinks, type AppPage } from '@/components/app/app-nav';
import { cn } from '@/lib/utils';
import { bs, site } from '@/text/bs';

/** The frame around an app screen: glow, navigation and a header. For the demo and the design previews. */
export function AppShell({
  title,
  detail,
  current,
  pages,
  links,
  banner,
  aside,
  children,
}: {
  title: string;
  detail?: string;
  current: AppPage;
  pages: AppPage[];
  links: AppLinks;
  banner?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="design relative min-h-dvh overflow-x-clip bg-background text-foreground antialiased">
      <div className="absolute inset-x-0 top-0 h-[420px] opacity-90 lg:left-56 lg:opacity-45" style={{ background: 'var(--glow)' }} aria-hidden />
      <SideNav pages={pages} current={current} links={links} className="fixed inset-y-0 left-0 z-30 hidden lg:flex">
        {aside}
      </SideNav>
      <div className="relative lg:ml-56">
        {banner}
        <main className="mx-auto max-w-[430px] px-4 pb-32 md:max-w-[880px] md:px-8 lg:max-w-[1240px] lg:pb-12">
          <header className="flex min-h-16 items-center justify-between gap-3 py-3 lg:py-6">
            <div className={cn('md:mr-auto', current === 'home' && 'sr-only md:not-sr-only')}>
              <h1 className="text-2xl font-semibold tracking-tight">{title}</h1>
              {detail && <p className="text-[15px] text-muted-foreground">{detail}</p>}
            </div>
            <SpaceChip only={!pages.includes('groups')} />
            {pages.includes('profile') && (
              <p className="grid size-control shrink-0 place-items-center rounded-full bg-secondary text-[17px] font-semibold lg:text-[15px]" aria-hidden>
                A
              </p>
            )}
          </header>
          {children}
        </main>
      </div>
      <BottomNav pages={pages} current={current} links={links} className="fixed inset-x-0 bottom-0 z-30 lg:hidden" />
    </div>
  );
}

/** Which space is open. Only a picture. "only" is for the demo, which has one space and nothing to choose. */
export function SpaceChip({ className, only = false }: { className?: string; only?: boolean }) {
  return (
    <p className={cn('flex h-control shrink-0 items-center gap-1.5 rounded-full bg-secondary px-4 text-[17px] font-medium lg:text-[15px]', className)}>
      <span className="sr-only">{bs.spaces.label}: </span>
      {only && <LockKeyhole className="size-4 text-mint" aria-hidden />}
      {bs.spaces.private}
      {!only && <ChevronDown className="-mr-1 size-5 text-muted-foreground" aria-hidden />}
    </p>
  );
}

/** The field for a sentence, as a picture. */
export function EntryPicture({ className }: { className?: string }) {
  return <p className={cn('flex h-[52px] items-center rounded-full bg-card px-5 text-[17px] text-muted-foreground', className)}>{site.app.placeholder}</p>;
}
