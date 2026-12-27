import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { categoryOfSlug } from '@/features/expenses/category-address';
import { CategoryScreen } from '@/features/expenses/category-screen';
import { bs } from '@/text/bs';

type Props = PageProps<'/troskovi/[kategorija]'>;

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = categoryOfSlug((await params).kategorija);
  return { title: category ? bs.categories[category] : bs.expenses.title };
}

export default async function Page({ params }: Props) {
  const category = categoryOfSlug((await params).kategorija);
  if (!category) notFound();
  return (
    <Suspense>
      <CategoryScreen key={category} category={category} />
    </Suspense>
  );
}
