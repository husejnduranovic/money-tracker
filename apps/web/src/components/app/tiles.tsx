import { formatKm, type Category } from '@money-tracker/shared';
import { CalendarDays, CalendarRange, ChartPie, Sun, type LucideIcon } from 'lucide-react';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { bs } from '@/text/bs';
import { BigAmount, Km, percentOf } from './amount';
import { categoryColor, CategoryIcon, categoryIcons } from './category-icon';

function Tile({ tone, icon: Icon, label, className, children }: { tone: string; icon: LucideIcon; label: string; className?: string; children: ReactNode }) {
  return (
    <div className={cn('pastel @container flex min-h-36 min-w-0 flex-col rounded-[1.5rem] p-4', tone, className)}>
      <span className="grid size-9 place-items-center rounded-full bg-ink text-light">
        <Icon className="size-[18px]" strokeWidth={2.2} aria-hidden />
      </span>
      <dt className="order-last pt-1 text-[0.875rem] leading-5 text-muted-foreground">{label}</dt>
      <dd className="mt-auto pt-3">{children}</dd>
    </div>
  );
}

const waiting = <span className="pulse block h-7 w-4/5 rounded-lg bg-muted" />;

/** Danas, Ova sedmica, Ovaj mjesec, Najveća kategorija. Without "totals" they are still loading. */
export function Tiles({ totals, className }: { totals?: { today: number; week: number; month: number; largest?: { category: Category; amount: number } }; className?: string }) {
  const amount = (value: number | undefined) => (value === undefined ? waiting : <BigAmount amount={value} fit={30} className="leading-8" />);
  return (
    <dl className={cn('grid grid-cols-2 gap-3 @2xl:grid-cols-4', className)}>
      <Tile tone="bg-pastel-teal" icon={Sun} label={bs.home.today}>
        {amount(totals?.today)}
      </Tile>
      <Tile tone="bg-pastel-sand" icon={CalendarRange} label={bs.home.week}>
        {amount(totals?.week)}
      </Tile>
      <Tile tone="bg-pastel-green" icon={CalendarDays} label={bs.home.month}>
        {amount(totals?.month)}
      </Tile>
      <Tile tone="bg-pastel-mint" icon={totals?.largest ? categoryIcons[totals.largest.category] : ChartPie} label={bs.home.largest}>
        {!totals ? waiting : <p className="text-xl leading-6 font-semibold tracking-[-0.02em] text-balance">{totals.largest ? bs.categories[totals.largest.category] : bs.home.none}</p>}
      </Tile>
    </dl>
  );
}

const SHOWN = 5;

/** How much went to each category, the largest first. Every bar has its name, amount and share written out. */
export function CategoryBars({ categories, total, all = false }: { categories: { category: Category; amount: number }[]; total: number; /** Every category, without "Još 4 kategorije". */ all?: boolean }) {
  const largest = categories[0]?.amount ?? 1;
  // One category more is shown, not hidden behind "Još 1".
  const shown = !all && categories.length > SHOWN + 1 ? categories.slice(0, SHOWN) : categories;
  const rest = categories.slice(shown.length);
  return (
    <ul className="flex flex-col gap-4">
      {shown.map(({ category, amount }) => (
        <li key={category} className="flex items-center gap-3.5">
          <CategoryIcon category={category} />
          <div className="min-w-0 flex-1">
            <div className="flex flex-wrap justify-between gap-x-3 text-[1rem] leading-6">
              <span>{bs.categories[category]}</span>
              <span className="ml-auto max-w-full text-right tabular-nums">
                <Km amount={amount} /> <span className="inline-block min-w-11 text-right text-[0.9375rem] text-muted-foreground">{percentOf(amount, total)}</span>
              </span>
            </div>
            <div aria-hidden className="mt-1.5 h-2 rounded-full bg-(--track) sunken">
              <div className="h-full min-w-2 rounded-full shadow-[inset_0_1px_0_rgb(255_255_255/35%)]" style={{ width: `${(amount * 100) / largest}%`, background: categoryColor(category) }} />
            </div>
          </div>
        </li>
      ))}
      {rest.length > 0 && <li className="pl-14 text-[0.9375rem] leading-6 text-muted-foreground">{bs.home.more(rest.length, formatKm(rest.reduce((sum, { amount }) => sum + amount, 0)))}</li>}
    </ul>
  );
}
