import { categorySchema, type Category } from '@money-tracker/shared';
import { Shapes } from 'lucide-react';
import type { PickerOption } from '@/components/picker';
import { bs } from '@/text/bs';
import { CategoryIcon } from './category-icon';

/** All categories for a Picker, each with its own icon and colour. */
export const categoryOptions: PickerOption<Category>[] = categorySchema.options.map((category) => ({
  value: category,
  label: bs.categories[category],
  icon: <CategoryIcon category={category} size="sm" />,
}));

/** For a filter: "all" stands for every category. */
export const categoryFilter: PickerOption<Category | 'all'>[] = [
  {
    value: 'all',
    label: bs.expenses.allCategories,
    icon: (
      <span className="grid size-8 shrink-0 place-items-center rounded-full bg-sage/14">
        <Shapes className="size-4" aria-hidden />
      </span>
    ),
  },
  ...categoryOptions,
];
