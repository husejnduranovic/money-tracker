import type { ReactNode } from 'react';
import { BottomNav, SideNav, type AppLinks, type AppPage } from './app-nav';

/** The frame around every app screen, in the real app and in the demo: a quiet glow and the navigation. */
export function AppFrame({
  current,
  pages,
  links,
  banner,
  aside,
  children,
}: {
  current?: AppPage;
  pages: AppPage[];
  links: AppLinks;
  banner?: ReactNode;
  aside?: ReactNode;
  children: ReactNode;
}) {
  return (
    <div className="relative min-h-dvh overflow-x-clip">
      <div className="absolute inset-x-0 top-0 h-[420px] opacity-70 lg:left-56 lg:opacity-40" style={{ background: 'var(--glow)' }} aria-hidden />
      <SideNav pages={pages} current={current} links={links} className="fixed inset-y-0 left-0 z-30 hidden lg:flex">
        {aside}
      </SideNav>
      <div className="relative lg:ml-56">
        {banner}
        <main className="mx-auto max-w-[1240px] px-4 pb-32 md:px-8 lg:pb-12">{children}</main>
      </div>
      <BottomNav pages={pages} current={current} links={links} className="bottom-bar fixed inset-x-0 bottom-0 z-30 lg:hidden" />
    </div>
  );
}

/** The title of a screen, with something small on the right. */
export function ScreenHeader({ title, detail, children }: { title: string; detail?: string; children?: ReactNode }) {
  return (
    <header className="flex min-h-16 items-center justify-between gap-3 pt-3 pb-1 lg:pt-6">
      <div className="min-w-0">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {detail && <p className="text-[0.9375rem] text-muted-foreground">{detail}</p>}
      </div>
      {children}
    </header>
  );
}
