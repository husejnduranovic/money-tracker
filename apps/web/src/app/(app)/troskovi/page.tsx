import type { Metadata } from 'next';
import { ExpensesScreen } from '@/features/expenses/expenses-screen';
import { bs } from '@/text/bs';

export const metadata: Metadata = { title: bs.expenses.title };

export default function Page() {
  return <ExpensesScreen />;
}
