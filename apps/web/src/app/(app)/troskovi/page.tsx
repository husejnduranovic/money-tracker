import type { Metadata } from 'next';
import { Suspense } from 'react';
import { ExpensesScreen } from '@/features/expenses/expenses-screen';
import { bs } from '@/text/bs';

export const metadata: Metadata = { title: bs.expenses.title };

/** The month and the view are in the address, which is known only in the browser. */
export default function Page() {
  return (
    <Suspense>
      <ExpensesScreen />
    </Suspense>
  );
}
