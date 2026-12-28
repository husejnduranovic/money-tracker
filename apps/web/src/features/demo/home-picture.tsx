import type { ReactNode } from 'react';
import { Km } from '@/components/app/amount';
import { SpaceCard, SpaceCards } from '@/components/app/space-cards';
import { CategoryBars, Tiles } from '@/components/app/tiles';
import { BudgetPart } from '@/features/budget/budget-part';
import type { Category } from '@money-tracker/shared';
import { ExpenseRow } from '@/features/expenses/expense-row';
import { ExpenseRows } from '@/features/expenses/expense-rows';
import { HomeDays, TileDetails } from '@/features/home/home-details';
import { HomeSection, HomeView } from '@/features/home/home-view';
import { TodayNotes } from '@/features/home/today-notes';
import { bs } from '@/text/bs';
import { demoSpaces, inSpace, newestFirst, summaryOf, TODAY, type DemoExpense, type DemoSpaceId } from './data';

/**
 * Početna with invented data, for the demo and for the pictures on the public pages. The pieces are the ones from
 * the real app, so a picture can't show something else. "arriving" is how many of the newest expenses appear one
 * after another in the picture at the top of the home page.
 */
export function DemoHomeView({ all, goals, spaceId = 'privatno', onChange, entry, seeAll, hrefOf, arriving = 0 }: { /** The pages of the demo. Without them this is only a picture. */ hrefOf?: (category: Category) => string; all: DemoExpense[]; goals?: Record<DemoSpaceId, number | null>; spaceId?: DemoSpaceId; onChange?: (id: DemoSpaceId) => void; entry: ReactNode; seeAll?: ReactNode; arriving?: number }) {
  const open = inSpace(all, spaceId);
  const totals = summaryOf(all, spaceId, undefined, goals);
  const isGroup = spaceId !== 'privatno';
  return (
    <HomeView
      cards={
        <SpaceCards
          spaces={demoSpaces}
          currentId={spaceId}
          onChange={onChange && ((id) => onChange(id as DemoSpaceId))}
          peeks={Object.fromEntries(demoSpaces.map(({ id }) => [id, <Km key={id} amount={summaryOf(all, id).month} />]))}
        >
          <SpaceCard space={demoSpaces.find(({ id }) => id === spaceId)!} month={bs.monthsIn[11]!} spent={totals.month} categories={totals.selected.categories} links={hrefOf && { total: '/demo/troskovi?prikaz=dani', all: '/demo/troskovi', hrefOf }} budget={<BudgetPart budget={totals.budget!} today={TODAY} />} />
        </SpaceCards>
      }
      notes={hrefOf && <TodayNotes summary={totals} today={TODAY} />}
      entry={entry}
      tiles={<Tiles summary={totals} today={TODAY} />}
      details={<TileDetails summary={totals} today={TODAY} />}
    >
      <HomeSection kind="important" title={bs.home.latest} action={seeAll}>
        {arriving === 0 ? (
          <ExpenseRows expenses={newestFirst(open).slice(0, 5)} showAuthor={isGroup} today={TODAY} />
        ) : (
        <ul>
          {newestFirst(open)
            .slice(0, 5)
            .map((expense, index) => (
              <li key={expense.id} className={index < arriving ? 'arrive grid' : ''} style={index < arriving ? { ['--wait' as string]: `${5.4 - index * 0.25}s` } : undefined}>
                <div className="min-h-0 overflow-clip">
                  <ExpenseRow expense={expense} showAuthor={isGroup} today={TODAY} />
                </div>
              </li>
            ))}
        </ul>
        )}
      </HomeSection>
      <HomeSection title={bs.home.byCategory}>
        <div className="pt-3">
          <CategoryBars categories={totals.selected.categories} total={totals.month} hrefOf={hrefOf} allHref={hrefOf && '/demo/troskovi'} />
        </div>
      </HomeSection>
      <HomeDays selected={totals.selected} today={TODAY} />
    </HomeView>
  );
}
