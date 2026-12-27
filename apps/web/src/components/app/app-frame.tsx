import type { ReactNode } from 'react';
import { StepBack } from './step-back';
import { BottomNav, SideNav, type AppLinks, type AppPage } from './app-nav';

/** The frame around every app screen, in the real app and in the demo: the light from above and the navigation. */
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
      <div className="page-light" aria-hidden />
      <StepBack />
      <SideNav pages={pages} current={current} links={links} className="fixed inset-y-0 left-0 z-30 hidden lg:flex">
        {aside}
      </SideNav>
      <div className="relative lg:ml-56">
        <div className="page-top" aria-hidden />
        {banner}
        <main className="stage relative mx-auto max-w-[1240px] px-4 pb-36 md:px-8 lg:pb-14">{children}</main>
      </div>
      {/* What scrolls away under the bar gets darker, so that nothing disturbs the names in it. */}
      <div aria-hidden className="pointer-events-none fixed inset-x-0 bottom-0 z-20 h-32 bg-linear-to-b from-transparent to-(--under-bar) lg:hidden" />
      <BottomNav pages={pages} current={current} links={links} className="bottom-bar fixed inset-x-3 bottom-[max(0.75rem,env(safe-area-inset-bottom))] z-30 lg:hidden" />
    </div>
  );
}

/** The title of a screen, with something small on the right. */
export function ScreenHeader({ title, detail, children }: { title: string; detail?: string; children?: ReactNode }) {
  return (
    <header className="flex min-h-16 flex-wrap items-center justify-between gap-3 pt-3 pb-1 lg:pt-6">
      <div className="min-w-0 flex-[1_1_8rem]">
        <h1 className="text-2xl font-bold tracking-tight">{title}</h1>
        {detail && <p className="text-[0.9375rem] text-foreground">{detail}</p>}
      </div>
      {children}
    </header>
  );
}
