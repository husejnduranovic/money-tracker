'use client';

import { formatDate, weekday } from '@money-tracker/shared';
import Link from 'next/link';
import { ComposerPicture } from '@/components/app/composer-picture';
import { LinkButton } from '@/components/link-button';
import { bs, site } from '@/text/bs';
import { categoryHref } from '@/features/expenses/category-address';
import { TODAY } from './data';
import { DEMO_LINKS, DemoFrame } from './demo-frame';
import { useDemo } from './demo-provider';
import { DemoHomeView } from './home-picture';

export function DemoHome() {
  const { all, goals, spaceId, openSpace } = useDemo();
  return (
    <DemoFrame current="home" title={bs.home.title} detail={`${bs.weekdays[weekday(TODAY)]}, ${formatDate(TODAY)}`}>
      <div className="pt-3">
      <DemoHomeView
        all={all}
        goals={goals}
        spaceId={spaceId}
        onChange={openSpace}
        hrefOf={(category) => categoryHref(DEMO_LINKS.expenses, category, TODAY.slice(0, 7), TODAY.slice(0, 7))}
        entry={
          <Link href={DEMO_LINKS.add} aria-label={bs.nav.add} className="group flex flex-col rounded-[1.75rem] outline-none focus-visible:ring-3 focus-visible:ring-ring">
            <ComposerPicture className="grow group-hover:border-mint/50">{site.app.placeholder}</ComposerPicture>
          </Link>
        }
        seeAll={
          <LinkButton href={DEMO_LINKS.expenses} variant="outline" aria-label={bs.home.allLabel} className="-mr-1 rounded-full px-4 text-[0.9375rem]">
            {bs.home.all}
          </LinkButton>
        }
      />
      </div>
    </DemoFrame>
  );
}
