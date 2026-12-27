import type { Metadata } from 'next';
import { SearchX } from 'lucide-react';
import { formatKm } from '@money-tracker/shared';
import { LinkButton } from '@/components/link-button';
import { PillLink } from '@/components/public/pill-link';
import { PublicShell } from '@/features/public/public-shell';
import { site } from '@/text/bs';

const text = site.notFound;

export const metadata: Metadata = { title: text.title.join(' ') };

export default function NotFound() {
  return (
    <PublicShell>
      <div aria-hidden className="absolute inset-0 overflow-clip [mask-image:linear-gradient(#000_60%,transparent)]">
        <div className="glow-ring top-[12.5rem] left-1/2 w-[1000px] -translate-x-1/2 md:top-[14rem] md:w-[1500px]" />
      </div>
      <div className="relative mx-auto flex max-w-[1200px] flex-col items-center px-4 pt-20 pb-24 text-center md:px-8 md:pt-28">
        <h1 className="relative text-[min(2.75rem,13vw)] leading-[1.04] font-bold tracking-[-0.04em] sm:text-7xl">
          {text.title[0]} <span className="text-sage/80">{text.title[1]}</span>
        </h1>
        <p className="relative max-w-[36ch] pt-5 text-[1.0625rem] leading-7 text-pretty text-foreground/80 md:text-lg">{text.text}</p>
        {/* The missing page, written down like an expense. */}
        <div aria-hidden className="piece relative mt-40 flex w-full max-w-[420px] items-center gap-4 px-5 py-4 text-left text-[1.0625rem] md:mt-48">
          <span className="grid size-[42px] shrink-0 place-items-center rounded-full bg-sage/20">
            <SearchX className="size-5" />
          </span>
          <span className="flex-1">
            {text.item}
            <span className="block text-[0.9375rem] text-muted-foreground">{text.detail}</span>
          </span>
          <span className="tabular-nums">{formatKm(0)}</span>
        </div>
        <div className="relative flex w-full flex-col items-center justify-center gap-3 pt-10 sm:flex-row">
          <LinkButton href="/" className="h-13! rounded-full px-7 text-base max-sm:w-full max-sm:max-w-80">
            {text.home}
          </LinkButton>
          <PillLink href="/demo" className="max-sm:w-full max-sm:max-w-80">
            {text.demo}
          </PillLink>
        </div>
      </div>
    </PublicShell>
  );
}
