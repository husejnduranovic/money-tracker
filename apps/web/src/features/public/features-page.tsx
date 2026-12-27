import type { ReactNode } from 'react';
import { Heading, Panel, Points, Section } from '@/components/public/section';
import { Soon } from '@/components/public/soon';
import { cn } from '@/lib/utils';
import { site } from '@/text/bs';
import { Closing } from './home/public-home';
import {
  AccountPicture,
  BudgetPicture,
  CategoriesPicture,
  CsvPicture,
  EmailPicture,
  GoalPicture,
  GroupPicture,
  InvitePicture,
  ListPicture,
  ManualPicture,
  PreviewPicture,
  ReceiptPicture,
  SentencePicture,
  TilesPicture,
  VoicePicture,
} from './pictures';

const text = site.features;
const { groups, items } = site.app;

/** A feature in a wide card: words on one side, the picture on the other. */
function Wide({ title, words, points, flip = false, glow, children }: { title: string; words: string; points: string[]; flip?: boolean; glow: string; children: ReactNode }) {
  return (
    <article className="panel reveal grid grid-cols-1 items-center gap-6 p-5 md:gap-9 md:p-10 lg:grid-cols-[1fr_1.2fr] lg:gap-14 lg:p-12">
      <div aria-hidden className={cn('glow-corner', glow)} />
      <div className={cn('relative', flip && 'lg:order-2')}>
        <h2 className="text-[1.75rem] leading-9 font-bold tracking-[-0.025em] md:text-4xl md:leading-[1.15]">{title}</h2>
        <p className="max-w-[42ch] pt-3 text-[1.0625rem] leading-7 text-pretty text-foreground/75 md:pb-7">{words}</p>
        {/* On a phone the picture and two sentences are enough. */}
        <Points points={points} className="max-md:hidden" />
      </div>
      <div className="relative min-w-0">{children}</div>
    </article>
  );
}

export function FeaturesPage() {
  const { write, preview, manual, categories, totals, list, budget, goal, groups: shared, export: csv, account, soon } = text;
  const later = [
    { ...soon.receipt, picture: <ReceiptPicture className="w-full" /> },
    { ...soon.email, picture: <EmailPicture className="w-full" /> },
    { ...soon.voice, picture: <VoicePicture /> },
  ];
  return (
    <>
      <Section lit arc className="pt-14 md:pt-24">
        <Heading as="h1" lines={text.title}>
          <p className="max-w-[44ch] pt-6 text-[1.0625rem] leading-7 text-pretty text-foreground/80 md:text-xl md:leading-8">{text.intro}</p>
        </Heading>
        <div className="grid grid-cols-1 gap-4 md:gap-5">
          <Wide title={write.title} words={write.text} points={write.points} glow="[--x:100%] [--y:106%]">
            <SentencePicture />
          </Wide>
          <Wide title={preview.title} words={preview.text} points={preview.points} flip glow="[--x:0%] [--y:106%] opacity-80">
            <PreviewPicture className="mx-auto max-w-[440px]" />
          </Wide>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
            <Panel as="h2" title={manual.title} text={manual.text} className="md:col-span-2 lg:col-span-1">
              <ManualPicture className="max-md:hidden mx-6 mt-auto mb-7 md:mx-8 lg:mx-6" />
            </Panel>
            <Panel as="h2" title={categories.title} text={categories.text}>
              <CategoriesPicture className="max-md:hidden mx-6 mt-auto mb-7 md:mx-8" />
            </Panel>
            <Panel as="h2" title={totals.title} text={totals.text}>
              <TilesPicture className="mx-5 mt-auto mb-6 md:mx-6" />
            </Panel>
          </div>
          <Wide title={list.title} words={list.text} points={list.points} glow="[--x:100%] [--y:106%] opacity-70">
            <div className="-mr-5 -mb-5 max-md:max-h-72 overflow-clip md:-mr-10 md:-mb-10 lg:-mr-12 lg:-mb-12">
              <ListPicture csv={false} className="[&>div]:rounded-r-none [&>div]:rounded-b-none" />
            </div>
          </Wide>
          <div className="grid grid-cols-1 gap-4 md:grid-cols-2 md:gap-5">
            <Panel as="h2" title={budget.title} text={budget.text}>
              <BudgetPicture goal={false} className="max-md:hidden mx-6 mt-auto mb-9 md:mx-8" />
            </Panel>
            <Panel as="h2" title={goal.title} text={goal.text}>
              <GoalPicture className="max-md:hidden mx-6 mt-auto mb-9 md:mx-8" />
            </Panel>
          </div>
          <Wide title={shared.title} words={shared.text} points={shared.points} flip glow="[--x:0%] [--y:106%]">
            <div className="mx-auto flex max-w-[460px] flex-col gap-4">
              <GroupPicture
                name={groups.trip}
                people={['amra', 'emir', 'dino']}
                rows={[
                  { item: items.rent, category: 'bills', amount: 45000, by: 'emir' },
                  { item: items.groceries, category: 'food', amount: 4675, by: 'amra' },
                  { item: items.cleaning, category: 'shopping', amount: 1240, by: 'dino' },
                ]}
              />
              <InvitePicture className="max-md:hidden" />
            </div>
          </Wide>
          <div className="grid grid-cols-1 gap-4 md:gap-5 lg:grid-cols-[7fr_5fr]">
            <Panel as="h2" title={csv.title} text={csv.text}>
              <CsvPicture className="max-md:hidden mx-6 mt-auto mb-14 pt-3 md:mx-10" />
            </Panel>
            <Panel as="h2" title={account.title} text={account.text}>
              <AccountPicture className="max-md:hidden mx-6 mt-auto mb-8 md:mx-8" />
            </Panel>
          </div>
        </div>
      </Section>

      <Section>
        <Heading lines={text.later}>
          <p className="max-w-[46ch] pt-5 text-[1.0625rem] leading-7 text-pretty text-muted-foreground">{text.laterText}</p>
        </Heading>
        <div className="grid grid-cols-1 max-md:divide-y max-md:divide-dashed max-md:divide-sage/25 max-md:rounded-[1.75rem] max-md:border max-md:border-dashed max-md:border-sage/25 md:grid-cols-2 md:gap-5 lg:grid-cols-3">
          {later.map(({ title, text: words, picture }) => (
            <article key={title} className="reveal flex flex-col md:rounded-[1.75rem] md:border md:border-dashed md:border-sage/25 md:bg-sage/[0.03]">
              <div className="hidden h-64 items-center justify-center px-8 pt-8 md:flex">{picture}</div>
              <div className="px-5 py-4 md:mt-auto md:p-8">
                <h3 className="flex flex-wrap items-center gap-3 text-[1.0625rem] md:text-xl leading-7 font-bold tracking-[-0.015em]">
                  {title} <Soon />
                </h3>
                <p className="pt-1 text-[0.9375rem] md:pt-2 leading-6 text-pretty text-muted-foreground">{words}</p>
              </div>
            </article>
          ))}
        </div>
      </Section>
      <Closing />
    </>
  );
}
