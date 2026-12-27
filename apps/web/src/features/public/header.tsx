'use client';

import { Menu, X } from 'lucide-react';
import Link from 'next/link';
import { usePathname } from 'next/navigation';
import { useEffect, useRef, useState } from 'react';
import { LinkButton } from '@/components/link-button';
import { Symbol } from '@/components/public/brand';
import { cn } from '@/lib/utils';
import { bs, site } from '@/text/bs';

const LINKS = [
  { href: '/mogucnosti', label: site.nav.features },
  { href: '/kako-radi', label: site.nav.how },
  { href: '/demo', label: site.nav.demo },
];

const linkClass =
  'flex h-control items-center rounded-full px-4 text-[15px] text-foreground/80 outline-none hover:text-foreground focus-visible:ring-3 focus-visible:ring-ring aria-[current=page]:bg-secondary aria-[current=page]:text-foreground';

export function Header() {
  const pathname = usePathname();
  const [open, setOpen] = useState(false);
  const toggle = useRef<HTMLButtonElement>(null);
  const current = (href: string) => (pathname === href ? 'page' : undefined);

  useEffect(() => {
    if (!open) return;
    const close = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      setOpen(false);
      toggle.current?.focus();
    };
    window.addEventListener('keydown', close);
    return () => window.removeEventListener('keydown', close);
  }, [open]);

  return (
    <header className="sticky top-0 z-50 border-b border-sage/10 bg-ink/85 backdrop-blur-md">
      <div className="mx-auto flex h-[4.5rem] max-w-[1200px] items-center justify-between gap-4 px-4 md:grid md:grid-cols-[1fr_auto_1fr] md:px-8">
        <Link href="/" className="flex h-control w-fit items-center gap-2.5 rounded-xl text-lg font-semibold tracking-tight outline-none focus-visible:ring-3 focus-visible:ring-ring">
          <Symbol className="size-8" />
          {bs.appName}
        </Link>
        <nav aria-label={site.nav.label} className="hidden md:flex">
          {LINKS.map(({ href, label }) => (
            <Link key={href} href={href} aria-current={current(href)} className={linkClass}>
              {label}
            </Link>
          ))}
        </nav>
        <div className="hidden items-center justify-end gap-1 md:flex">
          <Link href="/prijava" aria-current={current('/prijava')} className={cn(linkClass, 'whitespace-nowrap max-lg:hidden')}>
            {site.nav.login}
          </Link>
          <LinkButton href="/prijava" className="rounded-full px-5 text-[15px]">
            {site.nav.start}
          </LinkButton>
        </div>
        <button
          ref={toggle}
          type="button"
          aria-expanded={open}
          aria-controls="meni"
          aria-label={open ? site.nav.close : site.nav.open}
          onClick={() => setOpen(!open)}
          className="grid size-control place-items-center rounded-full bg-secondary outline-none focus-visible:ring-3 focus-visible:ring-ring md:hidden"
        >
          {open ? <X className="size-5" aria-hidden /> : <Menu className="size-5" aria-hidden />}
        </button>
      </div>
      <nav id="meni" aria-label={site.nav.label} hidden={!open} className="border-t border-sage/10 px-4 pt-2 pb-5 md:hidden">
        <ul className="flex flex-col">
          {[...LINKS, { href: '/prijava', label: site.nav.login }].map(({ href, label }) => (
            <li key={href}>
              <Link href={href} aria-current={current(href)} onClick={() => setOpen(false)} className="flex h-13 items-center text-lg outline-none focus-visible:ring-3 focus-visible:ring-ring aria-[current=page]:text-mint">
                {label}
              </Link>
            </li>
          ))}
        </ul>
        <LinkButton href="/prijava" onClick={() => setOpen(false)} className="mt-3 h-13! w-full rounded-full text-base">
          {site.nav.start}
        </LinkButton>
      </nav>
    </header>
  );
}
