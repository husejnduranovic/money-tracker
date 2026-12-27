import type { Metadata } from 'next';
import { SavingsScreen } from '@/features/savings/savings-screen';
import { bs } from '@/text/bs';

export const metadata: Metadata = { title: bs.savings.title };

export default function Page() {
  return <SavingsScreen />;
}
