import type { Category } from '@money-tracker/shared';
import { UserRound } from 'lucide-react';
import { BigAmount } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { Symbol } from '@/components/public/brand';
import { Moving } from '@/components/public/moving';
import { PillLink } from '@/components/public/pill-link';
import { Heading, Panel, Points, Section } from '@/components/public/section';
import { Soon } from '@/components/public/soon';
import { site } from '@/text/bs';
import { GoogleButton } from '../google-button';
import { BudgetPicture, CategoriesPicture, CategoryRingPicture, DevicesPicture, GroupPicture, ListPicture, MonthsPicture, PrivacyPicture, PrivateRowsPicture, SentencePicture, TilesPicture } from '../pictures';
import { PublicShell } from '../public-shell';
import { Hero } from './hero';

const text = site.home;
const { groups, items } = site.app;

/** The public home page. "reviews" shows the section with placeholders, only in the design preview. */
export function PublicHome({ reviews = false }: { reviews?: boolean }) {
  return (
    <PublicShell>
      <Hero />
      <Strip />
      <Basics />
      <Control />
      <Reports />
      <Orbit />
      <People />
      {reviews && <Reviews />}
      <Closing />
    </PublicShell>
  );
}

function Strip() {
  const list = (copy: boolean) => (
    <ul aria-hidden={copy || undefined} className={copy ? 'flex shrink-0 gap-3 pr-3 motion-reduce:hidden' : 'flex shrink-0 gap-3 pr-3 motion-reduce:shrink motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:pr-0'}>
      {text.strip.sentences.map((sentence) => (
        <li key={sentence.text} className="flex h-13 motion-reduce:max-md:nth-[n+6]:hidden items-center gap-3 rounded-full border border-sage/15 bg-sage/5 pr-5 pl-2.5 text-[1.0625rem] whitespace-nowrap">
          <CategoryIcon category={sentence.category as Category} size="sm" />
          {sentence.text}
        </li>
      ))}
    </ul>
  );
  return (
    <section aria-label={text.strip.label} className="pt-10 md:pt-16">
      <Moving className="pb-12" buttonClass="bottom-0 left-1/2 -translate-x-1/2">
        <div className="strip overflow-clip motion-reduce:px-4">
          <div className="strip-track flex w-max motion-reduce:w-auto">
            {list(false)}
            {list(true)}
          </div>
        </div>
      </Moving>
    </section>
  );
}

function Basics() {
  const { title, write, time, categories, groups: shared, devices } = text.basics;
  return (
    <Section lit className="pt-12 md:pt-24">
      <Heading lines={title} className="text-center" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-12">
        <Panel title={write.title} text={write.text} className="md:col-span-2 lg:col-span-7">
          <SentencePicture className="mt-auto px-6 pb-7 md:px-8 md:pb-9" />
        </Panel>
        <Panel title={time.title} text={time.text} className="md:col-span-2 lg:col-span-5">
          <TilesPicture className="mx-5 mt-auto mb-6 md:mx-6" />
        </Panel>
        <Panel title={categories.title} text={categories.text} className="max-md:hidden lg:col-span-4">
          <CategoriesPicture className="mx-6 mt-auto mb-7 md:mx-8" />
        </Panel>
        <Panel title={shared.title} text={shared.text} className="lg:col-span-4">
          <GroupPicture
            name={groups.trip}
            people={['amra', 'emir', 'dino']}
            rows={[
              { item: items.groceries, category: 'food', amount: 4675, by: 'amra' },
              { item: items.internet, category: 'bills', amount: 3900, by: 'emir' },
              { item: items.cleaning, category: 'shopping', amount: 1240, by: 'dino' },
            ]}
            className="mx-6 mt-auto mb-7 md:mx-8"
          />
        </Panel>
        <Panel title={devices.title} text={devices.text} className="max-md:hidden md:col-span-2 lg:col-span-4">
          <DevicesPicture className="mt-auto" />
        </Panel>
      </div>
    </Section>
  );
}

function Control() {
  const { title, privacy, list } = text.control;
  return (
    <Section>
      <Heading lines={title} />
      <div className="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-[5fr_8fr]">
        <Panel title={privacy.title} text={privacy.text}>
          <PrivacyPicture className="mx-6 mt-auto mb-7 md:mx-8 md:mb-9" />
        </Panel>
        <Panel title={list.title} text={list.text} className="max-md:hidden">
          <ListPicture className="mt-auto translate-y-6 pt-2 pl-6 md:pl-8" />
        </Panel>
      </div>
    </Section>
  );
}

function Reports() {
  const { title, months, categories, budget } = text.reports;
  return (
    <Section lit>
      <Heading lines={title} className="text-center" />
      <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
        <article className="panel reveal grid grid-cols-1 items-center gap-6 p-5 md:col-span-2 md:gap-8 md:p-10 lg:grid-cols-[1fr_1.25fr] lg:gap-14">
          <div aria-hidden className="glow-corner [--x:100%] [--y:104%]" />
          <div className="relative max-md:px-1 max-md:pt-1">
            <h3 className="text-[1.75rem] leading-9 font-bold tracking-[-0.025em] md:text-4xl md:leading-[1.15]">{months.title}</h3>
            <p className="max-w-[42ch] pt-3 text-[1.0625rem] leading-7 text-pretty text-muted-foreground md:pb-7">{months.text}</p>
            <Points points={months.points} className="max-md:hidden" />
          </div>
          <MonthsPicture className="relative" />
        </article>
        <Panel title={categories.title} text={categories.text}>
          <CategoryRingPicture className="mt-auto px-6 pt-2 pb-9" />
        </Panel>
        <article className="panel reveal flex flex-col max-md:hidden">
          <div aria-hidden className="glow-corner opacity-70 [--x:0%] [--y:108%]" />
          <BudgetPicture className="relative px-6 pt-9" />
          <div className="relative mt-auto p-6 md:p-8">
            <h3 className="flex flex-wrap items-center gap-3 text-xl leading-7 font-bold tracking-[-0.015em]">
              {budget.title} <Soon />
            </h3>
            <p className="max-w-[46ch] pt-2 text-[0.9375rem] leading-6 text-pretty text-foreground/75">{budget.text}</p>
          </div>
        </article>
      </div>
    </Section>
  );
}

// Where each icon stands on its ring, in degrees.
const RINGS: { size: string; time: string; back?: boolean; icons: [Category, number][] }[] = [
  { size: '48%', time: '70s', icons: [['food', 20], ['drinks', 140], ['transport', 260]] },
  { size: '74%', time: '110s', back: true, icons: [['bills', 70], ['shopping', 190], ['health', 310]] },
  { size: '100%', time: '150s', icons: [['entertainment', 0], ['tobacco', 120], ['other', 240]] },
];

function Orbit() {
  return (
    <Section className="grid items-center gap-8 md:gap-12 lg:grid-cols-[1fr_1.15fr] lg:gap-8">
      <div className="min-w-0 max-lg:text-center">
        <Heading lines={text.orbit.title} className="pb-6 md:pb-6" />
        <p className="max-w-[40ch] pb-6 text-[1.0625rem] leading-7 text-pretty text-muted-foreground max-lg:mx-auto md:pb-8 md:text-lg">{text.orbit.text}</p>
        <PillLink href="/mogucnosti">{site.cta.features}</PillLink>
      </div>
      <Moving className="mx-auto aspect-square w-full max-w-[300px] md:max-w-[560px]" buttonClass="right-0 bottom-0">
        <div aria-hidden className="absolute inset-7">
          <div className="absolute inset-0 rounded-full bg-[radial-gradient(closest-side,--alpha(var(--forest)/38%),--alpha(var(--teal)/16%)_45%,transparent)]" />
          {RINGS.map(({ size, time, back = false, icons }) => (
            <div key={size} className={`${back ? 'orbit-back' : 'orbit'} absolute top-1/2 left-1/2 m-[calc(var(--s)/-2)] rounded-full border border-sage/20`} style={{ width: size, height: size, ['--s' as string]: size, ['--time' as string]: time }}>
              {/* A brighter piece of the ring, so that it is seen turning. */}
              <span className="absolute -inset-px rounded-full border border-mint/80 [mask-image:conic-gradient(#000,transparent_28%)]" />
              {icons.map(([category, angle]) => (
                <span key={category} className="absolute inset-0" style={{ transform: `rotate(${angle}deg)` }}>
                  <span className="absolute top-0 left-1/2 -translate-1/2" style={{ rotate: `${-angle}deg` }}>
                    <span className={`${back ? 'orbit' : 'orbit-back'} block`}>
                      <CategoryIcon category={category} className="size-9 shadow-[0_0_0_5px_var(--ink)] sm:size-14 [&>svg]:size-4 sm:[&>svg]:size-7" />
                    </span>
                  </span>
                </span>
              ))}
            </div>
          ))}
          <Symbol className="absolute top-1/2 left-1/2 size-14 -translate-1/2 drop-shadow-[0_0_36px_--alpha(var(--mint)/55%)] sm:size-28" />
        </div>
      </Moving>
    </Section>
  );
}

function People() {
  const { title, one, couple, family, flat } = text.people;
  const cards = [
    { ...one, picture: <PrivateRowsPicture /> },
    {
      ...couple,
      picture: (
        <GroupPicture
          name={groups.couple}
          people={['lejla', 'emir']}
          rows={[
            { item: items.dinner, category: 'food', amount: 4650, by: 'lejla' },
            { item: items.cinema, category: 'entertainment', amount: 1200, by: 'emir' },
            { item: items.fuel, category: 'transport', amount: 6000, by: 'emir' },
          ]}
        />
      ),
    },
    {
      ...family,
      picture: (
        <GroupPicture
          name={groups.family}
          people={['amra', 'emir', 'lejla', 'dino']}
          rows={[
            { item: items.groceries, category: 'food', amount: 7490, by: 'amra' },
            { item: items.power, category: 'bills', amount: 4820, by: 'emir' },
            { item: items.school, category: 'shopping', amount: 2360, by: 'amra' },
          ]}
        />
      ),
    },
    {
      ...flat,
      picture: (
        <GroupPicture
          name={groups.flat}
          people={['dino', 'lejla', 'amra']}
          rows={[
            { item: items.rent, category: 'bills', amount: 45000, by: 'dino' },
            { item: items.internet, category: 'bills', amount: 3900, by: 'lejla' },
            { item: items.cleaning, category: 'shopping', amount: 1240, by: 'amra' },
          ]}
        />
      ),
    },
  ];
  return (
    <Section lit label={text.people.label}>
      <Heading lines={title}>
        <p className="pt-5 text-lg text-muted-foreground">{text.people.label}</p>
      </Heading>
      {/* On a phone a short list. The cards with groups are higher up on this page. */}
      <div className="grid grid-cols-1 max-md:divide-y max-md:divide-sage/15 max-md:rounded-[1.75rem] max-md:layer max-md:px-5 md:grid-cols-2 md:gap-5 xl:grid-cols-4">
        {cards.map(({ title: name, text: about, picture }) => (
          <article key={name} className="flex flex-col reveal max-md:py-4">
            <div className="panel hidden h-72 flex-col justify-end md:flex px-4 pt-6 pb-5 max-xl:md:px-8">{picture}</div>
            <h3 className="text-[1.0625rem] leading-6 md:px-1 md:pt-5 md:text-xl font-bold tracking-[-0.015em]">{name}</h3>
            <p className="max-w-[40ch] pt-1 text-[0.9375rem] leading-6 text-pretty text-muted-foreground md:px-1 md:pt-1.5">{about}</p>
          </article>
        ))}
      </div>
    </Section>
  );
}

function Reviews() {
  const { title, note, name, text: words, number, numberLabel } = text.reviews;
  return (
    <Section>
      <Heading lines={title}>
        <p className="mt-6 w-fit rounded-2xl border border-dashed border-note-line bg-note px-4 py-2.5 text-[0.9375rem] text-note-text">{note}</p>
      </Heading>
      <div className="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-3">
        {[0, 1, 2].map((index) => (
          <figure key={index} className={`panel reveal flex flex-col gap-7 p-6 md:p-8 ${index === 0 ? 'lg:col-span-2 lg:grid lg:grid-cols-[auto_1fr] lg:items-center lg:gap-x-12' : ''} ${index === 1 ? 'lg:row-span-2' : ''} ${index === 2 ? 'lg:col-span-2 lg:grid lg:grid-cols-[1fr_auto] lg:items-center lg:gap-x-12' : ''}`}>
            <span className={`flex size-28 shrink-0 items-end justify-center overflow-clip rounded-full border border-sage/20 bg-[radial-gradient(circle_at_50%_20%,--alpha(var(--forest)/55%),--alpha(var(--moss)/80%))] text-sage/70 ${index === 2 ? 'lg:order-2 lg:size-40' : 'lg:size-40'}`}>
              <UserRound className="size-4/5 translate-y-[14%] fill-current" strokeWidth={1} aria-hidden />
            </span>
            <div className="flex flex-1 flex-col gap-6">
              <blockquote className="text-2xl leading-8 tracking-[-0.015em]">{words}</blockquote>
              <div className="mt-auto flex flex-wrap items-end justify-between gap-5">
                <figcaption className="text-[0.9375rem] text-muted-foreground">{name}</figcaption>
                <p className="text-right">
                  <span className="block text-5xl font-semibold tracking-[-0.04em] text-pale">{number}</span>
                  <span className="text-[0.8125rem] text-muted-foreground">{numberLabel}</span>
                </p>
              </div>
            </div>
          </figure>
        ))}
      </div>
    </Section>
  );
}

/** The first expense, in the middle of the ring, like the amounts in the app. */
function Coffee({ className }: { className?: string }) {
  return (
    <div className={`flex flex-col items-center ${className}`}>
      <CategoryIcon category="drinks" size="lg" className="mb-3" />
      <p className="text-[1.0625rem] leading-6">{site.demo.items.coffee}</p>
      <BigAmount amount={200} />
      <p className="text-[0.9375rem] leading-6 text-muted-foreground">{site.app.today}</p>
    </div>
  );
}

/** Used at the end of the home page and of the pages that lead to it. */
export function Closing() {
  const { title, text: words } = text.closing;
  return (
    <Section>
      <div className="panel reveal relative p-6 pb-[285px] md:min-h-[480px] md:p-14 lg:p-16">
        <div aria-hidden className="absolute top-[285px] left-1/2 w-[460px] -translate-x-1/2 md:top-[-60px] md:right-[-480px] md:left-auto md:w-[900px] md:translate-x-0 lg:right-[-150px] lg:w-[960px]">
          <div className="glow-ring inset-0 rotate-[-38deg]" />
          <div className="aspect-square" />
          <Coffee className="absolute top-[19%] left-1/2 -translate-x-1/2 md:top-[29%] md:left-[33%] lg:left-1/2" />
        </div>
        <div className="relative">
          <h2 className="text-[min(2.5rem,11vw)] leading-[1.05] font-bold tracking-[-0.04em] sm:text-6xl lg:text-7xl">
            {title[0]}
            <br />
            <span className="text-sage/85">{title[1]}</span>
          </h2>
          <p className="max-w-[34ch] pt-5 pb-9 text-[1.0625rem] leading-7 text-pretty text-foreground/80 md:text-lg">{words}</p>
          <GoogleButton />
        </div>
      </div>
    </Section>
  );
}
