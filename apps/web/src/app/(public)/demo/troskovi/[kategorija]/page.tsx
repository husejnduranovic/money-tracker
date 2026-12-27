import type { Metadata } from 'next';
import { notFound } from 'next/navigation';
import { Suspense } from 'react';
import { DemoCategory } from '@/features/demo/demo-expenses';
import { categoryOfSlug, categorySlugs } from '@/features/expenses/category-address';
import { bs, site } from '@/text/bs';

type Props = PageProps<'/demo/troskovi/[kategorija]'>;

export const generateStaticParams = () => categorySlugs.map((kategorija) => ({ kategorija }));

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const category = categoryOfSlug((await params).kategorija);
  return { title: `${site.demo.title}: ${category ? bs.categories[category] : bs.expenses.title}`, description: site.demo.description };
}

export default async function Page({ params }: Props) {
  const category = categoryOfSlug((await params).kategorija);
  if (!category) notFound();
  return (
    <Suspense>
      <DemoCategory key={category} category={category} />
    </Suspense>
  );
}
