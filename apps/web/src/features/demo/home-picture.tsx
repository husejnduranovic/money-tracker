import type { ReactNode } from 'react';
import { Km } from '@/components/app/amount';
import { SpaceCard, SpaceCards } from '@/components/app/space-cards';
import { CategoryBars, Tiles } from '@/components/app/tiles';
import { BudgetPart } from '@/features/budget/budget-part';
import { ExpenseRow } from '@/features/expenses/expense-row';
import { HomeDays, HomeSection, HomeView } from '@/features/home/home-view';
import { bs } from '@/text/bs';
import { demoSpaces, inSpace, newestFirst, summaryOf, TODAY, type DemoExpense, type DemoSpaceId } from './data';

/**
 * Početna with invented data, for the demo and for the pictures on the public pages. The pieces are the ones from
 * the real app, so a picture can't show something else. "arriving" is how many of the newest expenses appear one
 * after another in the picture at the top of the home page.
 */
export function DemoHomeView({ all, goals, spaceId = 'privatno', onChange, entry, seeAll, arriving = 0 }: { all: DemoExpense[]; goals?: Record<DemoSpaceId, number | null>; spaceId?: DemoSpaceId; onChange?: (id: DemoSpaceId) => void; entry: ReactNode; seeAll?: ReactNode; arriving?: number }) {
  const open = inSpace(all, spaceId);
  const totals = summaryOf(open, undefined, goals);
  const isGroup = spaceId !== 'privatno';
  return (
    <HomeView
      cards={
        <SpaceCards
          spaces={demoSpaces}
          currentId={spaceId}
          onChange={onChange && ((id) => onChange(id as DemoSpaceId))}
          peeks={Object.fromEntries(demoSpaces.map(({ id }) => [id, <Km key={id} amount={summaryOf(inSpace(all, id)).month} />]))}
        >
          <SpaceCard space={demoSpaces.find(({ id }) => id === spaceId)!} month={bs.months[11]!} spent={totals.month} categories={totals.selected.categories} budget={<BudgetPart budget={totals.budget!} today={TODAY} />} />
        </SpaceCards>
      }
      entry={entry}
      tiles={<Tiles summary={totals} />}
    >
      <HomeSection title={bs.home.latest} action={seeAll}>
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
      </HomeSection>
      <HomeSection title={bs.expenses.byCategory}>
        <div className="pt-3">
          <CategoryBars categories={totals.selected.categories} total={totals.month} />
        </div>
      </HomeSection>
      <HomeDays selected={totals.selected} />
    </HomeView>
  );
}
