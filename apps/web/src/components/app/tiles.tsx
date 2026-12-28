import { cleanName, formatKm, type Category, type Summary } from '@money-tracker/shared';
import { CalendarRange, Equal, Flag, LayoutGrid, Sigma, Sun, TrendingDown, TrendingUp, Trophy, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Opens, OpensMark, OpensPage } from '@/features/details/details';
import { cn } from '@/lib/utils';
import { bs, comparedWith, dayLabel, expenseCount } from '@/text/bs';
import { BigAmount, Km, percentOf } from './amount';
import { categoryColor, CategoryIcon } from './category-icon';

/** One number with its answer: "31,00 KM", and beside it if that is a lot. */
function Tile({ tone, icon: Icon, label, note, opens, children }: { /** Its details, and what a screen reader says about them. Left out when there is no number yet. */ opens?: { id: string; label: string }; /** The colour of the tile: as light on it, and lighter behind the icon. */ tone: string; icon: LucideIcon; label: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div className={cn('tile can-open [--round:1.5rem] @container flex min-w-0 flex-col rounded-[1.5rem] p-4 xl:p-5', opens && 'lift')} style={{ ['--tint' as string]: tone }}>
      <dt className="flex items-center gap-2.5 text-[0.9375rem] leading-5 xl:gap-3 xl:text-[1rem]">
        <span className="grid size-9 shrink-0 place-items-center rounded-full text-ink shadow-[inset_0_1px_0_white]" style={{ background: `color-mix(in oklab, ${tone} 45%, white)` }}>
          <Icon className="size-[18px]" strokeWidth={2.3} aria-hidden />
        </span>
        <span className="min-w-0 text-pretty">{label}</span>
      </dt>
      <dd className="mt-auto pt-3">
        {children}
        <span className="flex min-h-5 items-end justify-between gap-1 pt-1 text-[0.875rem] leading-5 text-pretty text-muted-foreground">
          <span className="min-w-0">{note}</span>
          {opens && <OpensMark className="-mr-1.5" />}
        </span>
        {opens && <Opens {...opens} />}
      </dd>
    </div>
  );
}

const waiting = <span className="pulse block h-7 w-4/5 rounded-lg bg-muted" />;

/**
 * What the total on the main card doesn't say: today, this week, more or less than last month, and where the month is
 * going. A comparison or a guess that would say nothing gives its place to a plain fact. Without "summary" they are
 * still loading. "summary" must be about the current month.
 */
export function Tiles({ summary, today, className }: { summary?: Pick<Summary, 'today' | 'week' | 'budget' | 'selected'>; /** The date. Without it nothing opens. */ today?: string; className?: string }) {
  const { before, expected, perDay, total, count, largest: [largest] = [] } = summary?.selected ?? {};
  const budget = summary?.budget;
  const amount = (value: number) => <BigAmount amount={value} fit={30} className="leading-8 xl:leading-10 xl:[--big:2.375rem]" />;
  const words = (text: string) => <p className="text-[1.125rem] leading-8 font-semibold">{text}</p>;
  const more = before ? total! - before.amount : 0;
  const opens = (id: string, label: string, value: number) => (today ? { id, label: `${label}: ${formatKm(value)}` } : undefined);
  const compared = more > 0 ? bs.home.comparedMore : more < 0 ? bs.home.comparedLess : bs.home.comparedSame;
  return (
    <dl className={cn('pairs gap-3 @5xl:gap-4', className)}>
      <Tile tone="var(--light-transport)" icon={Sun} label={bs.home.today} note={bs.home.withBills} opens={summary && opens(`danas-${today}`, bs.home.today, summary.today)}>
        {summary ? amount(summary.today) : waiting}
      </Tile>
      <Tile tone="var(--light-bills)" icon={CalendarRange} label={bs.home.week} note={bs.home.sinceMonday} opens={summary && opens('sedmica', bs.home.week, summary.week)}>
        {summary ? amount(summary.week) : waiting}
      </Tile>
      {summary && !before ? (
        <Tile tone="var(--light-tobacco)" icon={Sigma} label={bs.home.perDay} note={bs.home.countSoFar(expenseCount(count!))} opens={opens('prosjek', bs.home.perDay, perDay!)}>
          {amount(perDay!)}
        </Tile>
      ) : (
      <Tile tone="var(--light-tobacco)" icon={more > 0 ? TrendingUp : more < 0 ? TrendingDown : Equal} label={compared} note={before && bs.home.comparedWith(comparedWith(before.until, false), more === 0)} opens={before ? opens('poredjenje', compared, Math.abs(more)) : undefined}>
        {summary ? amount(Math.abs(more)) : waiting}
      </Tile>
      )}
      {summary && expected == null && largest ? (
        <Tile tone="var(--light-food)" icon={Trophy} label={bs.home.largest} note={`${cleanName(largest.item)}, ${dayLabel(largest.date, today ?? '').toLowerCase()}`} opens={opens('najveci', bs.home.largest, largest.amount)}>
          {amount(largest.amount)}
        </Tile>
      ) : (
      <Tile tone="var(--light-food)" icon={Flag} label={bs.home.expected} note={expected != null && (!budget ? bs.home.fromEarlier : (expected > budget.amount ? bs.home.overBudget : bs.home.underBudget)(formatKm(Math.abs(budget.amount - expected))))} opens={expected != null ? opens('ocekivano', bs.home.expected, expected) : undefined}>
        {!summary ? waiting : expected == null ? words(bs.expenses.tooEarly) : amount(expected)}
      </Tile>
      )}
    </dl>
  );
}

const SHOWN = 5;

/** How much went to each category, the largest first. Every bar has its name, amount and share written out. */
export function CategoryBars({ categories, total, all = false, hrefOf, allHref }: { /** Each row opens its category, and the last one leads to all of them. */ hrefOf?: (category: Category) => string; allHref?: string; categories: { category: Category; amount: number; /** The average of earlier months, as a mark on the bar. */ usual?: number | null }[]; total: number; /** Every category, without "Ostale kategorije (4)". */ all?: boolean }) {
  const scale = Math.max(1, ...categories.flatMap(({ amount, usual }) => [amount, usual ?? 0]));
  // One category more is shown, not hidden behind "Ostale kategorije".
  const shown = !all && categories.length > SHOWN + 1 ? categories.slice(0, SHOWN) : categories;
  const rest = categories.slice(shown.length);
  const restAmount = rest.reduce((sum, { amount }) => sum + amount, 0);
  return (
    <>
    <ul className="flex flex-col gap-4">
      {shown.map(({ category, amount, usual }) => (
        <li key={category} className={cn('flex items-center gap-3.5', hrefOf && 'can-open -mx-3 -my-2 rounded-2xl px-3 py-2')}>
          <CategoryIcon category={category} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap justify-between gap-x-3 text-[1rem] leading-6">
              <span>
                {bs.categories[category]}
                {usual != null && <span className="sr-only">, {bs.expenses.averageIs(formatKm(usual))}</span>}
              </span>
              <span className="ml-auto max-w-full text-right tabular-nums">
                <Km amount={amount} /> <span className="inline-block min-w-11 text-right text-[0.9375rem] text-muted-foreground">{percentOf(amount, total)}</span>
              </span>
            </div>
            <div aria-hidden className="relative mt-1.5 h-2.5 rounded-full bg-(--track) sunken">
              <div className="cord h-full min-w-2.5 rounded-full" style={{ width: `${(amount * 100) / scale}%`, ['--cord' as string]: categoryColor(category) }} />
              {usual != null && <span className="usual-mark" style={{ left: `${(usual * 100) / scale}%` }} />}
            </div>
          </div>
          {hrefOf && <OpensMark show className="-mr-1.5" />}
          {hrefOf && <OpensPage href={hrefOf(category)} label={bs.expenses.openCategory(bs.categories[category])} />}
        </li>
      ))}
      {rest.length > 0 && (
        <li className={cn('flex items-center gap-3.5', allHref && 'can-open -mx-3 -my-2 rounded-2xl px-3 py-2')}>
          <span className="grid size-[42px] shrink-0 place-items-center rounded-full bg-(--category-rest) text-ink">
            <LayoutGrid className="size-[21px]" strokeWidth={2.2} aria-hidden />
          </span>
          <span className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3 text-[1rem] leading-6">
            {bs.home.rest} ({rest.length})
            <span className="ml-auto max-w-full text-right tabular-nums">
              <Km amount={restAmount} /> <span className="inline-block min-w-11 text-right text-[0.9375rem] text-muted-foreground">{percentOf(restAmount, total)}</span>
            </span>
          </span>
          {allHref && <OpensMark show className="-mr-1.5" />}
          {allHref && <OpensPage href={allHref} label={`${bs.home.rest}: ${formatKm(restAmount)}`} />}
        </li>
      )}
    </ul>
    {shown.some(({ usual }) => usual != null) && <p className="pt-4 pl-14 text-[0.875rem] leading-5 text-muted-foreground">{bs.expenses.averageMark}</p>}
    </>
  );
}
