import { categorySchema, type Category } from '@money-tracker/shared';
import type { PickerOption } from '@/components/picker';
import { bs } from '@/text/bs';
import { CategoryIcon } from './category-icon';

/** All categories for a Picker, each with its own icon and colour. */
export const categoryOptions: PickerOption<Category>[] = categorySchema.options.map((category) => ({
  value: category,
  label: bs.categories[category],
  icon: <CategoryIcon category={category} size="sm" />,
}));
