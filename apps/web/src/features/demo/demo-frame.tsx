'use client';

import { FlaskConical, RotateCcw, X } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { AppFrame, ScreenHeader } from '@/components/app/app-frame';
import type { AppPage } from '@/components/app/app-nav';
import { GoogleButton } from '@/features/public/google-button';
import { site } from '@/text/bs';
import { SpaceList } from '@/features/session/space-list';
import { demoSpaces, type DemoSpaceId } from './data';
import { DemoDetails } from './demo-details';
import { useDemo } from './demo-provider';

const text = site.demo;
const PAGES: AppPage[] = ['home', 'expenses', 'add', 'savings'];
export const DEMO_LINKS = { home: '/demo', expenses: '/demo/troskovi', add: '/demo/dodaj', savings: '/demo/ustedi' };

const action = 'flex h-control shrink-0 items-center gap-2 rounded-full px-3 font-medium outline-none hover:bg-note-text/10 focus-visible:ring-3 focus-visible:ring-ring';

/** A screen of the demo: the frame of the app with a mark that never goes away. */
export function DemoFrame({ current, title, detail, children }: { current: AppPage; /** A page with its own header has none. */ title?: string; detail?: string; children: ReactNode }) {
  const { changed, reset, spaceId, openSpace } = useDemo();
  return (
    <AppFrame
      current={current}
      pages={PAGES}
      links={DEMO_LINKS}
      banner={
        <div role="note" className="sticky top-0 z-20 border-b border-note-line/60 bg-note text-[0.875rem] leading-5 text-note-text">
          <div className="mx-auto flex min-h-13 max-w-[1240px] items-center gap-1 px-4 md:px-8">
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
          <GoogleButton className="h-control! w-full gap-1.5 pr-3 pl-1 text-[0.8125rem] shadow-none" />
        </div>
      }
    >
      {/* On "Dodaj trošak" the title stands over its column. */}
      <div className={current === 'add' ? 'mx-auto max-w-[560px] lg:max-w-[1000px]' : ''}>
        {title && (
          <ScreenHeader title={title} detail={detail}>
            <SpaceList spaces={demoSpaces} currentId={spaceId} onChange={(id) => openSpace(id as DemoSpaceId)} />
          </ScreenHeader>
        )}
        <DemoDetails canAdd={current !== 'add'}>{children}</DemoDetails>
      </div>
      {/* The side navigation has this on a computer. */}
      <div className="mt-10 flex flex-col items-center gap-4 rounded-[1.75rem] border border-sage/15 bg-sage/[0.05] p-5 text-center md:flex-row md:justify-between md:text-left lg:hidden">
        <p className="text-[1.0625rem]">{text.real}</p>
        <GoogleButton />
      </div>
    </AppFrame>
  );
}
