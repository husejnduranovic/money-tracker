'use client';

import Link from 'next/link';
import { LinkButton } from '@/components/link-button';
import { bs, site } from '@/text/bs';
import { inMonth } from './data';
import { DEMO_LINKS, DemoFrame } from './demo-frame';
import { useDemo } from './demo-provider';
import { HomeView } from './home-view';

export function DemoHome() {
  const { expenses } = useDemo();
  return (
    <DemoFrame current="home" title={bs.nav.home} detail={site.app.todayLong}>
      <HomeView
        expenses={inMonth(expenses, '2026-12')}
        budget="soon"
        entry={
          <Link
            href={DEMO_LINKS.add}
            aria-label={bs.nav.add}
            className="flex h-[52px] items-center rounded-full border border-transparent bg-card px-5 text-[17px] text-muted-foreground outline-none hover:border-mint/50 focus-visible:ring-3 focus-visible:ring-ring"
          >
            {site.app.placeholder}
          </Link>
        }
        seeAll={
          <LinkButton href={DEMO_LINKS.expenses} className="h-[52px]! w-full bg-transparent text-[17px] text-foreground hover:bg-muted lg:h-control! lg:text-[15px]">
            {site.app.seeAll}
          </LinkButton>
        }
      />
    </DemoFrame>
  );
}
