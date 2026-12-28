'use client';

import { expensePageSchema, formatDate, monthOf, summarySchema, type Category, weekday, type SpaceSummary } from '@money-tracker/shared';
import { useRouter } from 'next/navigation';
import { Km } from '@/components/app/amount';
import { ScreenHeader } from '@/components/app/app-frame';
import { Chip, Composer } from '@/components/app/composer';
import { SpaceCard, SpaceCards, type CardSpace } from '@/components/app/space-cards';
import { CategoryBars, Tiles } from '@/components/app/tiles';
import { LinkButton } from '@/components/link-button';
import { ErrorMessage, LoadError, Skeleton } from '@/components/message';
import { SpaceBudget } from '@/features/budget/space-budget';
import { useEntryText } from '@/features/expenses/entry-text';
import { RealDetails } from '@/features/details/real-details';
import { categoryHref } from '@/features/expenses/category-address';
import { ExpenseRows } from '@/features/expenses/expense-rows';
import { spaceName, useCurrentSpace, useMe } from '@/features/session/session';
import { SpaceList } from '@/features/session/space-list';
import { useSwitchSpace } from '@/features/session/use-switch-space';
import { useApi } from '@/lib/use-api';
import { useToday } from '@/lib/use-today';
import { bs } from '@/text/bs';
import { HomeDays, TileDetails } from './home-details';
import { HomeSection, HomeView } from './home-view';
import { TodayNotes } from './today-notes';

const summaryPath = (spaceId: string) => `/spaces/${spaceId}/summary`;

export function HomeScreen() {
  const { spaces } = useMe();
  const space = useCurrentSpace();
  const today = useToday();
  const { change, error: switchError } = useSwitchSpace();
  const summary = useApi(summarySchema, summaryPath(space.id));
  const latest = useApi(expensePageSchema, `/spaces/${space.id}/expenses?limit=5`);

  const cards = spaces.map((one) => ({ id: one.id, type: one.type, name: spaceName(one) }));
  const { data } = summary;
  const isNew = latest.data?.expenses.length === 0;
  const failed = !data && summary.error !== undefined;
  const month = bs.months[Number(today.slice(5, 7)) - 1] ?? '';

  const hrefOf = (category: Category) => categoryHref('/troskovi', category, monthOf(today), monthOf(today));

  return (
    <RealDetails space={space}>
      <ScreenHeader title={bs.home.title} detail={`${bs.weekdays[weekday(today)]}, ${formatDate(today)}`}>
        <SpaceList spaces={cards} currentId={space.id} onChange={change} />
      </ScreenHeader>
      <ErrorMessage error={switchError} />
      <div className="pt-3">
        <HomeView
          cards={
            <SpaceCards
              spaces={cards}
              currentId={space.id}
              onChange={change}
              peeks={Object.fromEntries(cards.map(({ id }) => [id, <PeekTotal key={id} spaceId={id} />]))}
            >
              <SpaceCard space={cards.find(({ id }) => id === space.id)!} groupHref={space.type === 'group' ? `/grupe/${space.id}` : undefined} month={month} spent={data?.month} categories={data?.selected.categories ?? []} links={{ total: '/troskovi?prikaz=dani', all: '/troskovi', hrefOf }} budget={data && <SpaceBudget space={space} budget={data.budget} today={today} />}>
                {failed && <LoadError error={summary.error} retry={() => void Promise.all([summary.mutate(), latest.mutate()])} />}
              </SpaceCard>
            </SpaceCards>
          }
          notes={<TodayNotes summary={data} today={today} />}
          entry={<Entry isNew={isNew} />}
          tiles={!isNew && !failed && <Tiles summary={data} today={today} />}
          details={!isNew && data && <TileDetails summary={data} today={today} />}
        >
          {isNew ? (
            <Empty space={space} />
          ) : (
            <>
              <HomeSection
                kind="important"
                title={bs.home.latest}
                action={
                  latest.data && (
                    <LinkButton href="/troskovi" variant="outline" aria-label={bs.home.allLabel} className="-mr-1 rounded-full px-4 text-[0.9375rem]">
                      {bs.home.all}
                    </LinkButton>
                  )
                }
              >
                {!latest.data && (latest.error ? <LoadError error={latest.error} retry={() => void latest.mutate()} /> : <Skeleton rows={5} />)}
                {latest.data && <ExpenseRows expenses={latest.data.expenses} showAuthor={space.type === 'group'} today={today} />}
              </HomeSection>
              {!failed && (
                <HomeSection title={bs.home.byCategory}>
                  {!data ? (
                    <Skeleton rows={4} />
                  ) : data.selected.categories.length === 0 ? (
                    <p className="py-4 text-muted-foreground">{bs.home.nothingYet}</p>
                  ) : (
                    <div className="pt-3">
                      <CategoryBars categories={data.selected.categories} total={data.selected.total} hrefOf={hrefOf} allHref="/troskovi" />
                    </div>
                  )}
                </HomeSection>
              )}
              {data && <HomeDays selected={data.selected} today={today} />}
            </>
          )}
        </HomeView>
      </div>
    </RealDetails>
  );
}

/** The month's total on a card behind. Without an answer it stays empty. */
function PeekTotal({ spaceId }: { spaceId: CardSpace['id'] }) {
  const { data } = useApi(summarySchema, summaryPath(spaceId));
  return data ? <Km amount={data.month} /> : null;
}

/** The field for a sentence. "Dodaj trošak" opens with the same text, reads it and shows the preview. */
function Entry({ isNew }: { isNew: boolean }) {
  const router = useRouter();
  const { text, setText, askToRead } = useEntryText();
  return (
    <>
      <Composer
        label={bs.add.text}
        sendLabel={bs.add.read}
        compact
        hint={bs.add.textHint}
        examples={bs.add.examples}
        value={text}
        onChange={setText}
        onSubmit={() => {
          if (text.trim() === '') return;
          askToRead();
          router.push('/dodaj');
        }}
      />
      {isNew && (
        <div role="group" aria-label={bs.home.empty.examplesLabel} className="flex flex-wrap gap-x-2 pt-2 pl-1">
          {bs.home.empty.examples.map((example) => (
            <Chip key={example} active={text === example} onClick={() => setText(example)}>
              {example}
            </Chip>
          ))}
        </div>
      )}
    </>
  );
}

/** For someone without expenses: what will be here, as the empty shapes of it. */
function Empty({ space }: { space: SpaceSummary }) {
  return (
    <section className="flex flex-col gap-6 layer rounded-[1.75rem] p-6 @2xl:col-span-12 @2xl:grid @2xl:grid-cols-2 @2xl:items-center @2xl:p-8">
      <div>
        <h2 className="text-xl leading-7 font-bold tracking-[-0.015em]">{space.type === 'group' ? bs.home.empty.group : bs.home.empty.title}</h2>
        <p className="max-w-[40ch] pt-2 text-[1.0625rem] leading-7 text-pretty text-muted-foreground">{bs.home.empty.text}</p>
      </div>
      <div aria-hidden className="flex flex-col gap-4 opacity-80">
        {['bg-pastel-teal', 'bg-pastel-green', 'bg-pastel-sand'].map((tone, index) => (
          <div key={tone} className="flex items-center gap-3.5" style={{ opacity: 1 - index * 0.28 }}>
            <span className={`size-[42px] rounded-full ${tone}`} />
            <span className="flex flex-1 flex-col gap-2">
              <span className="h-2.5 rounded-full bg-sage/25" style={{ width: `${60 - index * 12}%` }} />
              <span className="h-2 w-1/4 rounded-full bg-sage/15" />
            </span>
            <span className="h-2.5 w-14 rounded-full bg-sage/25" />
          </div>
        ))}
      </div>
    </section>
  );
}
