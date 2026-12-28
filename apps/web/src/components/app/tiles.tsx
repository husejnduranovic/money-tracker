import { formatKm, type Category, type Summary } from '@money-tracker/shared';
import { CalendarRange, Equal, Flag, Sun, TrendingDown, TrendingUp, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { Opens, OpensMark, OpensPage } from '@/features/details/details';
import { cn } from '@/lib/utils';
import { bs, comparedWith } from '@/text/bs';
import { BigAmount, Km, percentOf } from './amount';
import { categoryColor, CategoryIcon } from './category-icon';

/** One number with its answer: "31,00 KM", and beside it if that is a lot. */
function Tile({ tone, icon: Icon, label, note, opens, children }: { /** Its details, and what a screen reader says about them. Left out when there is no number yet. */ opens?: { id: string; label: string }; /** One of the pastel colours, as light in the corner and behind the icon. */ tone: string; icon: LucideIcon; label: string; note?: ReactNode; children: ReactNode }) {
  return (
    <div className="tile can-open [--round:1.5rem] @container flex min-w-0 flex-col rounded-[1.5rem] p-4" style={{ ['--glow-from' as string]: tone }}>
      <dt className="flex items-center gap-2.5 text-[0.9375rem] leading-5">
        <span className="grid size-9 shrink-0 place-items-center rounded-full text-ink shadow-[inset_0_1px_0_white]" style={{ background: tone }}>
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
 * going. Without "summary" they are still loading. "summary" must be about the current month.
 */
export function Tiles({ summary, today, className }: { summary?: Pick<Summary, 'today' | 'week' | 'budget' | 'selected'>; /** The date. Without it nothing opens. */ today?: string; className?: string }) {
  const { before, expected, perDay, total } = summary?.selected ?? {};
  const budget = summary?.budget;
  const amount = (value: number) => <BigAmount amount={value} fit={30} className="leading-8" />;
  const words = (text: string) => <p className="text-[1.125rem] leading-8 font-semibold">{text}</p>;
  const more = before ? total! - before.amount : 0;
  const opens = (id: string, label: string, value: number) => (today ? { id, label: `${label}: ${formatKm(value)}` } : undefined);
  const compared = more > 0 ? bs.home.comparedMore : more < 0 ? bs.home.comparedLess : bs.home.comparedSame;
  return (
    <dl className={cn('pairs gap-3 @5xl:gap-4', className)}>
      <Tile tone="var(--pastel-teal)" icon={Sun} label={bs.home.today} note={summary && bs.home.average(formatKm(perDay!))} opens={summary && opens(`danas-${today}`, bs.home.today, summary.today)}>
        {summary ? amount(summary.today) : waiting}
      </Tile>
      <Tile tone="var(--pastel-sand)" icon={CalendarRange} label={bs.home.week} note={bs.home.sinceMonday} opens={summary && opens('sedmica', bs.home.week, summary.week)}>
        {summary ? amount(summary.week) : waiting}
      </Tile>
      <Tile tone="var(--pastel-green)" icon={more > 0 ? TrendingUp : more < 0 ? TrendingDown : Equal} label={compared} note={before && comparedWith(before.until, false)} opens={before ? opens('poredjenje', compared, Math.abs(more)) : undefined}>
        {!summary ? waiting : before ? amount(Math.abs(more)) : words(bs.home.nothingToCompare)}
      </Tile>
      <Tile tone="var(--pastel-mint)" icon={Flag} label={bs.home.expected} note={expected != null && (!budget ? bs.home.fromEarlier : (expected > budget.amount ? bs.home.overBudget : bs.home.underBudget)(formatKm(Math.abs(budget.amount - expected))))} opens={expected != null ? opens('ocekivano', bs.home.expected, expected) : undefined}>
        {!summary ? waiting : expected == null ? words(bs.expenses.tooEarly) : amount(expected)}
      </Tile>
    </dl>
  );
}

const SHOWN = 5;

/** How much went to each category, the largest first. Every bar has its name, amount and share written out. */
export function CategoryBars({ categories, total, all = false, hrefOf, allHref }: { /** Each row opens its category, and the last one leads to all of them. */ hrefOf?: (category: Category) => string; allHref?: string; categories: { category: Category; amount: number }[]; total: number; /** Every category, without "Još 4 kategorije". */ all?: boolean }) {
  const largest = categories[0]?.amount ?? 1;
  // One category more is shown, not hidden behind "Još 1".
  const shown = !all && categories.length > SHOWN + 1 ? categories.slice(0, SHOWN) : categories;
  const rest = categories.slice(shown.length);
  return (
    <ul className="flex flex-col gap-4">
      {shown.map(({ category, amount }) => (
        <li key={category} className={cn('flex items-center gap-3.5', hrefOf && 'can-open -mx-3 -my-2 rounded-2xl px-3 py-2')}>
          <CategoryIcon category={category} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap justify-between gap-x-3 text-[1rem] leading-6">
              <span>{bs.categories[category]}</span>
              <span className="ml-auto max-w-full text-right tabular-nums">
                <Km amount={amount} /> <span className="inline-block min-w-11 text-right text-[0.9375rem] text-muted-foreground">{percentOf(amount, total)}</span>
              </span>
            </div>
            <div aria-hidden className="mt-1.5 h-2.5 rounded-full bg-(--track) sunken">
              <div className="cord h-full min-w-2.5 rounded-full" style={{ width: `${(amount * 100) / largest}%`, ['--cord' as string]: categoryColor(category) }} />
            </div>
          </div>
          {hrefOf && <OpensMark show className="-mr-1.5" />}
          {hrefOf && <OpensPage href={hrefOf(category)} label={bs.expenses.openCategory(bs.categories[category])} />}
        </li>
      ))}
      {rest.length > 0 && (
        <li className={cn('flex items-center justify-between gap-3 pl-14 text-[0.9375rem] leading-6 text-muted-foreground', allHref && 'can-open -my-2 -mr-3 ml-11 min-h-control rounded-2xl py-2 pr-3 pl-3')}>
          {bs.home.more(rest.length, formatKm(rest.reduce((sum, { amount }) => sum + amount, 0)))}
          {allHref && <OpensMark show className="-mr-1.5" />}
          {allHref && <OpensPage href={allHref} label={bs.home.more(rest.length, formatKm(rest.reduce((sum, { amount }) => sum + amount, 0)))} />}
        </li>
      )}
    </ul>
  );
}
