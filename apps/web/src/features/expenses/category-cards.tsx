import { cleanName, formatKm, type Category, type CategoryFigures } from '@money-tracker/shared';
import { ChevronDown, ChevronRight } from 'lucide-react';
import Link from 'next/link';
import { useSearchParams } from 'next/navigation';
import { useEffect, useRef } from 'react';
import { Km, percentOf } from '@/components/app/amount';
import { categoryColor, CategoryIcon, categoryLight } from '@/components/app/category-icon';
import { Change } from '@/components/app/change';
import { SmallLine } from '@/components/app/small-line';
import { Button } from '@/components/ui/button';
import { cn } from '@/lib/utils';
import { bs, dayLabel, expenseCount } from '@/text/bs';

const text = bs.expenses;
/** On a phone only the largest ones stand there at first, so that the page doesn't get too long. One more is not hidden. */
const ON_PHONE = 4;

/** Where the money went: one card per category, the largest first. The whole card opens the category. */
export function CategoryCards({ categories, total, today, hrefOf }: { categories: CategoryFigures[]; total: number; today: string; hrefOf: (category: Category) => string }) {
  // One scale for all bars and averages, so that they can be compared with each other.
  const scale = Math.max(1, ...categories.flatMap(({ amount, usual }) => [amount, usual ?? 0]));
  // Kept in the address, so that "back" from a category returns to the same list.
  const isAll = useSearchParams().get('kategorije') === 'sve' || categories.length <= ON_PHONE + 1;
  const list = useRef<HTMLUListElement>(null);
  const wasOpened = useRef(false);
  useEffect(() => {
    if (isAll && wasOpened.current) list.current?.querySelectorAll('a')[ON_PHONE]?.focus();
    wasOpened.current = false;
  }, [isAll]);
  function showAll() {
    const address = new URL(window.location.href);
    address.searchParams.set('kategorije', 'sve');
    wasOpened.current = true;
    window.history.replaceState(null, '', address);
  }
  return (
    <>
    <ul ref={list} className="grid grid-cols-1 gap-3 @2xl:grid-cols-2 @2xl:gap-4">
      {categories.map(({ category, amount, count, before, usual, months, last, largest }, index) => {
        const isWide = index === 0 && categories.length % 2 === 1;
        const lastDay = dayLabel(last, today).toLowerCase();
        return (
          // With an odd number the largest one is twice as wide, so that no place stays empty.
          <li key={category} className={cn('min-w-0', isWide && '@2xl:col-span-2', !isAll && index >= ON_PHONE && 'hidden @2xl:block')}>
            <Link
              href={hrefOf(category)}
              aria-label={text.openCategory(bs.categories[category])}
              aria-describedby={`k-${category}`}
              className="tile press-card lift relative flex h-full flex-col gap-3.5 rounded-[1.5rem] p-4 outline-none focus-visible:ring-3 focus-visible:ring-ring @2xl:p-5"
              style={{ ['--tint' as string]: categoryLight(category) }}
            >
              <span id={`k-${category}`} className="flex flex-col gap-3.5">
                <span className="flex items-center gap-3 @2xl:gap-3.5">
                  <CategoryIcon category={category} size="tile" />
                  <span className="flex min-w-0 flex-1 flex-wrap items-center justify-between gap-x-3">
                    <span className="min-w-0 flex-[1_1_7rem]">
                      <span className="block text-[1.0625rem] leading-6 font-semibold">{bs.categories[category]}</span>
                      <span className="block text-[0.9375rem] leading-5 text-muted-foreground">
                        {percentOf(amount, total)} · {expenseCount(count)}
                      </span>
                    </span>
                    <span className={cn('ml-auto flex max-w-full flex-col items-end', !isWide && '@2xl:hidden')}>
                      <Total amount={amount} before={before} />
                    </span>
                  </span>
                  <ChevronRight className="-mr-1 size-5 shrink-0 text-muted-foreground" aria-hidden />
                </span>
                {!isWide && (
                  <span aria-hidden className="hidden items-baseline justify-between gap-x-3 @2xl:flex">
                    <Total amount={amount} before={before} />
                  </span>
                )}
                {usual !== null && <span className="sr-only">{text.averageIs(formatKm(usual))}</span>}
              </span>
              <span aria-hidden className="relative block h-2.5 rounded-full bg-(--track) sunken">
                <span className="cord block h-full min-w-2.5 rounded-full" style={{ width: `${(amount * 100) / scale}%`, ['--cord' as string]: categoryColor(category) }} />
                {usual !== null && <span className="usual-mark" style={{ left: `${(usual * 100) / scale}%` }} />}
              </span>
              <span className={cn('mt-auto items-end justify-between gap-3', index < ON_PHONE ? 'flex' : 'hidden @2xl:flex')}>
                <span className="min-w-0 text-[0.875rem] leading-5 text-pretty text-muted-foreground">
                  {/* With one or two expenses "the largest" says nothing new. */}
                  {largest && count > 2 && (
                    <span className="block wrap-anywhere">
                      {text.largestOne(cleanName(largest.item))} <Km amount={largest.amount} />
                    </span>
                  )}
                  <span className="block first-letter:uppercase">{text.lastTime(lastDay)}</span>
                </span>
                <SmallLine amounts={months} color={categoryLight(category)} className="shrink-0" />
              </span>
            </Link>
          </li>
        );
      })}
    </ul>
    {!isAll && (
      <Button variant="outline" className="h-auto! min-h-control w-full rounded-[1.375rem] py-2 whitespace-normal @2xl:hidden" onClick={showAll}>
        {text.showAll(categories.length)} <ChevronDown aria-hidden />
      </Button>
    )}
    </>
  );
}

function Total({ amount, before }: { amount: number; before: number | null }) {
  return (
    <>
      <Km amount={amount} className="text-right text-[1.1875rem] leading-6 font-semibold @2xl:text-[1.5rem] @2xl:leading-8 @2xl:tracking-[-0.02em]" />
      {before !== null && <Change now={amount} before={before} />}
    </>
  );
}
