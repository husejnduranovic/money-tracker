import type { Category, CategoryFigures } from '@money-tracker/shared';
import { ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { Km, percentOf } from '@/components/app/amount';
import { categoryColor, CategoryIcon } from '@/components/app/category-icon';
import { Change } from '@/components/app/change';
import { cn } from '@/lib/utils';
import { bs, expenseCount } from '@/text/bs';

/** Where the money went: one card per category, the largest first. The whole card opens the category. */
export function CategoryCards({ categories, total, hrefOf }: { categories: CategoryFigures[]; total: number; hrefOf: (category: Category) => string }) {
  return (
    <ul className="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @2xl:gap-4">
      {categories.map(({ category, amount, count, before }, index) => {
        const isWide = index === 0 && categories.length % 2 === 1;
        return (
        // With an odd number the largest one is twice as wide, so that no place stays empty.
        <li key={category} data-narrow={isWide ? undefined : ''} className={cn('group/tile min-w-0', isWide && '@2xl:col-span-2')}>
          <Link
            href={hrefOf(category)}
            aria-label={`${bs.expenses.openCategory(bs.categories[category])}`}
            aria-describedby={`k-${category}`}
            className="tile press-card relative flex h-full flex-col gap-3.5 rounded-[1.5rem] p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring @2xl:p-5"
          >
            <span id={`k-${category}`} className="flex items-center gap-3.5">
              <CategoryIcon category={category} size="tile" />
              <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
                <span className="min-w-0 flex-[1_1_7rem] @2xl:group-data-narrow/tile:basis-full">
                  <span className="block text-[1.0625rem] leading-6 font-semibold">{bs.categories[category]}</span>
                  <span className="block text-[0.9375rem] leading-5 text-muted-foreground">
                    {percentOf(amount, total)} · {expenseCount(count)}
                  </span>
                </span>
                <span className="ml-auto flex max-w-full flex-col items-end @2xl:group-data-narrow/tile:w-full @2xl:group-data-narrow/tile:flex-row @2xl:group-data-narrow/tile:items-baseline @2xl:group-data-narrow/tile:justify-between @2xl:group-data-narrow/tile:pt-1.5">
                  <Km amount={amount} className="text-right text-[1.1875rem] leading-6 font-semibold" />
                  {before !== null && <Change now={amount} before={before} />}
                </span>
              </span>
              <ChevronRight className="-mr-1 size-5 shrink-0 text-muted-foreground" aria-hidden />
            </span>
            <span aria-hidden className="block h-2 rounded-full bg-(--track) sunken">
              <span className="cord block h-full min-w-2 rounded-full" style={{ width: `${(amount * 100) / Math.max(1, total)}%`, ['--cord' as string]: categoryColor(category) }} />
            </span>
          </Link>
        </li>
        );
      })}
    </ul>
  );
}
