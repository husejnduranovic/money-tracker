'use client';

import { FlaskConical, RotateCcw, X } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import type { AppPage } from '@/components/app/app-nav';
import { GoogleButton } from '@/features/public/google-button';
import { site } from '@/text/bs';
import { AppShell } from './app-shell';
import { useDemo } from './demo-provider';

const text = site.demo;
const PAGES: AppPage[] = ['home', 'add', 'expenses'];
export const DEMO_LINKS = { home: '/demo', expenses: '/demo/troskovi', add: '/demo/dodaj' };

const action = 'flex h-control shrink-0 items-center gap-2 rounded-full px-3 font-medium outline-none hover:bg-[#f0e2b0]/10 focus-visible:ring-3 focus-visible:ring-ring';

/** A screen of the demo: the frame of the app with a mark that never goes away. */
export function DemoFrame({ current, title, detail, children }: { current: AppPage; title: string; detail?: string; children: ReactNode }) {
  const { changed, reset } = useDemo();
  return (
    <AppShell
      title={title}
      detail={detail}
      current={current}
      pages={PAGES}
      links={DEMO_LINKS}
      banner={
        <div role="note" className="sticky top-0 z-20 border-b border-[#8a7a48]/60 bg-[#241f12] text-[14px] leading-5 text-[#f0e2b0]">
          <div className="mx-auto flex min-h-13 max-w-[430px] items-center gap-1 px-4 md:max-w-[880px] md:px-8 lg:max-w-[1240px]">
            <FlaskConical className="mr-2 size-[18px] shrink-0" aria-hidden />
            <p className="flex-1 py-2 text-balance">{text.banner}</p>
            {changed && (
              <button type="button" onClick={reset} className={action}>
                <RotateCcw className="size-4" aria-hidden />
                <span className="max-sm:sr-only">{text.reset}</span>
              </button>
            )}
            <Link href="/" className={`${action} -mr-3`}>
              <X className="size-[18px]" aria-hidden />
              <span className="max-sm:sr-only">{text.exit}</span>
            </Link>
          </div>
        </div>
      }
      aside={
        <div className="rounded-2xl border border-sage/15 bg-sage/[0.05] p-3.5">
          <p className="pb-3 text-sm leading-5 text-foreground/85">{text.real}</p>
          <GoogleButton className="h-control! w-full gap-1.5 pr-3 pl-1 text-[13px] shadow-none" />
        </div>
      }
    >
      {children}
      {/* The side navigation has this on a computer. */}
      <div className="mt-10 flex flex-col items-center gap-4 rounded-2xl border border-sage/15 bg-sage/[0.05] p-5 text-center md:flex-row md:justify-between md:text-left lg:hidden">
        <p className="text-[17px]">{text.real}</p>
        <GoogleButton />
      </div>
    </AppShell>
  );
}
