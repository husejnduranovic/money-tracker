import { cleanName } from '@money-tracker/shared';
import { CircleAlert } from 'lucide-react';
import Link from 'next/link';
import type { ReactNode } from 'react';
import { ComposerPicture } from '@/components/app/composer-picture';
import { Row } from '@/components/app/rows';
import { SpaceCard, SpaceCards } from '@/components/app/space-cards';
import { PillLink } from '@/components/public/pill-link';
import { decemberExpenses, demoSpaces, newestFirst, summaryOf, TODAY } from '@/features/demo/data';
import { InAppNotice } from '@/features/session/in-app-notice';
import { bs, dayLabel, site } from '@/text/bs';
import { GoogleButton } from './google-button';
import { PublicShell } from './public-shell';

const text = site.login;

/** Login and registration in one. "problem" is the reason in the address after a login that didn't work. */
export function LoginScreen({ problem }: { problem?: string }) {
  const message = problem === undefined ? undefined : Object.hasOwn(text.problems, problem) ? text.problems[problem] : text.problems.greska;
  return (
    <PublicShell>
      <div className="absolute inset-x-0 top-0 h-[460px] opacity-75 lg:opacity-40" style={{ background: 'var(--glow)' }} aria-hidden />
      <div className="relative mx-auto grid max-w-[1200px] grid-cols-1 items-center gap-14 px-4 pt-10 md:px-8 md:pt-20 lg:grid-cols-[1fr_1.05fr] lg:gap-16">
        <div className="mx-auto w-full max-w-[460px] lg:mx-0">
          <h1 className="text-[min(2.6rem,12vw)] leading-[1.04] font-bold tracking-[-0.04em] text-balance sm:text-6xl">{text.title}</h1>
          <p className="pt-4 pb-7 text-[1.0625rem] leading-7 text-foreground/80 md:text-lg">{text.text}</p>
          {message && (
            <div role="alert" className="mb-5 flex gap-3.5 rounded-2xl border border-destructive/45 bg-destructive/10 p-4">
              <CircleAlert className="mt-0.5 size-5 shrink-0 text-destructive" aria-hidden />
              <div>
                <p className="font-medium">{text.errorTitle}</p>
                <p className="pt-0.5 text-[0.9375rem] leading-6 text-foreground/80">{message}</p>
              </div>
            </div>
          )}
          <InAppNotice />
          <GoogleButton direct label={text.button} className="w-full" />
          <p className="pt-5 text-[0.9375rem] leading-6 text-pretty text-foreground/85">{text.google}</p>
          <p className="pt-3 text-[0.9375rem] leading-6 text-pretty text-muted-foreground">
            {text.agree[0]}
            <TextLink href="/uslovi">{text.agree[1]}</TextLink>
            {text.agree[2]}
            <TextLink href="/privatnost">{text.agree[3]}</TextLink>
            {text.agree[4]}
          </p>
          <section className="mt-9 border-t border-sage/15 pt-7">
            <h2 className="text-lg font-semibold">{text.first.title}</h2>
            <ol className="flex flex-col gap-3 pt-4 pb-7">
              {text.first.steps.map((step, index) => (
                <li key={step} className="flex items-center gap-3.5 text-[0.9375rem] leading-6">
                  <span className="grid size-8 shrink-0 place-items-center rounded-full bg-mint/15 text-sm font-semibold text-mint tabular-nums">{index + 1}</span>
                  {step}
                </li>
              ))}
            </ol>
            <PillLink href="/demo" className="max-sm:w-full">
              {text.demo}
            </PillLink>
          </section>
        </div>
        <LoginPicture />
      </div>
    </PublicShell>
  );
}

function TextLink({ href, children }: { href: string; children: ReactNode }) {
  return (
    <Link href={href} className="rounded-sm py-2 text-foreground underline decoration-mint/60 underline-offset-4 outline-none hover:text-mint focus-visible:ring-3 focus-visible:ring-ring">
      {children}
    </Link>
  );
}

function LoginPicture() {
  const totals = summaryOf(decemberExpenses, 'privatno');
  return (
    <div aria-hidden inert className="panel relative hidden h-[720px] p-10 lg:block">
      <div className="absolute top-[30px] left-1/2 w-[900px] -translate-x-1/2 [mask-image:linear-gradient(#000_52%,transparent_68%)]">
        <div className="glow-ring inset-0" />
        <div className="aspect-square" />
      </div>
      <div className="relative mx-auto flex max-w-[380px] flex-col gap-4 pt-[112px]">
        <SpaceCards
          spaces={demoSpaces.slice(0, 2)}
          currentId="privatno"
        >
          <SpaceCard space={demoSpaces[0]!} month={bs.monthsIn[11]!} spent={totals.month} categories={totals.selected.categories} />
        </SpaceCards>
        <ComposerPicture small>{site.app.placeholder}</ComposerPicture>
        <div className="piece px-4 py-1">
          {newestFirst(decemberExpenses)
            .slice(0, 2)
            .map(({ id, item, date, category, amount }) => (
              <Row key={id} small category={category} title={cleanName(item)} detail={dayLabel(date, TODAY)} amount={amount} />
            ))}
        </div>
      </div>
    </div>
  );
}
