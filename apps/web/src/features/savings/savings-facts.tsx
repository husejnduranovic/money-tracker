import { addDays, cleanName, cutCode, formatDate, formatKm, MAX_DETAIL_DAYS, nameKey, weekday, type ReadySavings } from '@money-tracker/shared';
import { ReceiptText } from 'lucide-react';
import { Km } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { SectionCard } from '@/components/app/section-card';
import { ListDetails } from '@/features/details/contents';
import { DetailsSlot, Opens, OpensMark, useDetails, type Query } from '@/features/details/details';
import { cn } from '@/lib/utils';
import { averageSentence, bs, dayLabel } from '@/text/bs';

const text = bs.savings;
const row = 'can-open -mx-3 rounded-2xl px-3';
const place = 'inset rounded-[1.25rem] p-4 pt-2.5';
/** A code, because the name of an expense never stands in an address. */
const billId = (name: string) => `racun-${cutCode(name)}`;
const isWeekend = ({ date }: { date: string }) => weekday(date) >= 5;

/** What the code found in the expenses. Only facts: what to do with them is in the plan. */
export function SavingsFactCards({ facts: { from, until, above, week, expensiveDays, billsToCheck }, today }: { facts: ReadySavings; today: string }) {
  const largest = week && Math.max(1, week.weekend, week.workday);
  const count = [above.length > 0, week, expensiveDays.length > 0, billsToCheck.length > 0].filter(Boolean).length;
  if (count === 0) return null;
  return (
    // Beside each other in whole rows, as high as the highest of them, so that no place stays empty.
    <div className={cn('grid grid-cols-1 gap-5 lg:gap-6', count > 1 && 'md:grid-cols-2', count === 3 && 'md:max-xl:*:last:col-span-2 xl:grid-cols-3')}>
      {above.length > 0 && (
        <SectionCard title={text.above} text={text.aboveText}>
          <ul className="-my-2">
            {above.map(({ category, amount, usual }) => (
              <li key={category} className={cn(row, 'flex items-center gap-3.5 py-2')}>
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
                <OpensMark className="-mr-1.5" />
                <Opens id={`iznad-${category}`} label={`${bs.categories[category]}: ${formatKm(amount)}, ${text.usually(formatKm(usual))}`} />
              </li>
            ))}
          </ul>
          <DetailsSlot className={place}>
            {(id) => {
              const one = above.find(({ category }) => id === `iznad-${category}`);
              return one && <ListDetails title={bs.categories[one.category]} detail={bs.details.last30} words={[bs.details.usual30(formatKm(one.usual))]} parts={[{ label: '', query: { from, until, category: one.category } }]} />;
            }}
          </DetailsSlot>
        </SectionCard>
      )}
      {week && (
        <SectionCard title={text.week} text={text.weekText(week.weeks)}>
          <dl className="-my-2">
            {([['weekend', week.weekend], ['workday', week.workday]] as const).map(([kind, amount]) => (
              <div key={kind} className={cn(row, 'py-2')}>
                <div className="flex flex-wrap items-center justify-between gap-x-3 leading-6">
                  <dt>{text[kind]}</dt>
                  <dd className="flex items-center gap-1">
                    <Km amount={amount} className="font-medium" />
                    <OpensMark className="-mr-1.5" />
                    <Opens id={kind === 'weekend' ? 'vikend' : 'radni-dan'} label={`${text[kind]}: ${formatKm(amount)}`} />
                  </dd>
                </div>
                <div aria-hidden className="mt-1.5 h-3 rounded-full bg-(--track) sunken">
                  {amount > 0 && <div className="cord h-full min-w-3 rounded-full" style={{ width: `${(amount * 100) / largest!}%`, ['--cord' as string]: kind === 'weekend' ? 'var(--leaf)' : 'var(--category-transport)' }} />}
                </div>
              </div>
            ))}
          </dl>
          <DetailsSlot className={place}>
            {(id) => {
              if (id !== 'vikend' && id !== 'radni-dan') return null;
              const weekend = id === 'vikend';
              return <WeekDetails title={weekend ? text.weekend : text.workday} amount={weekend ? week.weekend : week.workday} days={week.weeks * (weekend ? 2 : 5)} query={{ from: addDays(until, 1 - week.weeks * 7), until }} weekend={weekend} />;
            }}
          </DetailsSlot>
          {week.weekend !== week.workday && <p className="text-[0.9375rem] leading-6 text-pretty">{(week.weekend > week.workday ? text.weekendMore : text.weekendLess)(formatKm(Math.abs(week.weekend - week.workday)))}</p>}
        </SectionCard>
      )}
      {expensiveDays.length > 0 && (
        <SectionCard kind="quiet" title={text.days} text={text.daysText}>
          <ul className="-my-1.5">
            {expensiveDays.map(({ date, amount, item, category }) => (
              <li key={date} className={cn(row, 'flex items-center gap-3.5 py-2')}>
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
                <OpensMark className="-mr-1.5" />
                <Opens id={`skupi-${date}`} label={`${bs.weekdays[weekday(date)]}, ${formatDate(date)}: ${formatKm(amount)}`} />
              </li>
            ))}
          </ul>
          <DetailsSlot className={place}>
            {(id) => {
              const day = expensiveDays.find(({ date }) => id === `skupi-${date}`)?.date;
              return day && <ListDetails title={`${bs.weekdays[weekday(day)]}, ${formatDate(day)}`} detail={bs.details.noBills} parts={[{ label: '', query: { from: day, until: day }, only: ({ category }) => category !== 'bills' }]} />;
            }}
          </DetailsSlot>
        </SectionCard>
      )}
      {billsToCheck.length > 0 && (
        <SectionCard kind="quiet" title={text.bills} text={text.billsText}>
          <ul className="-my-1.5">
            {billsToCheck.map((name) => (
              <li key={name} className={cn(row, 'flex min-h-control items-center gap-2.5 py-2 text-[1rem] leading-6 font-medium wrap-anywhere')}>
                <ReceiptText className="size-4 shrink-0 text-muted-foreground" aria-hidden /> <span className="min-w-0 flex-1">{name}</span>
                <OpensMark className="-mr-1.5" />
                <Opens id={billId(name)} label={`${bs.details.show}: ${name}`} />
              </li>
            ))}
          </ul>
          <DetailsSlot className={place}>
            {(id) => {
              const bill = billsToCheck.find((name) => billId(name) === id);
              return bill && <ListDetails title={bill} detail={text.billsRange} parts={[{ label: '', query: { from: addDays(until, 1 - MAX_DETAIL_DAYS), until, category: 'bills' }, only: ({ item }) => nameKey(item) === nameKey(bill) }]} />;
            }}
          </DetailsSlot>
        </SectionCard>
      )}
    </div>
  );
}

/** An average per day: the expenses of those days, without bills, and the sentence with their real sum. */
function WeekDetails({ title, amount, days, query, weekend }: { title: string; amount: number; days: number; query: Query; weekend: boolean }) {
  const only = (one: { date: string; category: string }) => one.category !== 'bills' && isWeekend(one) === weekend;
  const spent = useDetails()!.useExpenses(query).data?.expenses.filter(only).reduce((sum, one) => sum + one.amount, 0);
  return <ListDetails title={title} detail={bs.details.noBills} amount={amount} words={spent === undefined ? [] : [averageSentence(spent, days, amount)]} parts={[{ label: '', query, only }]} />;
}
