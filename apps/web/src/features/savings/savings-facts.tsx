import { cleanName, formatKm, weekday, type ReadySavings } from '@money-tracker/shared';
import { ReceiptText } from 'lucide-react';
import { Km } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { SectionCard } from '@/components/app/section-card';
import { bs, dayLabel } from '@/text/bs';

const text = bs.savings;

/** What the code found in the expenses. Only facts: what to do with them is in the plan. */
export function SavingsFactCards({ facts: { above, week, expensiveDays, billsToCheck }, today }: { facts: ReadySavings; today: string }) {
  const largest = week && Math.max(1, week.weekend, week.workday);
  return (
    <>
      {above.length > 0 && (
        <SectionCard title={text.above}>
          <ul className="flex flex-col gap-4">
            {above.map(({ category, amount, usual }) => (
              <li key={category} className="flex items-center gap-3.5">
                <CategoryIcon category={category} />
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
                  <div className="min-w-0 flex-[1_1_7rem]">
                    <p className="leading-6">{bs.categories[category]}</p>
                    <p className="text-[0.9375rem] leading-5 text-muted-foreground">{text.usually(formatKm(usual))}</p>
                  </div>
                  <p className="ml-auto text-right font-medium text-up">
                    <Km text={`+${formatKm(amount - usual)}`} />
                  </p>
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
      {week && (
        <SectionCard title={text.week} text={text.weekText(week.weeks)}>
          <dl className="flex flex-col gap-3">
            {([['weekend', week.weekend], ['workday', week.workday]] as const).map(([kind, amount]) => (
              <div key={kind}>
                <div className="flex flex-wrap justify-between gap-x-3 leading-6">
                  <dt>{text[kind]}</dt>
                  <dd>
                    <Km amount={amount} className="font-medium" />
                  </dd>
                </div>
                <div aria-hidden className="mt-1.5 h-3 rounded-full bg-(--track) sunken">
                  {amount > 0 && <div className="cord h-full min-w-3 rounded-full" style={{ width: `${(amount * 100) / largest!}%`, ['--cord' as string]: kind === 'weekend' ? 'var(--leaf)' : 'var(--category-transport)' }} />}
                </div>
              </div>
            ))}
          </dl>
          {week.weekend !== week.workday && <p className="text-[0.9375rem] leading-6 text-pretty">{(week.weekend > week.workday ? text.weekendMore : text.weekendLess)(formatKm(Math.abs(week.weekend - week.workday)))}</p>}
        </SectionCard>
      )}
      {expensiveDays.length > 0 && (
        <SectionCard quiet title={text.days} text={text.daysText}>
          <ul className="-my-1.5">
            {expensiveDays.map(({ date, amount, item, category }) => (
              <li key={date} className="flex items-center gap-3.5 py-2">
                <CategoryIcon category={category} />
                <div className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
                  <div className="min-w-0 flex-[1_1_7rem]">
                    <p className="leading-6">
                      {dayLabel(date, today)}, <span className="text-muted-foreground">{bs.weekdays[weekday(date)]}</span>
                    </p>
                    <p className="text-[0.9375rem] leading-5 text-muted-foreground wrap-anywhere">{text.mostly(cleanName(item))}</p>
                  </div>
                  <Km amount={amount} className="ml-auto text-right font-medium" />
                </div>
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
      {billsToCheck.length > 0 && (
        <SectionCard quiet title={text.bills} text={text.billsText}>
          <ul className="flex flex-wrap gap-2">
            {billsToCheck.map((name) => (
              <li key={name} className="inset flex min-h-10 min-w-0 items-center gap-2 rounded-full px-4 py-1.5 text-[0.9375rem] font-medium wrap-anywhere">
                <ReceiptText className="size-4 shrink-0 text-muted-foreground" aria-hidden /> {name}
              </li>
            ))}
          </ul>
        </SectionCard>
      )}
    </>
  );
}
