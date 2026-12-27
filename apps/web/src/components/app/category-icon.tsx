import type { Category } from '@money-tracker/shared';
import { Car, Cigarette, Clapperboard, Coffee, Ellipsis, HeartPulse, ReceiptText, ShoppingBag, Utensils, type LucideIcon } from 'lucide-react';
import { cn } from '@/lib/utils';

export const categoryIcons: Record<Category, LucideIcon> = {
  food: Utensils,
  drinks: Coffee,
  tobacco: Cigarette,
  transport: Car,
  bills: ReceiptText,
  shopping: ShoppingBag,
  health: HeartPulse,
  entertainment: Clapperboard,
  other: Ellipsis,
};

export const categoryColor = (category: Category) => `var(--category-${category})`;

/** These two colours are dark, so their icon is light. */
const LIGHT_ICON: Category[] = ['shopping', 'drinks'];

const SIZES = {
  sm: 'size-8 [&>svg]:size-4',
  md: 'size-[42px] [&>svg]:size-[21px]',
  lg: 'size-14 [&>svg]:size-7',
};

/** The coloured circle in front of an expense or a category. */
export function CategoryIcon({ category, size = 'md', className }: { category: Category; size?: keyof typeof SIZES; className?: string }) {
  const Icon = categoryIcons[category];
  return (
    <span
      className={cn('grid shrink-0 place-items-center rounded-full', SIZES[size], LIGHT_ICON.includes(category) ? 'text-foreground' : 'text-ink', className)}
      style={{ background: categoryColor(category) }}
    >
      <Icon strokeWidth={2.4} aria-hidden />
    </span>
  );
}
