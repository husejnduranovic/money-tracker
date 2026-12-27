import Link from 'next/link';
import { Symbol } from '@/components/public/brand';
import { bs, site } from '@/text/bs';

const GROUPS = [
  {
    title: site.footer.groups.app,
    links: [
      { href: '/', label: site.nav.home },
      { href: '/mogucnosti', label: site.nav.features },
      { href: '/kako-radi', label: site.nav.how },
    ],
  },
  {
    title: site.footer.groups.start,
    links: [
      { href: '/demo', label: site.nav.demo },
      { href: '/prijava', label: site.nav.login },
    ],
  },
  {
    title: site.footer.groups.about,
    links: [
      { href: '/privatnost', label: site.nav.privacy },
      { href: '/uslovi', label: site.nav.terms },
      { href: '/kontakt', label: site.nav.contact },
    ],
  },
];

export function Footer() {
  return (
    <footer className="mt-24 border-t border-sage/10 md:mt-36">
      <div className="mx-auto grid max-w-[1200px] gap-12 px-4 py-16 md:px-8 lg:grid-cols-[1.4fr_2fr] lg:py-20">
        <div>
          <p className="flex items-center gap-3 text-2xl font-semibold tracking-tight">
            <Symbol className="size-10" />
            {bs.appName}
          </p>
          <p className="max-w-[28ch] pt-4 text-[1.0625rem] leading-7 text-pretty text-muted-foreground">{site.footer.pitch}</p>
        </div>
        <div className="grid grid-cols-2 gap-x-6 gap-y-10 sm:grid-cols-3">
          {GROUPS.map(({ title, links }) => (
            <nav key={title} aria-label={title}>
              <h2 className="pb-2 text-sm font-medium text-muted-foreground">{title}</h2>
              <ul>
                {links.map(({ href, label }) => (
                  <li key={href}>
                    <Link href={href} className="flex h-control w-fit items-center rounded-lg text-[1.0625rem] outline-none hover:text-mint focus-visible:ring-3 focus-visible:ring-ring">
                      {label}
                    </Link>
                  </li>
                ))}
              </ul>
            </nav>
          ))}
        </div>
      </div>
      <p className="mx-auto max-w-[1200px] px-4 pb-10 text-sm text-muted-foreground md:px-8">{site.footer.made}</p>
    </footer>
  );
}
