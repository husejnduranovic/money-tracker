'use client';

import { daysInMonth, type Summary } from '@money-tracker/shared';
import { DayBars } from '@/components/app/charts';
import { BUDGET_DETAILS } from '@/features/budget/budget-part';
import { BudgetWhy } from '@/features/budget/budget-why';
import { DetailsSlot, useDetails } from '@/features/details/details';
import { FixedLine, fixedDetails } from '@/features/details/fixed-line';
import { dayDetails, monthDetails } from '@/features/details/month-details';
import { bs } from '@/text/bs';
import { HomeSection } from './home-view';

/** What the four tiles and the budget are made of. */
export function TileDetails({ summary: { selected, budget }, today }: { summary: Pick<Summary, 'selected' | 'budget'>; today: string }) {
  const details = useDetails();
  return (
    <DetailsSlot className="layer-high rounded-[1.75rem] p-5 sm:p-6">
      {(id) => {
        if (id === BUDGET_DETAILS) return budget && <BudgetWhy budget={budget} />;
        if (id === 'ukupno') return null; // the total on the card leads to Troškovi
        return dayDetails(id, { prefix: 'danas', today, onDate: (date) => details!.show(`danas-${date}`) }) ?? monthDetails(id, { selected, budget, today });
      }}
    </DetailsSlot>
  );
}

/** On which days the money went. Only where there is room for it: on a phone it is one tap away, on Troškovi. */
export function HomeDays({ selected, today }: { selected: Summary['selected']; today: string }) {
  const details = useDetails();
  const { month, days, fixedDays } = selected;
  return (
    <HomeSection kind="quiet" title={bs.expenses.days} wide className="hidden @2xl:block">
      <DayBars month={month} days={days} fixed={fixedDays} daysInMonth={daysInMonth(month)} />
      <div className="pt-3">
        <FixedLine fixedDays={fixedDays} />
      </div>
      <DetailsSlot className="inset mt-4 rounded-[1.25rem] p-4 pt-2.5">{(id) => fixedDetails(id, selected, today) ?? dayDetails(id, { prefix: 'dan', today, onDate: (date) => details!.show(`dan-${date}`) })}</DetailsSlot>
    </HomeSection>
  );
}
