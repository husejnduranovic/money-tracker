import type { Category } from '@money-tracker/shared';

/** The last part of the address of a category: /troskovi/kafa-i-pice */
const slugs: Record<Category, string> = {
  food: 'hrana',
  drinks: 'kafa-i-pice',
  tobacco: 'cigarete-i-duhan',
  transport: 'prijevoz',
  bills: 'racuni',
  shopping: 'kupovina',
  health: 'zdravlje',
  entertainment: 'zabava',
  other: 'ostalo',
};

export const categorySlugs = Object.values(slugs);
export const categoryOfSlug = (slug: string) => (Object.keys(slugs) as Category[]).find((category) => slugs[category] === slug);

/** "base" is /troskovi, or /demo/troskovi in the demo. The current month needs no "mjesec". */
export const categoryHref = (base: string, category: Category, month: string, current: string) => `${base}/${slugs[category]}${month === current ? '' : `?mjesec=${month}`}`;
export const expensesHref = (base: string, month: string, current: string) => (month === current ? base : `${base}?mjesec=${month}`);
