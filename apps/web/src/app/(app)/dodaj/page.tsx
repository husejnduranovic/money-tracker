import type { Metadata } from 'next';
import { AddExpense } from '@/features/expenses/add-expense';
import { bs } from '@/text/bs';

export const metadata: Metadata = { title: bs.expenses.addTitle };

export default function Page() {
  return <AddExpense />;
}
