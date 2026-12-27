import type { Metadata } from 'next';
import { Suspense } from 'react';
import { DemoExpenses } from '@/features/demo/demo-expenses';
import { bs, site } from '@/text/bs';

export const metadata: Metadata = { title: `${site.demo.title}: ${bs.expenses.title}`, description: site.demo.description };

export default function Page() {
  return (
    <Suspense>
      <DemoExpenses />
    </Suspense>
  );
}
