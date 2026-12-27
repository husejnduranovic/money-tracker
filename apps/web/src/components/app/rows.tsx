import type { Category } from '@money-tracker/shared';
import type { ReactNode } from 'react';
import { cn } from '@/lib/utils';
import { Km } from './amount';
import { CategoryIcon } from './category-icon';

/** One expense or category: icon, name with a detail under it, amount. "small" is for pictures. */
export function Row({
  category,
  title,
  detail,
  amount,
  share,
  small = false,
  className,
  children,
}: {
  category: Category;
  title: ReactNode;
  detail?: ReactNode;
  amount: number;
  share?: string;
  small?: boolean;
  className?: string;
  children?: ReactNode;
}) {
  return (
    <div className={cn('flex items-center', small ? 'gap-3 py-2 text-[0.875rem] leading-5' : 'gap-4 py-4 text-[1.0625rem] leading-[1.375rem]', className)}>
      <CategoryIcon category={category} size={small ? 'sm' : 'md'} />
      <div className="flex min-w-0 flex-1 flex-wrap justify-between gap-x-3">
        <div className={cn('min-w-0', small ? 'flex-[1_1_3.5rem]' : 'flex-[1_1_5.5rem]')}>
          <p className="truncate">{title}</p>
          {detail && <p className={cn('truncate text-muted-foreground', small ? 'text-[0.75rem] leading-4' : 'text-[0.9375rem] leading-5')}>{detail}</p>}
        </div>
        <div className="ml-auto max-w-full shrink-0 text-right">
          <Km amount={amount} className="block" />
          {share && <p className={cn('text-muted-foreground', small ? 'text-[0.75rem] leading-4' : 'text-[0.9375rem] leading-5')}>{share}</p>}
        </div>
      </div>
      {children}
    </div>
  );
}

/** A thin bar split by category, with a gap between the pieces. */
export function SplitBar({ parts, className }: { parts: { category: Category; amount: number }[]; className?: string }) {
  return (
    <div className={cn('flex h-2 gap-0.5', className)} aria-hidden>
      {parts.map(({ category, amount }) => (
        <span key={category} className="min-w-1 rounded-[2px]" style={{ flexGrow: amount, flexBasis: 0, background: `var(--category-${category})` }} />
      ))}
    </div>
  );
}
