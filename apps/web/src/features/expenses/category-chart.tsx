import type { Summary } from '@money-tracker/shared';
import { Km } from '@/components/app/amount';
import { bs } from '@/text/bs';

/** Bars from the largest category to the smallest. Every value is written out, so it also reads as a table. */
export function CategoryChart({ selected }: { selected: Summary['selected'] }) {
  const largest = selected.categories[0]?.amount ?? 0;
  return (
    <ul className="flex flex-col gap-3">
      {selected.categories.map(({ category, amount }) => (
        <li key={category} className="flex flex-col gap-1">
          <div className="flex flex-wrap justify-between gap-x-3 text-sm">
            <span>{bs.categories[category]}</span>
            <span className="ml-auto max-w-full text-right tabular-nums">
              <Km amount={amount} />{' '}
              <span className="text-muted-foreground">
                {Math.round((amount * 100) / selected.total)}%
              </span>
            </span>
          </div>
          <div aria-hidden className="h-2">
            <div
              className="h-full min-w-1 rounded-r-sm bg-primary"
              style={{ width: `${(amount * 100) / largest}%` }}
            />
          </div>
        </li>
      ))}
    </ul>
  );
}
