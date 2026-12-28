'use client';

import { categoryMonthSchema, EARLIEST_DATE, monthOf, type Category } from '@money-tracker/shared';
import { LoadError } from '@/components/message';
import { RealDetails } from '@/features/details/real-details';
import { spaceName, useCurrentSpace } from '@/features/session/session';
import { refreshSpace, useApi } from '@/lib/use-api';
import { useToday } from '@/lib/use-today';
import { expensesHref } from './category-address';
import { CategoryView } from './category-view';
import { realActions, useEditor } from './use-editor';
import { usePlace } from './use-place';

export function CategoryScreen({ category }: { category: Category }) {
  const space = useCurrentSpace();
  const today = useToday();
  const { choice } = usePlace(monthOf(EARLIEST_DATE), monthOf(today));
  const { data, error, mutate } = useApi(categoryMonthSchema, `/spaces/${space.id}/categories/${category}?month=${choice.month}`);
  const editor = useEditor(realActions(() => void refreshSpace(space.id)), { showAuthor: space.type === 'group' });
  return (
    <RealDetails space={space}>
    <CategoryView
      key={space.id}
      category={category}
      backHref={expensesHref('/troskovi', choice.month, choice.last)}
      spaceName={spaceName(space)}
      choice={choice}
      today={today}
      figures={data}
      failed={!data && error !== undefined && <LoadError error={error} retry={() => void mutate()} />}
      isOpen={({ id }) => id === editor.openId}
      row={(expense) => editor.row(expense, { today, plain: true })}
    >
      {editor.dialog}
    </CategoryView>
    </RealDetails>
  );
}
