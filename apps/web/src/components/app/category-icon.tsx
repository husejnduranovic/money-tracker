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
  tile: 'size-12 rounded-2xl! [&>svg]:size-6',
  lg: 'size-14 [&>svg]:size-7',
};

/** The round icon of an expense or a category. On a pastel card use the tone "ink": a dark circle with a coloured icon. */
export function CategoryIcon({ category, size = 'md', tone = 'color', className }: { category: Category; size?: keyof typeof SIZES; tone?: 'color' | 'ink'; className?: string }) {
  const Icon = categoryIcons[category];
  return (
    <span
      className={cn('grid shrink-0 place-items-center rounded-full', SIZES[size], tone === 'color' && (LIGHT_ICON.includes(category) ? 'text-light' : 'text-ink'), tone === 'ink' && 'bg-ink', className)}
      style={tone === 'ink' ? { color: `color-mix(in oklab, ${categoryColor(category)} 82%, white)` } : { background: categoryColor(category) }}
    >
      <Icon strokeWidth={2.4} aria-hidden />
    </span>
  );
}

/** Only the picture of a category, without a circle, where it lies directly on a card. */
export function CategoryGlyph({ category, className }: { category: Category; className?: string }) {
  const Icon = categoryIcons[category];
  return <Icon className={className} strokeWidth={2.3} aria-hidden />;
}
