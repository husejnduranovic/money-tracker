import { addDays, cleanName, cutCode, formatDate, formatKm, isInPart, isRentOrBill, MAX_DETAIL_DAYS, nameKey, weekday, type Expense, type ReadySavings } from '@money-tracker/shared';
import { CalendarDays, CalendarRange, ReceiptText, TrendingDown, TrendingUp } from 'lucide-react';
import { Km } from '@/components/app/amount';
import { CategoryIcon } from '@/components/app/category-icon';
import { SectionCard } from '@/components/app/section-card';
import { ListDetails } from '@/features/details/contents';
import { DetailsSlot, Opens, OpensMark, useDetails, type Query } from '@/features/details/details';
import { cn } from '@/lib/utils';
import { averageSentence, bs, capitalized, shortKm, unbroken } from '@/text/bs';

const text = bs.savings;
const row = 'can-open -mx-3 rounded-2xl px-3';
const place = 'inset rounded-[1.25rem] p-4 pt-2.5';
/** A code, because the name of an expense never stands in an address. */
const billId = (name: string) => `racun-${cutCode(name)}`;
const isWeekend = (date: string) => weekday(date) >= 5;

/** What the code found in the expenses. Only facts: what to do with them is in the plan. */
export function SavingsFactCards({ facts: { from, until, above, week, busyWeekday, busyPart, dearDays, cheapDays, billsToCheck } }: { facts: ReadySavings }) {
  const largest = week && Math.max(1, week.weekend, week.workday);
  const hasWhen = Boolean(week ?? busyWeekday ?? busyPart);
  // The cards above the days, which are as wide as all of them together. A single one stands beside the days.
  const count = [above.length > 0, hasWhen, billsToCheck.length > 0].filter(Boolean).length;
  if (count === 0 && dearDays.length === 0) return null;
  return (
    // Beside each other in whole rows, as high as the highest of them, so that no place stays empty.
    <div className={cn('grid grid-cols-1 gap-5 lg:gap-6', count > 0 && 'md:grid-cols-2', count === 3 && 'md:max-xl:*:nth-3:col-span-2 xl:grid-cols-3')}>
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
                    <span className="block text-[0.875rem] leading-5 font-normal text-muted-foreground">{text.aMonth}</span>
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
      {hasWhen && (
        <SectionCard title={text.when} text={text.whenText}>
          <ul className="-my-1.5">
            {busyWeekday && (
              <li className={cn(row, 'flex items-center gap-3 py-2')}>
                <CalendarDays className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <p className="min-w-0 flex-1 leading-6 text-pretty">{unbroken(text.busyWeekday(bs.onWeekdays[busyWeekday.weekday]!, shortKm(busyWeekday.average)))}</p>
                <OpensMark className="-mr-1.5" />
                <Opens id="dan-sedmice" label={text.busyWeekday(bs.onWeekdays[busyWeekday.weekday]!, formatKm(busyWeekday.average))} />
              </li>
            )}
            {busyPart && (
              <li className={cn(row, 'flex items-center gap-3 py-2')}>
                <CalendarRange className="size-5 shrink-0 text-muted-foreground" aria-hidden />
                <p className="min-w-0 flex-1 leading-6 text-pretty">{unbroken(text.busyPart[busyPart.part](shortKm(busyPart.average)))}</p>
                <OpensMark className="-mr-1.5" />
                <Opens id="dio-mjeseca" label={text.busyPart[busyPart.part](formatKm(busyPart.average))} />
              </li>
            )}
          </ul>
          {week && (
            <>
              <p className="text-[0.9375rem] leading-6 text-pretty">{unbroken((week.weekend > week.workday ? text.weekendMore : text.weekendLess)(formatKm(Math.abs(week.weekend - week.workday))))} <span className="text-muted-foreground">{text.weekText(text.lastWeeks(week.weeks))}</span></p>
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
            </>
          )}
          <DetailsSlot className={place}>
            {(id) => {
              if (id === 'dan-sedmice' && busyWeekday) {
                return <AverageDetails title={capitalized(bs.weekdays[busyWeekday.weekday]!)} range={text.lastWeeks(busyWeekday.weeks)} amount={busyWeekday.average} days={busyWeekday.days} query={{ from: busyWeekday.from, until: busyWeekday.until }} belongs={(date) => weekday(date) === busyWeekday.weekday} />;
              }
              if (id === 'dio-mjeseca' && busyPart) {
                return <AverageDetails title={text.busyPartTitle[busyPart.part]} range={`${formatDate(busyPart.from)} – ${formatDate(busyPart.until)}`} amount={busyPart.average} days={busyPart.days} query={{ from: busyPart.from, until: busyPart.until }} belongs={(date) => isInPart(date, busyPart.part)} />;
              }
              if (!week || (id !== 'vikend' && id !== 'radni-dan')) return null;
              const weekend = id === 'vikend';
              return <AverageDetails title={weekend ? text.weekend : text.workday} range={text.lastWeeks(week.weeks)} amount={weekend ? week.weekend : week.workday} days={week.weeks * (weekend ? 2 : 5)} query={{ from: addDays(until, 1 - week.weeks * 7), until }} belongs={(date) => isWeekend(date) === weekend} />;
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
      {dearDays.length > 0 && (
        <SectionCard kind="quiet" title={text.days} text={text.daysText} className={cn(count !== 1 && 'md:col-span-full')}>
          <div className="pairs gap-x-3 gap-y-5 lg:gap-x-8">
            {([['dearDays', dearDays], ['cheapDays', cheapDays]] as const).map(([kind, list]) => (
              <div key={kind} className="min-w-0">
                <h3 className={cn('flex items-center gap-1.5 pb-1 text-[1rem] leading-6 font-semibold', kind === 'dearDays' ? 'text-up' : 'text-down')}>
                  {kind === 'dearDays' ? <TrendingUp className="size-4.5" aria-hidden /> : <TrendingDown className="size-4.5" aria-hidden />} {text[kind]}
                </h3>
                <ul>
                  {list.map(({ date, amount, item, itemAmount }) => (
                    <li key={date} className="can-open @container -mx-2 rounded-2xl px-2 py-2.5">
                      <div className="flex flex-wrap items-baseline justify-between gap-x-3">
                        <p className="text-[0.9375rem] leading-5 text-muted-foreground">
                          {bs.weekdays[weekday(date)]}, {formatDate(date).slice(0, 6)}
                        </p>
                        <Km amount={amount} className="font-semibold" />
                      </div>
                      <p className="text-[0.9375rem] leading-5 text-pretty text-muted-foreground wrap-anywhere">{unbroken(text.mostly(cleanName(item), shortKm(itemAmount)))}</p>
                      <Opens id={`${kind === 'dearDays' ? 'skup' : 'jeftin'}-${date}`} label={`${bs.weekdays[weekday(date)]}, ${formatDate(date)}: ${formatKm(amount)}`} />
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </div>
          <DetailsSlot className={place}>
            {(id) => {
              const day = [...dearDays, ...cheapDays].find(({ date }) => id === `skup-${date}` || id === `jeftin-${date}`)?.date;
              return day && <ListDetails title={`${bs.weekdays[weekday(day)]}, ${formatDate(day)}`} detail={bs.details.noBills} parts={[{ label: '', query: { from: day, until: day }, only: (expense) => !isRentOrBill(expense) }]} />;
            }}
          </DetailsSlot>
        </SectionCard>
      )}
    </div>
  );
}

/** An average per day: the expenses of those days, without rent and bills, and the sentence with their real sum. */
function AverageDetails({ title, range, amount, days, query, belongs }: { title: string; range: string; amount: number; days: number; query: Query; belongs: (date: string) => boolean }) {
  const only = (one: Expense) => !isRentOrBill(one) && belongs(one.date);
  const spent = useDetails()!.useExpenses(query).data?.expenses.filter(only).reduce((sum, one) => sum + one.amount, 0);
  return <ListDetails title={title} detail={`${range}, ${bs.details.noBills}`} amount={amount} words={spent === undefined ? [] : [averageSentence(spent, days, amount)]} parts={[{ label: '', query, only }]} />;
}
